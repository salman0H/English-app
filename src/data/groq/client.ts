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

export const GROQ_DEFAULT_MODEL = 'openai/gpt-oss-120b';
const MAX_WRITING_CHARS = 1800;

async function computeCacheHash(taskType: LessonAITaskType, payload: LessonAIContext): Promise<string> {
  const serialized = JSON.stringify({ taskType, ...payload });
  const data = new TextEncoder().encode(serialized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function runLessonAI(params: {
  taskType: LessonAITaskType;
  context: LessonAIContext;
  historyLabel: string;
}): Promise<{ output: string; model: string; fromCache: boolean; inputHash: string }> {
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
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        status = ctx.status;
        try {
          const errBody = (await ctx.json()) as {
            error?: string;
            message?: string;
            attemptedModels?: string[];
          };
          if (errBody?.error || errBody?.message) {
            detail = `${errBody.error || errBody.message} (HTTP ${ctx.status})`;
          }
          await logAppError('groq', detail, {
            status: ctx.status,
            details: {
              fnName,
              taskType: params.taskType,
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
      throw new Error(`خطا در فراخوانی دستیار هوشمند درس: ${detail}`);
    }

    output = ((data as { output?: string })?.output ?? '').trim();
    model = (data as { model?: string })?.model ?? GROQ_DEFAULT_MODEL;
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
    const data = (await res.json()) as { output?: string; model?: string };
    output = (data.output ?? '').trim();
    model = data.model ?? GROQ_DEFAULT_MODEL;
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

  return { output, model, fromCache: false, inputHash };
}
