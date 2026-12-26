import { useLiveQuery } from 'dexie-react-hooks';
import { Award, Bookmark, Flame, RefreshCw } from 'lucide-react';
import { db } from '../../data/db/dexie';

export function ProgressPage() {
  const dailyRows = useLiveQuery(() => db.dailyProgress.toArray(), []);
  const vocabRows = useLiveQuery(() => db.userVocabulary.toArray(), []);
  const reviewCount = useLiveQuery(() => db.reviewHistory.count(), []);

  const totalScore = (dailyRows ?? []).reduce((sum, r) => sum + r.scoreEarned, 0);
  const activeDays = (dailyRows ?? []).length;
  const bookmarkedCount = (vocabRows ?? []).filter((v) => v.isBookmarked).length;

  return (
    <div className="space-y-5">
      <div className="px-1">
        <h2 className="text-xl font-extrabold text-forest-950 dark:text-parchment-50">گزارش پیشرفت و امتیازها</h2>
        <p className="mt-1 text-xs text-forest-800/80 dark:text-parchment-200/75">
          خلاصه عملکرد مطالعه‌ات که در حافظه محلی ثبت شده و با ورود به حساب کاربری در Supabase همگام می‌شود.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="lamp-card rounded-3xl p-4 text-center">
          <Award className="mx-auto h-6 w-6 text-forest-600 dark:text-amber-300" />
          <p className="mt-2 text-2xl font-black text-forest-950 dark:text-parchment-50">{totalScore}</p>
          <p className="text-[11px] text-forest-800/70 dark:text-parchment-200/70">امتیاز کل</p>
        </div>

        <div className="lamp-card rounded-3xl p-4 text-center">
          <Flame className="mx-auto h-6 w-6 text-amber-600 dark:text-amber-300" />
          <p className="mt-2 text-2xl font-black text-forest-950 dark:text-parchment-50">{activeDays}</p>
          <p className="text-[11px] text-forest-800/70 dark:text-parchment-200/70">روز فعال</p>
        </div>

        <div className="lamp-card rounded-3xl p-4 text-center">
          <RefreshCw className="mx-auto h-6 w-6 text-forest-600 dark:text-forest-400" />
          <p className="mt-2 text-2xl font-black text-forest-950 dark:text-parchment-50">{reviewCount ?? 0}</p>
          <p className="text-[11px] text-forest-800/70 dark:text-parchment-200/70">مرور ثبت‌شده</p>
        </div>

        <div className="lamp-card rounded-3xl p-4 text-center">
          <Bookmark className="mx-auto h-6 w-6 text-forest-600 dark:text-forest-400" />
          <p className="mt-2 text-2xl font-black text-forest-950 dark:text-parchment-50">{bookmarkedCount}</p>
          <p className="text-[11px] text-forest-800/70 dark:text-parchment-200/70">لغات نشان‌شده</p>
        </div>
      </div>

      <section className="lamp-card rounded-3xl p-5">
        <h3 className="text-sm font-extrabold text-forest-950 dark:text-parchment-50">تاریخچه روزانه</h3>
        {!dailyRows || dailyRows.length === 0 ? (
          <p className="mt-3 text-xs text-forest-800/75 dark:text-parchment-200/75">
            هنوز فعالیت ثبت‌شده‌ای وجود ندارد. با انجام اولین مرور یا تحلیل متن، آمار امروزت ثبت می‌شود.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {dailyRows.map((row) => (
              <div
                key={row.studyDate}
                className="flex items-center justify-between rounded-2xl bg-forest-500/8 px-4 py-2.5 text-xs dark:bg-white/5"
              >
                <span className="ltr-text font-semibold">{row.studyDate}</span>
                <span>{row.reviewsCompleted} مرور</span>
                <span className="font-extrabold text-forest-700 dark:text-amber-300">+{row.scoreEarned} امتیاز</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
