import { db } from '../db/dexie';
import { supabase } from '../supabase/client';

const BATCH_LIMIT = 50;
const DEBOUNCE_MS = 15_000;

let flushTimer: ReturnType<typeof setTimeout> | null = null;
let isFlushing = false;

/**
 * زمان‌بندی هوشمند همگام‌سازی دسته‌ای (Batch + Debounce)
 * به‌جای ارسال درخواست در هر کلیک، تغییرات در IndexedDB جمع و یک‌جا ارسال می‌شوند.
 */
export function scheduleSyncFlush(userId: string | undefined) {
  if (!userId || !supabase || !navigator.onLine) return;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    void flushSyncOutbox(userId);
  }, DEBOUNCE_MS);
}

export async function flushSyncOutbox(userId: string | undefined): Promise<void> {
  if (!userId || !supabase || !navigator.onLine || isFlushing) return;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }

  isFlushing = true;
  try {
    const pending = await db.syncOutbox.limit(BATCH_LIMIT).toArray();
    if (pending.length === 0) return;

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
      if (!error) {
        succeededKeys.push(...pending.filter((i) => i.table === 'user_vocabulary').map((i) => i.dedupeKey));
      }
    }

    if (reviewRows.length > 0) {
      const { error } = await supabase
        .from('review_history')
        .upsert(reviewRows, { onConflict: 'event_id', ignoreDuplicates: true });
      if (!error) {
        succeededKeys.push(...pending.filter((i) => i.table === 'review_history').map((i) => i.dedupeKey));
      }
    }

    if (dailyRows.length > 0) {
      const { error } = await supabase
        .from('daily_progress')
        .upsert(dailyRows, { onConflict: 'user_id,study_date' });
      if (!error) {
        succeededKeys.push(...pending.filter((i) => i.table === 'daily_progress').map((i) => i.dedupeKey));
      }
    }

    if (succeededKeys.length > 0) {
      await db.syncOutbox.bulkDelete(succeededKeys);
    }
  } finally {
    isFlushing = false;
  }
}
