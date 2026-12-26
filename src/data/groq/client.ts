import { db } from '../db/dexie';
import { logAppError } from '../logging/errorLogger';
import { supabase, supabaseAnonKey } from '../supabase/client';

export type LessonAITaskType =
  | 'grammar_examples'
  | 'vocab_expand'
  | 'lesson_writing_model'
  | 'lesson_writing_feedback'
  | 'lesson_speaking_coach';

export interface LessonAIContext {
  unitTitle?: string;
  grammarTitle?: string;
  grammarSummary?: string;
  targetWords?: string[];
  focusWord?: string;
  focusMeaningFa?: string;
  focusPos?: string;
  writingTask?: string;
  userWriting?: string;
  variation?: number;
}

export interface AIQuotaInfo {
  requestsUsed: number;
  requestsLimit: number;
  tokensUsed: number;
  tokensLimit: number;
  isUnlimited: boolean;
}

export const GROQ_DEFAULT_MODEL = 'openai/gpt-oss-120b';
export const DEFAULT_DAILY_REQUEST_LIMIT = 50;
export const DEFAULT_DAILY_TOKEN_LIMIT = 60000;
const ADMIN_EMAIL = 'salmanhashemi247@gmail.com';
const MAX_WRITING_CHARS = 1800;

async function computeCacheHash(taskType: LessonAITaskType, payload: LessonAIContext): Promise<string> {
  const serialized = JSON.stringify({ taskType, ...payload });
  const data = new TextEncoder().encode(serialized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function fetchTodayAIQuota(userId?: string, email?: string): Promise<AIQuotaInfo | null> {
  if (!userId) return null;
  const isUnlimited = email?.trim().toLowerCase() === ADMIN_EMAIL;

  if (!supabase) {
    return {
      requestsUsed: 0,
      requestsLimit: DEFAULT_DAILY_REQUEST_LIMIT,
      tokensUsed: 0,
      tokensLimit: DEFAULT_DAILY_TOKEN_LIMIT,
      isUnlimited,
    };
  }

  try {
    const todayUtc = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from('ai_usage_daily')
      .select('requests_used, tokens_used')
      .eq('user_id', userId)
      .eq('usage_date', todayUtc)
      .maybeSingle();

    if (error) {
      return {
        requestsUsed: 0,
        requestsLimit: DEFAULT_DAILY_REQUEST_LIMIT,
        tokensUsed: 0,
        tokensLimit: DEFAULT_DAILY_TOKEN_LIMIT,
        isUnlimited,
      };
    }

    return {
      requestsUsed: Number(data?.requests_used ?? 0),
      requestsLimit: DEFAULT_DAILY_REQUEST_LIMIT,
      tokensUsed: Number(data?.tokens_used ?? 0),
      tokensLimit: DEFAULT_DAILY_TOKEN_LIMIT,
      isUnlimited,
    };
  } catch {
    return null;
  }
}

export async function runLessonAI(params: {
  taskType: LessonAITaskType;
  context: LessonAIContext;
  historyLabel: string;
}): Promise<{ output: string; model: string; fromCache: boolean; inputHash: string; quota?: AIQuotaInfo }> {
  const sanitizedContext: LessonAIContext = {
    ...params.context,
    userWriting: params.context.userWriting?.trim().slice(0, MAX_WRITING_CHARS),
    variation: params.context.variation ?? 1,
  };

  const inputHash = await computeCacheHash(params.taskType, sanitizedContext);

  const cached = await db.groqAnalyses.where('inputHash').equals(inputHash).first();
  if (cached) {
    return {
      output: cached.outputMarkdown,
      model: cached.model,
      fromCache: true,
      inputHash,
    };
  }

  const rawProxyUrl = (import.meta.env.VITE_GROQ_PROXY_URL as string | undefined)?.trim();
  const proxyUrl = rawProxyUrl && /^https?:\/\//i.test(rawProxyUrl) ? rawProxyUrl : undefined;

  let output = '';
  let model = GROQ_DEFAULT_MODEL;
  let quota: AIQuotaInfo | undefined;

  if (supabase) {
    const fnName =
      (import.meta.env.VITE_GROQ_FUNCTION_NAME as string | undefined)?.trim() || 'smooth-function';

    const { data: sessionData } = await supabase.auth.getSession();
    const bearerToken = sessionData.session?.access_token || supabaseAnonKey || '';

    const { data, error } = await supabase.functions.invoke(fnName, {
      body: {
        taskType: params.taskType,
        context: sanitizedContext,
      },
      headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : undefined,
    });

    if (error) {
      let detail = error.message;
      let status: number | undefined;
      let friendlyQuotaMessage: string | null = null;
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        status = ctx.status;
        try {
          const errBody = (await ctx.json()) as {
            code?: string;
            error?: string;
            message?: string;
            attemptedModels?: string[];
          };
          if (errBody?.code === 'DAILY_QUOTA_EXCEEDED' || errBody?.code === 'RATE_LIMITED') {
            friendlyQuotaMessage = errBody.error || null;
          }
          if (errBody?.error || errBody?.message) {
            detail = `${errBody.error || errBody.message} (HTTP ${ctx.status})`;
          }
          await logAppError('groq', detail, {
            status: ctx.status,
            details: {
              fnName,
              taskType: params.taskType,
              code: errBody?.code,
              hasSession: Boolean(sessionData.session),
              attemptedModels: errBody?.attemptedModels,
            },
          });
        } catch {
          await logAppError('groq', detail, {
            status: ctx.status,
            details: { fnName, taskType: params.taskType, hasSession: Boolean(sessionData.session) },
          });
        }
      } else {
        await logAppError('groq', detail, {
          status,
          details: { fnName, taskType: params.taskType, hasSession: Boolean(sessionData.session) },
        });
      }

      if (friendlyQuotaMessage) {
        throw new Error(friendlyQuotaMessage);
      }
      throw new Error(`خطا در فراخوانی دستیار هوشمند درس: ${detail}`);
    }

    const payload = data as { output?: string; model?: string; quota?: AIQuotaInfo } | null;
    output = (payload?.output ?? '').trim();
    model = payload?.model ?? GROQ_DEFAULT_MODEL;
    quota = payload?.quota;
  } else if (proxyUrl) {
    const res = await fetch(proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        taskType: params.taskType,
        context: sanitizedContext,
      }),
    });
    if (!res.ok) {
      await logAppError('groq', `Proxy returned HTTP ${res.status}`, {
        status: res.status,
        details: { proxyUrl, taskType: params.taskType },
      });
      throw new Error(`خطا در ارتباط با سرور Groq (HTTP ${res.status})`);
    }
    const data = (await res.json()) as { output?: string; model?: string; quota?: AIQuotaInfo };
    output = (data.output ?? '').trim();
    model = data.model ?? GROQ_DEFAULT_MODEL;
    quota = data.quota;
  } else {
    await logAppError('groq', 'Supabase client is not configured at build time', {
      details: { taskType: params.taskType },
    });
    throw new Error('سرویس سرور Groq (Supabase Edge Function) هنوز متصل نشده است.');
  }

  if (!output) {
    await logAppError('groq', 'Empty output returned from Groq function', {
      details: { taskType: params.taskType, model },
    });
    throw new Error('پاسخی از سرویس Groq دریافت نشد.');
  }

  await db.groqAnalyses.add({
    inputHash,
    presetId: params.taskType,
    presetTitle: params.historyLabel,
    inputText:
      sanitizedContext.userWriting ||
      sanitizedContext.focusWord ||
      sanitizedContext.grammarTitle ||
      sanitizedContext.unitTitle ||
      params.historyLabel,
    outputMarkdown: output,
    model,
    createdAt: new Date().toISOString(),
  });

  return { output, model, fromCache: false, inputHash, quota };
}
