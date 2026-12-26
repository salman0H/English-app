import { CheckCircle2, RotateCcw, Shuffle, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useCurriculumPack } from '../../data/content/roadmap';
import { addDailyScore, db, enqueueSync } from '../../data/db/dexie';
import { flushSyncOutbox, scheduleSyncFlush } from '../../data/sync/syncEngine';
import { scheduleNextReview, type ReviewRating } from '../../engine/fsrs/scheduler';
import { useAppStore } from '../../store/useAppStore';

const RATING_BUTTONS: Array<{ rating: ReviewRating; label: string; points: number; style: string }> = [
  { rating: 1, label: 'دوباره', points: 2, style: 'bg-rose-700/12 text-rose-900 dark:bg-rose-400/15 dark:text-rose-200' },
  { rating: 2, label: 'سخت', points: 5, style: 'bg-amber-600/15 text-amber-950 dark:bg-amber-400/15 dark:text-amber-200' },
  { rating: 3, label: 'خوب', points: 10, style: 'bg-forest-600 text-parchment-50 dark:bg-forest-500' },
  { rating: 4, label: 'آسان', points: 12, style: 'bg-forest-800 text-parchment-50 dark:bg-forest-400 dark:text-forest-950' },
];

export function ReviewPage() {
  const userId = useAppStore((s) => s.user?.id);
  const bumpDailyShuffle = useAppStore((s) => s.bumpDailyShuffle);
  const { pack, isLoading } = useCurriculumPack();

  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [sessionScore, setSessionScore] = useState(0);

  const cards = pack?.reviewQueue ?? [];
  const currentCard = cards[index];
  const isDone = cards.length > 0 && index >= cards.length;

  async function handleRate(rating: ReviewRating, points: number) {
    if (!currentCard) return;
    const existing = await db.userVocabulary.get(currentCard.id);
    const updated = scheduleNextReview(existing, currentCard.id, rating);
    const eventId = crypto.randomUUID();
    const reviewedAt = new Date().toISOString();

    await db.userVocabulary.put(updated);
    await db.reviewHistory.add({
      eventId,
      contentId: currentCard.id,
      rating,
      reviewedAt,
      synced: false,
    });

    await enqueueSync('user_vocabulary', currentCard.id, {
      content_id: updated.contentId,
      state: updated.state,
      stability: updated.stability,
      difficulty: updated.difficulty,
      repetitions: updated.repetitions,
      lapses: updated.lapses,
      is_bookmarked: updated.isBookmarked,
      due_at: updated.dueAt,
      last_reviewed_at: updated.lastReviewedAt,
      updated_at: updated.updatedAt,
    });
    await enqueueSync('review_history', eventId, {
      event_id: eventId,
      content_id: currentCard.id,
      rating,
      reviewed_at: reviewedAt,
    });
    await addDailyScore(points, { reviews: 1, words: existing ? 0 : 1 });

    const nextIndex = index + 1;
    if (nextIndex >= cards.length) {
      void flushSyncOutbox(userId);
    } else {
      scheduleSyncFlush(userId);
    }

    setSessionScore((s) => s + points);
    setRevealed(false);
    setIndex(nextIndex);
  }

  function speak(word: string) {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word);
      u.lang = 'en-US';
      window.speechSynthesis.speak(u);
    }
  }

  if (isDone) {
    return (
      <div className="app-card mx-auto max-w-lg rounded-3xl p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-forest-600 dark:text-forest-400" />
        <h2 className="mt-3 text-xl font-extrabold text-forest-950 dark:text-parchment-50">
          جلسه مرور با موفقیت تمام شد
        </h2>
        <p className="mt-2 text-sm text-forest-800/80 dark:text-parchment-200/80">
          در این نوبت <span className="font-extrabold text-forest-700 dark:text-amber-300">{sessionScore} امتیاز</span> به دست آوردی و زمان مرور بعدی هر لغت با الگوریتم FSRS ذخیره شد.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              bumpDailyShuffle();
              setIndex(0);
              setSessionScore(0);
              setRevealed(false);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-forest-600 px-5 py-2.5 text-sm font-bold text-parchment-50 hover:bg-forest-700"
          >
            <Shuffle className="h-4 w-4" />
            <span>دور جدید با کارت‌های رندوم</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setSessionScore(0);
              setRevealed(false);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-forest-600/20 px-4 py-2.5 text-sm font-bold text-forest-800 dark:border-white/15 dark:text-parchment-100"
          >
            <RotateCcw className="h-4 w-4" />
            <span>مرور همین دسته</span>
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || !currentCard) {
    return <div className="app-card rounded-3xl p-6 text-center text-sm">در حال آماده‌سازی کارت‌های رندوم مرور...</div>;
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between px-1 text-xs font-semibold text-forest-800/80 dark:text-parchment-200/80">
        <span>کارت {index + 1} از {cards.length}</span>
        <span>امتیاز جلسه: {sessionScore}</span>
      </div>

      <div className="app-card flex min-h-[320px] flex-col justify-between rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-forest-600/12 px-3 py-1 text-xs font-bold text-forest-800 dark:text-forest-300">
            {currentCard.partOfSpeech} · {currentCard.level}
          </span>
          <button
            type="button"
            onClick={() => speak(currentCard.word)}
            className="rounded-2xl bg-forest-500/12 p-2.5 text-forest-800 dark:text-forest-200"
            title="پخش تلفظ"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>

        <div className="my-6 text-center">
          <h2 dir="ltr" className="text-center text-3xl font-extrabold tracking-tight text-forest-950 dark:text-parchment-50">
            {currentCard.word}
          </h2>
          {currentCard.phonetic && (
            <p dir="ltr" className="mt-1 text-center font-mono text-sm text-forest-700/80 dark:text-parchment-200/70">
              {currentCard.phonetic}
            </p>
          )}

          {revealed && (
            <div className="mt-6 space-y-3 border-t border-forest-600/15 pt-5 dark:border-white/10">
              <p dir="rtl" className="text-right text-base font-bold text-forest-900 dark:text-parchment-50">
                {currentCard.meaningFa}
              </p>
              {currentCard.definitionEn && (
                <p
                  dir="ltr"
                  className="rounded-xl border border-forest-600/10 bg-white/60 px-3 py-2 text-left text-xs leading-relaxed text-forest-800/85 dark:border-white/8 dark:bg-white/[0.03] dark:text-parchment-200/80"
                >
                  {currentCard.definitionEn}
                </p>
              )}
              {currentCard.examples[0] && (
                <div className="rounded-2xl bg-forest-500/8 p-3 dark:bg-white/5">
                  <p dir="ltr" className="text-left text-xs font-medium leading-relaxed text-forest-950 dark:text-parchment-50">
                    {currentCard.examples[0].en}
                  </p>
                  <div className="my-1.5 border-t border-forest-600/10 dark:border-white/8" />
                  <p dir="rtl" className="text-right text-[11px] leading-relaxed text-forest-800/80 dark:text-parchment-200/75">
                    {currentCard.examples[0].fa}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {!revealed ? (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="w-full rounded-full bg-forest-600 py-3.5 text-sm font-bold text-parchment-50 transition hover:bg-forest-700 dark:bg-forest-500"
          >
            نمایش معنی و مثال
          </button>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {RATING_BUTTONS.map((btn) => (
              <button
                key={btn.rating}
                type="button"
                onClick={() => handleRate(btn.rating, btn.points)}
                className={`rounded-2xl py-3 text-xs font-bold transition active:scale-95 ${btn.style}`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
