import { db, type LocalDailyProgress, type LocalUserVocabulary } from '../db/dexie';
import { logAppError } from '../logging/errorLogger';
import { supabase } from '../supabase/client';
import { useAppStore } from '../../store/useAppStore';

const BATCH_LIMIT = 50;
const DEBOUNCE_MS = 3_000;

let flushTimer: ReturnType<typeof setTimeout> | null = null;
let isFlushing = false;
let isPulling = false;

function isRealSupabaseUser(userId: string | undefined): userId is string {
  return Boolean(userId && userId !== 'local-user' && supabase);
}

// Ensure profile row exists before upserting child tables with FK to profiles(id)
export async function ensureUserProfile(userId: string, displayName?: string): Promise<void> {
  if (!isRealSupabaseUser(userId) || !supabase) return;
  const { error } = await supabase.from('profiles').upsert(
    {
      id: userId,
      ...(displayName ? { display_name: displayName } : {}),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );
  if (error) {
    await logAppError('sync', `Profile upsert failed: ${error.message}`, {
      details: { code: error.code, hint: error.hint },
    });
  }
}

export function scheduleSyncFlush(userId: string | undefined) {
  if (!isRealSupabaseUser(userId) || !navigator.onLine) return;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    void flushSyncOutbox(userId);
  }, DEBOUNCE_MS);
}

export async function flushSyncOutbox(userId: string | undefined): Promise<void> {
  if (!isRealSupabaseUser(userId) || !supabase || !navigator.onLine || isFlushing) return;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }

  isFlushing = true;
  try {
    const pending = await db.syncOutbox.limit(BATCH_LIMIT).toArray();
    if (pending.length === 0) return;

    await ensureUserProfile(userId, useAppStore.getState().user?.displayName);

    const vocabRows = pending
      .filter((i) => i.table === 'user_vocabulary')
      .map((i) => ({ ...i.payload, user_id: userId }));

    const reviewRows = pending
      .filter((i) => i.table === 'review_history')
      .map((i) => ({ ...i.payload, user_id: userId }));

    const dailyRows = pending
      .filter((i) => i.table === 'daily_progress')
      .map((i) => ({ ...i.payload, user_id: userId }));

    const succeededKeys: string[] = [];

    if (vocabRows.length > 0) {
      const { error } = await supabase
        .from('user_vocabulary')
        .upsert(vocabRows, { onConflict: 'user_id,content_id' });
      if (error) {
        await logAppError('sync', `user_vocabulary upsert failed: ${error.message}`, {
          details: { code: error.code, count: vocabRows.length },
        });
      } else {
        succeededKeys.push(...pending.filter((i) => i.table === 'user_vocabulary').map((i) => i.dedupeKey));
      }
    }

    if (reviewRows.length > 0) {
      const { error } = await supabase
        .from('review_history')
        .upsert(reviewRows, { onConflict: 'event_id', ignoreDuplicates: true });
      if (error) {
        await logAppError('sync', `review_history upsert failed: ${error.message}`, {
          details: { code: error.code, count: reviewRows.length },
        });
      } else {
        succeededKeys.push(...pending.filter((i) => i.table === 'review_history').map((i) => i.dedupeKey));
      }
    }

    if (dailyRows.length > 0) {
      const { error } = await supabase
        .from('daily_progress')
        .upsert(dailyRows, { onConflict: 'user_id,study_date' });
      if (error) {
        await logAppError('sync', `daily_progress upsert failed: ${error.message}`, {
          details: { code: error.code, count: dailyRows.length },
        });
      } else {
        succeededKeys.push(...pending.filter((i) => i.table === 'daily_progress').map((i) => i.dedupeKey));
      }
    }

    if (succeededKeys.length > 0) {
      await db.syncOutbox.bulkDelete(succeededKeys);
    }
  } catch (err) {
    await logAppError('sync', 'Unexpected flushSyncOutbox exception', { details: err });
  } finally {
    isFlushing = false;
  }
}

