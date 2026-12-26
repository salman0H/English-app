export interface GroqPromptPreset {
  id: string;
  title: string;
  shortDesc: string;
  systemPrompt: string;
  placeholder: string;
}

export const GROQ_DEFAULT_MODEL = 'llama-3.3-70b-versatile';

export const GROQ_PRESETS: GroqPromptPreset[] = [
  {
    id: 'vocab-b1-b2',
    title: 'استخراج لغات B1→B2 و Collocation',
    shortDesc: 'لغات کلیدی، معنی فارسی، Collocation و مثال واقعی از متن',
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
    title: 'اصلاح Writing و شکار خطاها',
    shortDesc: 'پیدا کردن اشتباهات زمان، حرف اضافه، Collocation و نسخه بهبودیافته',
    placeholder: 'متن Writing خودت را بنویس تا خطاها و نسخه B2 آن را ببینی...',
    systemPrompt: `You are a supportive B1→B2 English writing coach for a Persian speaker.
1. List every specific mistake in the user's text categorized by: Preposition / Verb Tense / Collocation / Sentence Structure / Word Choice, with a brief Persian explanation.
2. Provide a clean, natural B2-level rewritten version.
3. Highlight 2 concrete upgrades the learner should remember for next time.`,
  },
  {
    id: 'native-paraphrase',
    title: 'Paraphrase و ارتقا به بیان طبیعی',
    shortDesc: 'بازنویسی جمله به دو سبک محاوره‌ای و آکادمیک/کاری',
    placeholder: 'جمله یا ایده‌ای که می‌خواهی طبیعی‌تر بیان کنی بنویس...',
    systemPrompt: `Rewrite the user's English text into two natural versions suitable for a B2 speaker:
1. **Natural Everyday / Spoken English**
2. **Polished Professional / Academic English**
Then briefly explain in Persian why the word choices and phrasing sound more natural.`,
  },
  {
    id: 'speaking-drills',
    title: 'ساخت تمرین Speaking از روی متن',
    shortDesc: 'تولید ۳ سؤال شخصی + کلمات کلیدی پیشنهادی برای پاسخ',
    placeholder: 'متن درس یا موضوع امروز را وارد کن تا سؤال‌های Speaking ساخته شود...',
    systemPrompt: `Based on the user's educational text, create a short B1→B2 Speaking Practice pack:
- 3 realistic personal/opinion questions inspired by the text
- For each question, suggest 3 target collocations or phrases the learner should try to include in their answer
- Add a brief Persian tip on how to structure a 45-second answer.`,
  },
];

interface AnalyzeParams {
  text: string;
  preset: GroqPromptPreset;
  apiKey?: string;
  model?: string;
}

export async function runGroqAnalysis({
  text,
  preset,
  apiKey,
  model = GROQ_DEFAULT_MODEL,
}: AnalyzeParams): Promise<{ output: string; model: string }> {
  const proxyUrl = import.meta.env.VITE_GROQ_PROXY_URL as string | undefined;

  if (proxyUrl) {
    const res = await fetch(proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        presetId: preset.id,
        systemPrompt: preset.systemPrompt,
        model,
      }),
    });
    if (!res.ok) {
      throw new Error('خطا در ارتباط با سرور پروکسی Groq');
    }
    const data = (await res.json()) as { output: string; model?: string };
    return { output: data.output, model: data.model ?? model };
  }

  if (!apiKey?.trim()) {
    throw new Error('ابتدا کلید Groq API خود را در بخش تنظیمات (یا همین صفحه) وارد کنید.');
  }

  const endpoint = ['https://', 'api.groq.com', '/openai/v1/chat/completions'].join('');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      messages: [
        { role: 'system', content: preset.systemPrompt },
        { role: 'user', content: text },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`خطای Groq API (${response.status}): ${errText.slice(0, 140)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    model?: string;
  };

  const output = data.choices?.[0]?.message?.content?.trim();
  if (!output) {
    throw new Error('پاسخی از Groq دریافت نشد.');
  }

  return { output, model: data.model ?? model };
}
