import { useLiveQuery } from 'dexie-react-hooks';
import { Clock, Loader2, Lock, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { addDailyScore, db } from '../../data/db/dexie';
import { GROQ_PRESETS, runGroqAnalysis } from '../../data/groq/client';
import { useAppStore } from '../../store/useAppStore';

export function GroqAnalyzerPage() {
  const [searchParams] = useSearchParams();
  const initialPreset = searchParams.get('preset');

  const user = useAppStore((s) => s.user);
  const [selectedPresetId, setSelectedPresetId] = useState(
    GROQ_PRESETS.some((p) => p.id === initialPreset) ? initialPreset! : GROQ_PRESETS[0].id,
  );
  const [inputText, setInputText] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const history = useLiveQuery(() => db.groqAnalyses.orderBy('id').reverse().limit(5).toArray(), []);

  useEffect(() => {
    if (initialPreset && GROQ_PRESETS.some((p) => p.id === initialPreset)) {
      setSelectedPresetId(initialPreset);
    }
  }, [initialPreset]);

  const activePreset = GROQ_PRESETS.find((p) => p.id === selectedPresetId) ?? GROQ_PRESETS[0];

  if (!user) {
    return (
      <div className="app-card mx-auto max-w-md rounded-3xl p-7 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-600/12 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
          <Lock className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-lg font-extrabold text-forest-950 dark:text-parchment-50">
          تحلیل متن با Groq مخصوص کاربران واردشده است
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-forest-800/80 dark:text-parchment-200/75">
          برای استفاده از پرامپت‌های آماده و ذخیره تاریخچه تحلیل‌ها بدون نیاز به تنظیم کلید API، وارد حساب کاربری خود شو.
        </p>
        <Link
          to="/login"
          className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-forest-600 py-3 text-sm font-bold text-parchment-50 transition hover:bg-forest-700 dark:bg-forest-500"
        >
          ورود یا ثبت‌نام
        </Link>
      </div>
    );
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!inputText.trim()) return;

    setLoading(true);
    setError('');
    setOutput('');

    try {
      const result = await runGroqAnalysis({
        text: inputText,
        preset: activePreset,
      });

      setOutput(result.output);
      if (!result.fromCache) {
        await db.groqAnalyses.add({
          inputHash: result.inputHash,
          presetId: activePreset.id,
          presetTitle: activePreset.title,
          inputText: inputText.trim(),
          outputMarkdown: result.output,
          model: result.model,
          createdAt: new Date().toISOString(),
        });
        await addDailyScore(15);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطای ناشناخته در اجرای تحلیل');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="px-1">
        <h2 className="text-xl font-extrabold text-forest-950 dark:text-parchment-50">
          تحلیل متن آموزشی (Groq)
        </h2>
        <p className="mt-1 text-xs text-forest-800/80 dark:text-parchment-200/75">
          یک پرامپت آماده انتخاب کن، متن انگلیسی یا تمرین خودت را بده و تحلیل دقیق بگیر.
        </p>
      </div>

      {/* انتخابگر پرامپت‌های آماده */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {GROQ_PRESETS.map((preset) => {
          const isSelected = preset.id === activePreset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setSelectedPresetId(preset.id)}
              className={`rounded-2xl border p-3.5 text-right transition ${
                isSelected
                  ? 'border-forest-600 bg-forest-600 text-parchment-50 shadow-sm dark:border-forest-400 dark:bg-forest-500'
                  : 'app-card text-forest-950 hover:border-forest-600/40 dark:text-parchment-100'
              }`}
            >
              <p className="text-xs font-extrabold">{preset.title}</p>
              <p
                className={`mt-1 text-[11px] leading-relaxed ${
                  isSelected ? 'text-parchment-100/90' : 'text-forest-800/70 dark:text-parchment-200/70'
                }`}
              >
                {preset.shortDesc}
              </p>
            </button>
          );
        })}
      </div>

      {/* فرم ورود متن */}
      <form onSubmit={handleAnalyze} className="app-card space-y-4 rounded-3xl p-5">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-forest-900 dark:text-parchment-100">
            متن آموزشی یا تمرین شما
          </label>
          <textarea
            rows={5}
            dir="auto"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={activePreset.placeholder}
            className="w-full rounded-2xl border border-forest-600/20 bg-white/85 p-3.5 text-sm leading-relaxed text-forest-950 outline-none focus:border-forest-600 dark:border-white/10 dark:bg-black/25 dark:text-parchment-50"
          />
        </div>

        {error && (
          <p className="rounded-2xl bg-rose-600/12 px-3.5 py-2.5 text-xs font-semibold text-rose-900 dark:text-rose-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !inputText.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-forest-600 py-3 text-sm font-bold text-parchment-50 transition hover:bg-forest-700 disabled:opacity-50 dark:bg-forest-500"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          <span>{loading ? 'در حال تحلیل با Groq...' : `اجرای تحلیل: ${activePreset.title}`}</span>
        </button>
      </form>

      {/* نتیجه تحلیل */}
      {output && (
        <section className="app-card rounded-3xl p-5">
          <h3 className="mb-3 text-sm font-extrabold text-forest-900 dark:text-forest-300">
            خروجی تحلیل آموزشی
          </h3>
          <div className="space-y-1.5 text-sm leading-7 text-forest-950 dark:text-parchment-100">
            {output.split('\n').map((line, idx) => {
              const hasPersian = /[\u0600-\u06FF]/.test(line);
              return (
                <p
                  key={idx}
                  dir={hasPersian ? 'rtl' : 'ltr'}
                  className={`min-h-[1.25rem] ${hasPersian ? 'text-right' : 'ltr-text'}`}
                >
                  {line}
                </p>
              );
            })}
          </div>
        </section>
      )}

      {/* تاریخچه تحلیل‌های اخیر */}
      {history && history.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="flex items-center gap-1.5 px-1 text-xs font-bold text-forest-800/80 dark:text-parchment-200/80">
            <Clock className="h-3.5 w-3.5" />
            <span>تحلیل‌های اخیر</span>
          </h3>
          {history.map((item) => (
            <details key={item.id} className="app-card rounded-2xl p-3.5">
              <summary className="cursor-pointer text-right text-xs font-bold text-forest-950 dark:text-parchment-50">
                {item.presetTitle} —{' '}
                <span className="font-normal text-forest-700 dark:text-parchment-200/75">
                  {item.inputText.slice(0, 65)}...
                </span>
              </summary>
              <div className="mt-3 space-y-1 border-t border-forest-600/15 pt-3 text-xs leading-6 text-forest-900 dark:border-white/10 dark:text-parchment-100">
                {item.outputMarkdown.split('\n').map((line, idx) => {
                  const hasPersian = /[\u0600-\u06FF]/.test(line);
                  return (
                    <p
                      key={idx}
                      dir={hasPersian ? 'rtl' : 'ltr'}
                      className={`min-h-[1rem] ${hasPersian ? 'text-right' : 'ltr-text'}`}
                    >
                      {line}
                    </p>
                  );
                })}
              </div>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
