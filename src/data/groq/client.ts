import { db } from '../db/dexie';
import { supabase } from '../supabase/client';

export interface GroqPromptPreset {
  id: string;
  title: string;
  shortDesc: string;
  systemPrompt: string;
  placeholder: string;
}

export const GROQ_DEFAULT_MODEL = 'llama-3.3-70b-versatile';
const MAX_INPUT_CHARS = 4000;

export const GROQ_PRESETS: GroqPromptPreset[] = [
  {
    id: 'vocab-b1-b2',
    title: 'استخراج لغات و عبارات کلیدی',
    shortDesc: 'لغات مهم، معنی فارسی، Collocation و مثال واقعی',
    placeholder: 'یک پاراگراف انگلیسی از کتاب، مقاله یا جزوه کلاس اینجا بگذار...',
    systemPrompt: `You are an expert English tutor helping a Persian-speaking learner transition from B1 to B2.
Extract the 5 to 8 most valuable B1/B2 vocabulary items or expressions from the user's text.
For each item, respond in clean structured Persian + English with:
- **Word / Expression** (Part of Speech, IPA)
- **معنی دقیق فارسی**
- **Collocations** (2–3 natural collocations)
- **مثال جدید کاربردی** + ترجمه فارسی
Keep it concise, practical, and tailored for real-world fluency.`,
  },
  {
    id: 'grammar-breakdown',
    title: 'کالبدشکافی گرامر متن',
    shortDesc: 'تحلیل ساختارهای گرامری، زمان‌ها و نکات ظریف به فارسی',
    placeholder: 'جملات یا متن انگلیسی مورد نظرت را برای تحلیل گرامر وارد کن...',
    systemPrompt: `You are an English grammar coach for Persian speakers (B1 to B2).
Analyze the key grammatical structures used in the provided English text (tenses, clauses, reported speech, modals, passive, linkers).
Explain each structure clearly in Persian, quote the exact part of the text, and give 1 extra example sentence to reinforce it.`,
  },
  {
    id: 'writing-correction',
    title: 'اصلاح متن و شکار خطاها',
    shortDesc: 'پیدا کردن اشتباهات زمان، حرف اضافه و نسخه بهبودیافته',
    placeholder: 'متن انگلیسی خودت را بنویس تا خطاها و نسخه طبیعی آن را ببینی...',
    systemPrompt: `You are a supportive B1→B2 English writing coach for a Persian speaker.
1. List every specific mistake in the user's text categorized by: Preposition / Verb Tense / Collocation / Sentence Structure / Word Choice, with a brief Persian explanation.
2. Provide a clean, natural B2-level rewritten version.
3. Highlight 2 concrete upgrades the learner should remember for next time.`,
  },
  {
    id: 'native-paraphrase',
    title: 'بازنویسی به بیان طبیعی',
    shortDesc: 'تبدیل جمله به دو سبک محاوره‌ای و کاری/آکادمیک',
    placeholder: 'جمله یا ایده‌ای که می‌خواهی طبیعی‌تر بیان کنی بنویس...',
    systemPrompt: `Rewrite the user's English text into two natural versions suitable for a B2 speaker:
1. **Natural Everyday / Spoken English**
2. **Polished Professional / Academic English**
Then briefly explain in Persian why the word choices and phrasing sound more natural.`,
  },
  {
    id: 'speaking-drills',
    title: 'ساخت تمرین مکالمه از روی متن',
    shortDesc: 'تولید ۳ سؤال شخصی + عبارات پیشنهادی برای پاسخ',
    placeholder: 'متن درس یا موضوع امروز را وارد کن تا سؤال‌های مکالمه ساخته شود...',
    systemPrompt: `Based on the user's educational text, create a short B1→B2 Speaking Practice pack:
- 3 realistic personal/opinion questions inspired by the text
- For each question, suggest 3 target collocations or phrases the learner should try to include in their answer
- Add a brief Persian tip on how to structure a 45-second answer.`,
  },
];

async function computeInputHash(presetId: string, normalizedText: string): Promise<string> {
  const data = new TextEncoder().encode(`${presetId}::${normalizedText}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface AnalyzeParams {
  text: string;
  preset: GroqPromptPreset;
  model?: string;
}

export async function runGroqAnalysis({
  text,
  preset,
  model = GROQ_DEFAULT_MODEL,
}: AnalyzeParams): Promise<{ output: string; model: string; fromCache: boolean; inputHash: string }> {
  const trimmed = text.trim().slice(0, MAX_INPUT_CHARS);
  const inputHash = await computeInputHash(preset.id, trimmed.toLowerCase());

  // بررسی کش محلی IndexedDB برای جلوگیری از مصرف تکراری Groq و Edge Function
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

  if (supabase) {
    const { data, error } = await supabase.functions.invoke('groq-analyze', {
      body: {
        text: trimmed,
        presetId: preset.id,
        systemPrompt: preset.systemPrompt,
        model,
      },
    });

    if (error) {
      throw new Error(`خطا در فراخوانی سرویس Groq: ${error.message}`);
    }

    const output = (data as { output?: string; model?: string })?.output?.trim();
    if (!output) {
      throw new Error('پاسخی از سرویس Groq دریافت نشد.');
    }

    return {
      output,
      model: (data as { model?: string })?.model ?? model,
      fromCache: false,
      inputHash,
    };
  }

  if (proxyUrl) {
    const res = await fetch(proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: trimmed,
        presetId: preset.id,
        systemPrompt: preset.systemPrompt,
        model,
      }),
    });
    if (!res.ok) {
      throw new Error('خطا در ارتباط با سرور Groq');
    }
    const data = (await res.json()) as { output?: string; model?: string };
    if (!data.output) throw new Error('پاسخی دریافت نشد.');
    return { output: data.output, model: data.model ?? model, fromCache: false, inputHash };
  }

  throw new Error('سرویس سرور Groq (Supabase Edge Function) هنوز روی محیط شما متصل نشده است.');
}
