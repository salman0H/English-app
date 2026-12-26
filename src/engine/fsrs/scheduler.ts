import type { LocalUserVocabulary } from '../../data/db/dexie';

export type ReviewRating = 1 | 2 | 3 | 4; // 1: Again, 2: Hard, 3: Good, 4: Easy

const RATING_INTERVAL_DAYS: Record<ReviewRating, number> = {
  1: 0.01, // ~15 minutes
  2: 1,
  3: 3,
  4: 7,
};

export function scheduleNextReview(
  current: LocalUserVocabulary | undefined,
  contentId: string,
  rating: ReviewRating,
): LocalUserVocabulary {
  const now = new Date();
  const prevReps = current?.repetitions ?? 0;
  const prevStability = current?.stability ?? 1;
  const prevDifficulty = current?.difficulty ?? 5;
  const prevLapses = current?.lapses ?? 0;

  let nextStability = prevStability;
  let nextDifficulty = prevDifficulty;
  let nextReps = prevReps;
  let nextLapses = prevLapses;
  let state: LocalUserVocabulary['state'] = 'review';

  if (rating === 1) {
    nextLapses += 1;
    nextReps = 0;
    nextStability = Math.max(0.5, prevStability * 0.5);
    nextDifficulty = Math.min(10, prevDifficulty + 0.8);
    state = 'relearning';
  } else {
    nextReps += 1;
    const multiplier = rating === 2 ? 1.2 : rating === 3 ? 2.1 : 2.8;
    nextStability = prevReps === 0 ? RATING_INTERVAL_DAYS[rating] : Math.min(180, prevStability * multiplier);
    nextDifficulty = Math.max(1, Math.min(10, prevDifficulty + (rating === 2 ? 0.2 : rating === 4 ? -0.4 : -0.1)));
    state = nextReps >= 2 ? 'review' : 'learning';
  }

  const dueDate = new Date(now.getTime() + nextStability * 24 * 60 * 60 * 1000);

  return {
    contentId,
    state,
    stability: Number(nextStability.toFixed(2)),
    difficulty: Number(nextDifficulty.toFixed(2)),
    repetitions: nextReps,
    lapses: nextLapses,
    isBookmarked: current?.isBookmarked ?? false,
    dueAt: dueDate.toISOString(),
    lastReviewedAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}
