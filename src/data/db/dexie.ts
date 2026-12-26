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
  studyDate: string; // YYYY-MM-DD
  wordsLearned: number;
  reviewsCompleted: number;
  minutesSpent: number;
  scoreEarned: number;
}

export interface LocalGroqAnalysis {
  id?: number;
  presetId: string;
  presetTitle: string;
  inputText: string;
  outputMarkdown: string;
  model: string;
  createdAt: string;
}

class LanguageAppDB extends Dexie {
  userVocabulary!: EntityTable<LocalUserVocabulary, 'contentId'>;
  reviewHistory!: EntityTable<LocalReviewHistory, 'id'>;
  userErrors!: EntityTable<LocalUserError, 'id'>;
  dailyProgress!: EntityTable<LocalDailyProgress, 'studyDate'>;
  groqAnalyses!: EntityTable<LocalGroqAnalysis, 'id'>;

  constructor() {
    super('ZabanBarayeFararDB');
    this.version(1).stores({
      userVocabulary: 'contentId, state, dueAt, isBookmarked',
      reviewHistory: '++id, &eventId, contentId, reviewedAt, synced',
      userErrors: '++id, errorCategory, sourceSkill, mastered, createdAt',
      dailyProgress: 'studyDate',
      groqAnalyses: '++id, presetId, createdAt',
    });
  }
}

export const db = new LanguageAppDB();

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function addDailyScore(points: number, options?: { reviews?: number; words?: number; minutes?: number }) {
  const today = getTodayKey();
  const existing = await db.dailyProgress.get(today);
  if (existing) {
    await db.dailyProgress.update(today, {
      scoreEarned: existing.scoreEarned + points,
      reviewsCompleted: existing.reviewsCompleted + (options?.reviews ?? 0),
      wordsLearned: existing.wordsLearned + (options?.words ?? 0),
      minutesSpent: existing.minutesSpent + (options?.minutes ?? 0),
    });
  } else {
    await db.dailyProgress.put({
      studyDate: today,
      scoreEarned: points,
      reviewsCompleted: options?.reviews ?? 0,
      wordsLearned: options?.words ?? 0,
      minutesSpent: options?.minutes ?? 0,
    });
  }
}
