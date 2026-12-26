import { AlertCircle, Loader2, Lock, RefreshCw, Shuffle, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCurriculumPack } from '../../data/content/roadmap';
import { addDailyScore } from '../../data/db/dexie';
import { runLessonAI } from '../../data/groq/client';
import { BiDiLines } from '../../design-system/BiDiLines';
import { useAppStore } from '../../store/useAppStore';
import { notifyApp } from '../../store/useNotificationStore';
import type { GrammarLesson } from '../../types/content';

interface ExampleState {
  loading: boolean;
  output: string;
  error: string;
  variation: number;
}

export function GrammarPage() {
  const user = useAppStore((s) => s.user);
  const bumpDailyShuffle = useAppStore((s) => s.bumpDailyShuffle);
  const { pool, pack, isLoading } = useCurriculumPack();

  const [viewMode, setViewMode] = useState<'today' | 'all'>('today');
  const [visibleCount, setVisibleCount] = useState(12);
  const [aiStates, setAiStates] = useState<Record<string, ExampleState>>({});

  const lessons = viewMode === 'today' ? (pack?.dailyGrammar ?? []) : (pool?.allGrammar ?? []);
  const shownLessons = viewMode === 'today' ? lessons : lessons.slice(0, visibleCount);
  const todayWords = (pack?.dailyVocabulary ?? []).slice(0, 8).map((v) => v.word);

  async function handleGenerateExamples(lesson: GrammarLesson, nextVariation?: number) {
    const current = aiStates[lesson.id];
    const variation = nextVariation ?? (current?.variation ?? 1);

    setAiStates((prev) => ({
      ...prev,
      [lesson.id]: {
        loading: true,
        output: prev[lesson.id]?.output ?? '',
        error: '',
        variation,
      },
    }));

    try {
      const res = await runLessonAI({
        taskType: 'grammar_examples',
        historyLabel: `مثال گرامر: ${lesson.title}`,
        context: {
          unitTitle: pack?.packTitle ?? 'بسته مطالعه امروز',
          grammarTitle: lesson.title,
          grammarSummary: lesson.summaryFa,
          targetWords: todayWords,
          variation,
        },
      });

      setAiStates((prev) => ({
        ...prev,
        [lesson.id]: {
          loading: false,
          output: res.output,
          error: '',
          variation,
        },
      }));

      if (!res.fromCache) {
        await addDailyScore(10);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در تولید مثال‌ها';
      notifyApp({ type: 'error', title: 'خطا در ساخت مثال گرامر', message: msg });
      setAiStates((prev) => ({
        ...prev,
        [lesson.id]: {
          loading: false,
          output: prev[lesson.id]?.output ?? '',
          error: msg,
          variation,
        },
      }));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <p className="text-xs font-semibold text-forest-700 dark:text-forest-300">
            {viewMode === 'today' ? 'مباحث رندوم بسته امروز' : 'کل جزوه و مباحث گرامر'}
          </p>
          <h2 className="text-xl font-extrabold text-forest-950 dark:text-parchment-50">آموزش و مثال‌سازی گرامر</h2>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex rounded-2xl border border-forest-600/15 bg-white/80 p-1 dark:border-white/10 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setViewMode('today')}
              className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                viewMode === 'today'
                  ? 'bg-forest-600 text-parchment-50 dark:bg-forest-500'
                  : 'text-forest-800/75 dark:text-parchment-200/75'
              }`}
            >
              امروز ({pack?.dailyGrammar.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                viewMode === 'all'
                  ? 'bg-forest-600 text-parchment-50 dark:bg-forest-500'
                  : 'text-forest-800/75 dark:text-parchment-200/75'
              }`}
            >
              همه ({pool?.allGrammar.length ?? 0})
            </button>
          </div>

          {viewMode === 'today' && (
            <button
              type="button"
              onClick={bumpDailyShuffle}
              title="انتخاب رندوم جدید"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-forest-600/15 bg-white/80 text-forest-800 transition hover:bg-forest-500/10 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {isLoading && <div className="app-card rounded-3xl p-6 text-center text-sm">در حال بارگذاری مباحث گرامر...</div>}

      {shownLessons.map((lesson) => {
        const ai = aiStates[lesson.id];
        return (
          <section key={lesson.id} className="app-card space-y-4 rounded-3xl p-5">
            <div className="space-y-2.5">
              <div dir="ltr" className="flex items-center justify-between gap-2">
                <h3 className="text-left text-lg font-extrabold tracking-tight text-forest-950 dark:text-parchment-50">
                  {lesson.title}
                </h3>
                <span className="shrink-0 rounded-md bg-forest-600/12 px-2 py-0.5 text-[11px] font-bold text-forest-800 dark:bg-forest-400/15 dark:text-forest-300">
                  {lesson.level}
                </span>
              </div>
              <div className="border-t border-forest-600/10 pt-2.5 dark:border-white/8">
                <p className="text-sm font-bold text-forest-700 dark:text-forest-300">{lesson.titleFa}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-forest-900/85 dark:text-parchment-100/85">
                  {lesson.summaryFa}
                </p>
              </div>
            </div>

            {lesson.rules.length > 0 && (
              <div className="space-y-2.5">
                {lesson.rules.map((rule, index) => (
                  <div
                    key={index}
                    className="rounded-2xl border border-forest-600/15 bg-white/75 p-3.5 dark:border-white/10 dark:bg-white/5"
                  >
                    <p
                      dir={/[\u0600-\u06FF]/.test(rule.pattern) ? 'rtl' : 'ltr'}
                      className={`text-xs font-bold text-forest-700 dark:text-forest-300 ${
                        /[\u0600-\u06FF]/.test(rule.pattern) ? 'text-right' : 'ltr-text'
                      }`}
                    >
                      {rule.pattern}
                    </p>
                    <p
                      dir={/[\u0600-\u06FF]/.test(rule.direct) ? 'rtl' : 'ltr'}
                      className={`mt-1 text-sm text-forest-950 dark:text-parchment-50 ${
                        /[\u0600-\u06FF]/.test(rule.direct) ? 'text-right' : 'ltr-text'
                      }`}
                    >
                      {rule.direct}
                    </p>
                    {rule.reported && (
                      <p
                        dir={/[\u0600-\u06FF]/.test(rule.reported) ? 'rtl' : 'ltr'}
                        className={`mt-1 text-xs font-medium text-forest-800/85 dark:text-parchment-200/80 ${
                          /[\u0600-\u06FF]/.test(rule.reported) ? 'text-right' : 'ltr-text'
                        }`}
                      >
                        {rule.reported}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {lesson.commonMistakeFa && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-amber-500/12 p-3.5 text-xs leading-relaxed text-amber-950 dark:bg-amber-400/10 dark:text-amber-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                <p>{lesson.commonMistakeFa}</p>
              </div>
            )}

            {/* بخش داینامیک Groq داخل خود کارت گرامر: تولید مثال‌های بیشتر با لغات همین درس */}
            <div className="border-t border-forest-600/10 pt-3.5 dark:border-white/8">
              {!user ? (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-2xl bg-forest-500/10 px-3.5 py-2 text-xs font-bold text-forest-800 transition hover:bg-forest-500/20 dark:text-forest-200"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>برای ساخت مثال‌های بیشتر با لغات این درس وارد حساب شو</span>
                </Link>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={ai?.loading}
                      onClick={() => void handleGenerateExamples(lesson, 1)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-forest-600 px-4 py-2 text-xs font-bold text-parchment-50 transition hover:bg-forest-700 disabled:opacity-60 dark:bg-forest-500"
                    >
                      {ai?.loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                      <span>
                        {ai?.loading ? 'در حال ساخت مثال با لغات درس...' : 'ساخت مثال بیشتر با لغات همین درس'}
                      </span>
                    </button>

                    {ai?.output && !ai.loading && (
                      <button
                        type="button"
                        onClick={() => void handleGenerateExamples(lesson, (ai.variation || 1) + 1)}
                        className="inline-flex items-center gap-1.5 rounded-2xl border border-forest-600/20 bg-white/80 px-3 py-2 text-xs font-bold text-forest-800 transition hover:bg-forest-500/10 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>مثال‌های جدیدتر</span>
                      </button>
                    )}
                  </div>

                  {ai?.error && (
                    <p className="rounded-2xl bg-rose-600/12 px-3 py-2 text-xs font-semibold text-rose-900 dark:text-rose-200">
                      {ai.error}
                    </p>
                  )}

                  {ai?.output && (
                    <div className="rounded-2xl border border-forest-600/15 bg-forest-50/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                      <p className="mb-2 text-[11px] font-bold text-forest-700 dark:text-forest-300">
                        مثال‌های اختصاصی ساخته‌شده با لغات بسته امروز
                      </p>
                      <BiDiLines text={ai.output} compact />
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        );
      })}

      {viewMode === 'all' && lessons.length > visibleCount && (
        <button
          type="button"
          onClick={() => setVisibleCount((c) => c + 12)}
          className="w-full rounded-2xl border border-forest-600/20 bg-white/80 py-3 text-xs font-bold text-forest-900 transition hover:bg-forest-500/10 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
        >
          نمایش مباحث بیشتر ({lessons.length - visibleCount} مورد باقی‌مانده)
        </button>
      )}
    </div>
  );
}
