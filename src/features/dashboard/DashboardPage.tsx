import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  MessageCircle,
  PenTool,
  Play,
  RefreshCw,
  ScrollText,
  Shuffle,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCurriculumPack } from '../../data/content/roadmap';
import { db, getTodayKey } from '../../data/db/dexie';
import { useAppStore } from '../../store/useAppStore';

export function DashboardPage() {
  const { dailyGoalMinutes, user, customDisplayName, bumpDailyShuffle } = useAppStore();
  const displayName = user?.displayName || customDisplayName;
  const todayProgress = useLiveQuery(() => db.dailyProgress.get(getTodayKey()), []);
  const { pack } = useCurriculumPack();

  const dailyVocabCount = pack?.dailyVocabulary.length ?? 0;
  const dueCount = pack?.stats.dueCount ?? 0;
  const overallPercent = pack?.stats.overallPercent ?? 0;
  const totalVocabPool = pack?.stats.totalVocabPool ?? 0;
  const learnedCount = pack?.stats.learnedCount ?? 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* خوشامدگویی */}
      <section className="px-1">
        <h2 className="text-2xl font-extrabold tracking-tight text-forest-950 dark:text-parchment-50 sm:text-3xl">
          {displayName ? `سلام ${displayName}!` : 'آماده مطالعه امروز؟'}
        </h2>
        <p className="mt-1 text-sm text-forest-800/80 dark:text-parchment-200/75">
          بسته امروزت به‌صورت رندوم از منابع درسی خودت چیده شده است.
        </p>
      </section>

      {/* کارت آمار سه ستونه */}
      <section className="app-card grid grid-cols-3 divide-x divide-x-reverse divide-forest-600/12 rounded-3xl p-4 text-center dark:divide-white/10">
        <div className="flex flex-col items-center gap-1 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-500/15 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
            <BookOpen className="h-4 w-4" />
          </span>
          <span className="mt-1 text-xl font-extrabold text-forest-950 dark:text-parchment-50">
            {dailyVocabCount}
          </span>
          <span className="text-[11px] font-medium text-forest-800/75 dark:text-parchment-200/70">
            لغت امروز
          </span>
        </div>

        <div className="flex flex-col items-center gap-1 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-500/15 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
            <RefreshCw className="h-4 w-4" />
          </span>
          <span className="mt-1 text-xl font-extrabold text-forest-950 dark:text-parchment-50">
            {dueCount || pack?.reviewQueue.length || 0}
          </span>
          <span className="text-[11px] font-medium text-forest-800/75 dark:text-parchment-200/70">
            صف مرور
          </span>
        </div>

        <div className="flex flex-col items-center gap-1 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-500/15 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
            <Target className="h-4 w-4" />
          </span>
          <span className="mt-1 text-xl font-extrabold text-forest-950 dark:text-parchment-50">
            {dailyGoalMinutes}m
          </span>
          <span className="text-[11px] font-medium text-forest-800/75 dark:text-parchment-200/70">
            هدف روزانه
          </span>
        </div>
      </section>

      {/* کارت بسته مطالعه رندوم امروز */}
      <section className="app-card rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-forest-950 dark:text-parchment-50">بسته رندوم امروز</h3>
          <button
            type="button"
            onClick={bumpDailyShuffle}
            className="inline-flex items-center gap-1.5 rounded-full bg-forest-500/12 px-3 py-1 text-[11px] font-bold text-forest-800 transition hover:bg-forest-500/20 dark:text-forest-200"
          >
            <Shuffle className="h-3 w-3" />
            <span>چیدمان جدید</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-forest-700 dark:text-forest-300">
              تمرکز گرامری امروز · {learnedCount} از {totalVocabPool} لغت مرور شده
            </p>
            <h4 dir="ltr" className="mt-1 truncate text-right text-base font-extrabold text-forest-950 dark:text-parchment-50">
              {pack?.packTitle ?? 'در حال آماده‌سازی...'}
            </h4>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-forest-900/10 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-forest-600 transition-all duration-500 dark:bg-forest-400"
                  style={{ width: `${overallPercent}%` }}
                />
              </div>
              <span className="text-xs font-bold text-forest-800 dark:text-parchment-200">
                {overallPercent}%
              </span>
            </div>
          </div>

          <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-forest-600/10 text-forest-800 dark:bg-forest-400/15 dark:text-forest-200">
            <span className="text-lg font-black">{todayProgress?.scoreEarned ?? 0}</span>
            <span className="text-[10px] font-semibold">امتیاز امروز</span>
          </div>
        </div>

        {pack && pack.writingTask.targetWords.length > 0 && (
          <div dir="ltr" className="mt-3.5 flex flex-wrap gap-1.5 border-t border-forest-600/10 pt-3 dark:border-white/8">
            {pack.writingTask.targetWords.map((w) => (
              <span
                key={w}
                className="rounded-lg bg-forest-500/10 px-2 py-0.5 text-[11px] font-semibold text-forest-900 dark:bg-white/5 dark:text-parchment-100"
              >
                {w}
              </span>
            ))}
          </div>
        )}

        <Link
          to="/review"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-forest-600 py-3 text-sm font-bold text-parchment-50 shadow-sm transition hover:bg-forest-700 active:scale-[0.99] dark:bg-forest-500 dark:hover:bg-forest-400"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>شروع مرور هوشمند امروز</span>
        </Link>
      </section>

      {/* گرید چهار مهارت اصلی */}
      <section className="grid grid-cols-2 gap-3">
        <Link
          to="/vocabulary"
          className="app-card flex items-center justify-between gap-2 rounded-3xl p-3.5 transition hover:-translate-y-0.5 sm:p-4"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-forest-500/15 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
              <BookOpen className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-forest-950 dark:text-parchment-50">واژگان</p>
              <p className="truncate text-[11px] text-forest-800/75 dark:text-parchment-200/70">
                بسته رندوم و لغات مرتبط
              </p>
            </div>
          </div>
          <ChevronLeft className="h-4 w-4 shrink-0 text-forest-700/50 dark:text-parchment-200/40" />
        </Link>

        <Link
          to="/grammar"
          className="app-card flex items-center justify-between gap-2 rounded-3xl p-3.5 transition hover:-translate-y-0.5 sm:p-4"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-forest-500/15 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
              <ScrollText className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-forest-950 dark:text-parchment-50">گرامر</p>
              <p className="truncate text-[11px] text-forest-800/75 dark:text-parchment-200/70">
                مثال‌سازی با لغات درس
              </p>
            </div>
          </div>
          <ChevronLeft className="h-4 w-4 shrink-0 text-forest-700/50 dark:text-parchment-200/40" />
        </Link>

        <Link
          to="/analyze?preset=speaking-drills"
          className="app-card flex items-center justify-between gap-2 rounded-3xl p-3.5 transition hover:-translate-y-0.5 sm:p-4"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-forest-500/15 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
              <MessageCircle className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-forest-950 dark:text-parchment-50">مکالمه</p>
              <p className="truncate text-[11px] text-forest-800/75 dark:text-parchment-200/70">
                سؤال‌های همین درس
              </p>
            </div>
          </div>
          <ChevronLeft className="h-4 w-4 shrink-0 text-forest-700/50 dark:text-parchment-200/40" />
        </Link>

        <Link
          to="/analyze?preset=writing-feedback"
          className="app-card flex items-center justify-between gap-2 rounded-3xl p-3.5 transition hover:-translate-y-0.5 sm:p-4"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-forest-500/15 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
              <PenTool className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-forest-950 dark:text-parchment-50">رایتینگ</p>
              <p className="truncate text-[11px] text-forest-800/75 dark:text-parchment-200/70">
                نگارش و فیدبک درس
              </p>
            </div>
          </div>
          <ChevronLeft className="h-4 w-4 shrink-0 text-forest-700/50 dark:text-parchment-200/40" />
        </Link>
      </section>

      {/* رودمپ درسی داینامیک */}
      {pack && pack.roadmapStages.length > 0 && (
        <section className="app-card space-y-3 rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-forest-950 dark:text-parchment-50">
                رودمپ یادگیری (B1 به B2)
              </h3>
              <p className="mt-0.5 text-[11px] text-forest-800/75 dark:text-parchment-200/70">
                پویا بر اساس {totalVocabPool} لغت و {pack.stats.totalGrammarPool} مبحث گرامری موجود
              </p>
            </div>
            <Link
              to="/vocabulary"
              className="inline-flex items-center gap-1 text-xs font-bold text-forest-700 dark:text-forest-300"
            >
              <span>همه لغات</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {pack.roadmapStages.map((stage) => (
              <div
                key={stage.id}
                className={`rounded-2xl border p-3.5 ${
                  stage.status === 'active'
                    ? 'border-forest-600/30 bg-forest-50/70 dark:border-forest-400/30 dark:bg-forest-500/10'
                    : 'border-forest-600/10 bg-white/60 dark:border-white/8 dark:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {stage.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-forest-600 dark:text-forest-400" />
                    ) : (
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          stage.status === 'active'
                            ? 'bg-forest-600 dark:bg-forest-400'
                            : 'bg-forest-900/20 dark:bg-white/20'
                        }`}
                      />
                    )}
                    <p className="text-xs font-extrabold text-forest-950 dark:text-parchment-50">{stage.titleFa}</p>
                  </div>
                  <span className="text-[11px] font-bold text-forest-700 dark:text-forest-300">
                    {stage.done}/{stage.total}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-forest-800/70 dark:text-parchment-200/65">{stage.subtitle}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-forest-900/10 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-forest-600 transition-all dark:bg-forest-400"
                    style={{ width: `${stage.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
