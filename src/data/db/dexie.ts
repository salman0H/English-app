import Dexie, { type EntityTable } from 'dexie';

export type FsrsState = 'new' | 'learning' | 'review' | 'relearning';

export interface LocalUserVocabulary {
  contentId: string;
  state: FsrsState;
  stability: number;
  difficulty: number;
  repetitions: number;
  lapses: number;
  isBookmarked: boolean;
  dueAt: string;
  lastReviewedAt?: string;
  updatedAt: string;
}

export interface LocalReviewHistory {
  id?: number;
  eventId: string;
  contentId: string;
  rating: 1 | 2 | 3 | 4;
  reviewedAt: string;
  synced: boolean;
}

export interface LocalUserError {
  id?: number;
  errorCategory: 'preposition' | 'tense' | 'collocation' | 'structure' | 'vocabulary';
  sourceSkill: 'writing' | 'speaking' | 'practice' | 'groq_analysis';
  originalText: string;
  correctedText: string;
  explanationFa: string;
  mastered: boolean;
  createdAt: string;
}

export interface LocalDailyProgress {
  studyDate: string;
  wordsLearned: number;
  reviewsCompleted: number;
  minutesSpent: number;
  scoreEarned: number;
}

export interface LocalGroqAnalysis {
  id?: number;
  inputHash?: string;
  presetId: string;
  presetTitle: string;
  inputText: string;
  outputMarkdown: string;
  model: string;
  createdAt: string;
}

export interface SyncOutboxItem {
  dedupeKey: string;
  table: 'user_vocabulary' | 'review_history' | 'daily_progress';
  payload: Record<string, unknown>;
  createdAt: string;
}

export type AppErrorSource = 'groq' | 'sync' | 'auth' | 'content' | 'runtime';

export interface LocalErrorLog {
  id?: number;
  source: AppErrorSource;
  message: string;
  status?: number;
  details?: string;
  createdAt: string;
}

class LanguageAppDB extends Dexie {
  userVocabulary!: EntityTable<LocalUserVocabulary, 'contentId'>;
  reviewHistory!: EntityTable<LocalReviewHistory, 'id'>;
  userErrors!: EntityTable<LocalUserError, 'id'>;
  dailyProgress!: EntityTable<LocalDailyProgress, 'studyDate'>;
  groqAnalyses!: EntityTable<LocalGroqAnalysis, 'id'>;
  syncOutbox!: EntityTable<SyncOutboxItem, 'dedupeKey'>;
  errorLogs!: EntityTable<LocalErrorLog, 'id'>;

  constructor() {
    super('ZabanBarayeFararDB');
    this.version(1).stores({
      userVocabulary: 'contentId, state, dueAt, isBookmarked',
      reviewHistory: '++id, &eventId, contentId, reviewedAt, synced',
      userErrors: '++id, errorCategory, sourceSkill, mastered, createdAt',
      dailyProgress: 'studyDate',
      groqAnalyses: '++id, presetId, createdAt',
    });

    this.version(2).stores({
      userVocabulary: 'contentId, state, dueAt, isBookmarked',
      reviewHistory: '++id, &eventId, contentId, reviewedAt, synced',
      userErrors: '++id, errorCategory, sourceSkill, mastered, createdAt',
      dailyProgress: 'studyDate',
      groqAnalyses: '++id, inputHash, presetId, createdAt',
      syncOutbox: '&dedupeKey, table, createdAt',
    });

    this.version(3).stores({
      userVocabulary: 'contentId, state, dueAt, isBookmarked',
      reviewHistory: '++id, &eventId, contentId, reviewedAt, synced',
      userErrors: '++id, errorCategory, sourceSkill, mastered, createdAt',
      dailyProgress: 'studyDate',
      groqAnalyses: '++id, inputHash, presetId, createdAt',
      syncOutbox: '&dedupeKey, table, createdAt',
      errorLogs: '++id, source, createdAt',
    });
  }
}

export const db = new LanguageAppDB();

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function enqueueSync(
  table: SyncOutboxItem['table'],
  dedupeKey: string,
  payload: Record<string, unknown>,
) {
  await db.syncOutbox.put({
    dedupeKey: `${table}:${dedupeKey}`,
    table,
    payload,
    createdAt: new Date().toISOString(),
  });
}

export async function addDailyScore(points: number, options?: { reviews?: number; words?: number; minutes?: number }) {
  const today = getTodayKey();
  const existing = await db.dailyProgress.get(today);
  const nextRecord: LocalDailyProgress = existing
    ? {
        ...existing,
        scoreEarned: existing.scoreEarned + points,
        reviewsCompleted: existing.reviewsCompleted + (options?.reviews ?? 0),
        wordsLearned: existing.wordsLearned + (options?.words ?? 0),
        minutesSpent: existing.minutesSpent + (options?.minutes ?? 0),
      }
    : {
        studyDate: today,
        scoreEarned: points,
        reviewsCompleted: options?.reviews ?? 0,
        wordsLearned: options?.words ?? 0,
        minutesSpent: options?.minutes ?? 0,
      };

  await db.dailyProgress.put(nextRecord);
  await enqueueSync('daily_progress', today, {
    study_date: nextRecord.studyDate,
    words_learned: nextRecord.wordsLearned,
    reviews_completed: nextRecord.reviewsCompleted,
    minutes_spent: nextRecord.minutesSpent,
    score_earned: nextRecord.scoreEarned,
  });
}