export async function pullFromSupabase(userId: string | undefined): Promise<void> {
  if (!isRealSupabaseUser(userId) || !supabase || !navigator.onLine || isPulling) return;

  isPulling = true;
  try {
    const [profileRes, dailyRes, vocabRes] = await Promise.all([
      supabase.from('profiles').select('display_name, daily_goal_minutes').eq('id', userId).maybeSingle(),
      supabase
        .from('daily_progress')
        .select('study_date, words_learned, reviews_completed, minutes_spent, score_earned')
        .eq('user_id', userId),
      supabase
        .from('user_vocabulary')
        .select('content_id, state, stability, difficulty, repetitions, lapses, is_bookmarked, due_at, last_reviewed_at, updated_at')
        .eq('user_id', userId),
    ]);

    if (profileRes.error) {
      await logAppError('sync', `Pull profiles failed: ${profileRes.error.message}`, { details: profileRes.error });
    }
    if (dailyRes.error) {
      await logAppError('sync', `Pull daily_progress failed: ${dailyRes.error.message}`, { details: dailyRes.error });
    }
    if (vocabRes.error) {
      await logAppError('sync', `Pull user_vocabulary failed: ${vocabRes.error.message}`, { details: vocabRes.error });
    }

    if (profileRes.data?.display_name) {
      useAppStore.getState().setCustomDisplayName(profileRes.data.display_name);
    }

    if (dailyRes.data && dailyRes.data.length > 0) {
      const mergedDaily: LocalDailyProgress[] = [];
      for (const remote of dailyRes.data) {
        const local = await db.dailyProgress.get(remote.study_date);
        mergedDaily.push({
          studyDate: remote.study_date,
          wordsLearned: Math.max(local?.wordsLearned ?? 0, remote.words_learned ?? 0),
          reviewsCompleted: Math.max(local?.reviewsCompleted ?? 0, remote.reviews_completed ?? 0),
          minutesSpent: Math.max(local?.minutesSpent ?? 0, remote.minutes_spent ?? 0),
          scoreEarned: Math.max(local?.scoreEarned ?? 0, remote.score_earned ?? 0),
        });
      }
      await db.dailyProgress.bulkPut(mergedDaily);
    }

    if (vocabRes.data && vocabRes.data.length > 0) {
      const mergedVocab: LocalUserVocabulary[] = [];
      for (const remote of vocabRes.data) {
        const local = await db.userVocabulary.get(remote.content_id);
        const remoteUpdated = new Date(remote.updated_at).getTime();
        const localUpdated = local ? new Date(local.updatedAt).getTime() : 0;
        if (!local || remoteUpdated >= localUpdated) {
          mergedVocab.push({
            contentId: remote.content_id,
            state: remote.state as LocalUserVocabulary['state'],
            stability: remote.stability ?? 0,
            difficulty: remote.difficulty ?? 5,
            repetitions: remote.repetitions ?? 0,
            lapses: remote.lapses ?? 0,
            isBookmarked: Boolean(remote.is_bookmarked),
            dueAt: remote.due_at,
            lastReviewedAt: remote.last_reviewed_at ?? undefined,
            updatedAt: remote.updated_at,
          });
        }
      }
      if (mergedVocab.length > 0) {
        await db.userVocabulary.bulkPut(mergedVocab);
      }
    }
  } catch (err) {
    await logAppError('sync', 'Unexpected pullFromSupabase exception', { details: err });
  } finally {
    isPulling = false;
  }
}

export async function syncAccountData(userId: string | undefined, displayName?: string): Promise<void> {
  if (!isRealSupabaseUser(userId) || !navigator.onLine) return;
  await ensureUserProfile(userId, displayName);
  await flushSyncOutbox(userId);
  await pullFromSupabase(userId);
}

export async function clearLocalUserData(): Promise<void> {
  await Promise.all([
    db.dailyProgress.clear(),
    db.userVocabulary.clear(),
    db.reviewHistory.clear(),
    db.syncOutbox.clear(),
  ]);
}
