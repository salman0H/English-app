import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, BookOpen, FileSearch, MessageCircle, PenTool, Play, RefreshCw, ScrollText, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db, getTodayKey } from '../../data/db/dexie';
import { useAppStore } from '../../store/useAppStore';

export function DashboardPage() {
  const { dailyGoalMinutes, dailyWordGoal, user } = useAppStore();
  const todayProgress = useLiveQuery(() => db.dailyProgress.get(getTodayKey()), []);
  const vocabStates = useLiveQuery(() => db.userVocabulary.toArray(), []);

  const dueCount = (vocabStates ?? []).filter((v) => new Date(v.dueAt) <= new Date()).length;
  const learnedCount = (vocabStates ?? []).filter((v) => v.repetitions > 0).length;
  const unitPercent = Math.min(100, Math.round(((learnedCount || 1) / 5) * 100));

  return (
    <div className="space-y-5">
      {/* خوشامدگویی زیر نور چراغ مطالعه */}
      <section className="px-1 pt-1">
        <h2 className="text-2xl font-extrabold tracking-tight text-forest-950 dark:text-parchment-50 sm:text-3xl">
          {user ? `سلام ${user.displayName}!` : 'آماده مطالعه امروز؟'}
        </h2>
        <p className="mt-1 text-sm text-forest-800/80 dark:text-parchment-200/75">
          هر روز یک قدم واقعی به سمت تسلط B2 و هدف مهاجرتت بردار.
        </p>
      </section>

      {/* کارت آمار سه ستونه */}
      <section className="lamp-card grid grid-cols-3 divide-x divide-x-reverse divide-forest-600/15 rounded-3xl p-4 text-center dark:divide-white/10">
        <div className="flex flex-col items-center gap-1 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-forest-500/12 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
            <BookOpen className="h-4 w-4" />
          </span>
          <span className="mt-1 text-xl font-extrabold text-forest-950 dark:text-parchment-50">
            {dailyWordGoal}
          </span>
          <span className="text-[11px] font-medium text-forest-800/70 dark:text-parchment-200/70">
            لغت هدف روز
          </span>
        </div>

        <div className="flex flex-col items-center gap-1 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
            <RefreshCw className="h-4 w-4" />
          </span>
          <span className="mt-1 text-xl font-extrabold text-forest-950 dark:text-parchment-50">
            {dueCount || 5}
          </span>
          <span className="text-[11px] font-medium text-forest-800/70 dark:text-parchment-200/70">
            مرور امروز
          </span>
        </div>

        <div className="flex flex-col items-center gap-1 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-forest-500/12 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
            <Target className="h-4 w-4" />
          </span>
          <span className="mt-1 text-xl font-extrabold text-forest-950 dark:text-parchment-50">
            {dailyGoalMinutes}m
          </span>
          <span className="text-[11px] font-medium text-forest-800/70 dark:text-parchment-200/70">
            هدف روزانه
          </span>
        </div>
      </section>

      {/* کارت ادامه یادگیری */}
      <section className="lamp-card rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-forest-950 dark:text-parchment-50">ادامه یادگیری</h3>
          <Link
            to="/vocabulary"
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:text-forest-900 dark:text-forest-300"
          >
            <span>مشاهده همه</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="ltr-text text-xs font-semibold text-forest-700 dark:text-forest-300">
              Unit 10 · Getting Better
            </p>
            <h4 className="ltr-text mt-0.5 text-lg font-extrabold text-forest-950 dark:text-parchment-50">
              Healthy Lifestyle
            </h4>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-forest-900/10 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-forest-600 transition-all duration-500 dark:bg-forest-400"
                  style={{ width: `${unitPercent}%` }}
                />
              </div>
              <span className="text-xs font-bold text-forest-800 dark:text-parchment-200">
                {unitPercent}%
              </span>
            </div>
          </div>

          <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-forest-600/10 text-forest-800 dark:bg-amber-300/10 dark:text-amber-200">
            <span className="text-lg font-black">{todayProgress?.scoreEarned ?? 0}</span>
            <span className="text-[10px] font-semibold">امتیاز امروز</span>
          </div>
        </div>

        <Link
          to="/review"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-forest-600 py-3 text-sm font-bold text-parchment-50 shadow-sm transition hover:bg-forest-700 active:scale-[0.99] dark:bg-forest-500 dark:hover:bg-forest-400"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>شروع جلسه مطالعه امروز</span>
        </Link>
      </section>

      {/* گرید چهار مهارت اصلی */}
      <section className="grid grid-cols-2 gap-3.5">
        <Link
          to="/vocabulary"
          className="lamp-card group flex items-center gap-3 rounded-3xl p-4 transition hover:-translate-y-0.5"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest-500/15 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
            <BookOpen className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-forest-950 dark:text-parchment-50">واژگان</p>
            <p className="truncate text-[11px] text-forest-800/70 dark:text-parchment-200/70">
              معنی، Collocation، مثال
            </p>
          </div>
        </Link>

        <Link
          to="/grammar"
          className="lamp-card group flex items-center gap-3 rounded-3xl p-4 transition hover:-translate-y-0.5"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest-500/15 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
            <ScrollText className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-forest-950 dark:text-parchment-50">گرامر</p>
            <p className="truncate text-[11px] text-forest-800/70 dark:text-parchment-200/70">
              Reported Speech و تمرین
            </p>
          </div>
        </Link>

        <Link
          to="/analyze?preset=speaking-drills"
          className="lamp-card group flex items-center gap-3 rounded-3xl p-4 transition hover:-translate-y-0.5"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
            <MessageCircle className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-forest-950 dark:text-parchment-50">Speaking</p>
            <p className="truncate text-[11px] text-forest-800/70 dark:text-parchment-200/70">
              تمرین پاسخ و Paraphrase
            </p>
          </div>
        </Link>

        <Link
          to="/analyze?preset=writing-correction"
          className="lamp-card group flex items-center gap-3 rounded-3xl p-4 transition hover:-translate-y-0.5"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
            <PenTool className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-forest-950 dark:text-parchment-50">Writing</p>
            <p className="truncate text-[11px] text-forest-800/70 dark:text-parchment-200/70">
              اصلاح متن و ثبت خطا
            </p>
          </div>
        </Link>
      </section>

      {/* کارت تحلیلگر آموزشی Groq با پرامپت‌های آماده */}
      <section className="lamp-card flex flex-col justify-between gap-3 rounded-3xl p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-forest-700 text-amber-100 shadow-sm dark:bg-forest-600">
            <FileSearch className="h-6 w-6" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-forest-950 dark:text-parchment-50">
              آزمایشگاه تحلیل متن (Groq API)
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-forest-800/80 dark:text-parchment-200/75">
              متن کتاب یا Writing خودت را بده تا با پرامپت‌های آماده، لغات B1→B2، گرامر و خطاهای آن را تحلیل کند.
            </p>
          </div>
        </div>
        <Link
          to="/analyze"
          className="inline-flex shrink-0 items-center justify-center rounded-2xl border border-forest-600/30 bg-forest-600/10 px-4 py-2.5 text-xs font-bold text-forest-900 transition hover:bg-forest-600 hover:text-parchment-50 dark:border-amber-200/20 dark:bg-amber-200/10 dark:text-amber-100 dark:hover:bg-forest-500"
        >
          باز کردن تحلیلگر
        </Link>
      </section>
    </div>
  );
}
