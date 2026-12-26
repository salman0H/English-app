import { useQuery } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db, getTodayKey, type LocalUserVocabulary } from '../db/dexie';
import { useAppStore } from '../../store/useAppStore';
import type { GrammarLesson, VocabularyItem } from '../../types/content';
import { fetchCurriculumPool, type CurriculumPool } from './loader';

/** تولید عدد شبه‌تصادفی پایدار بر اساس کلید (کاربر + تاریخ روز + شمارنده چیدمان) */
function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createPrng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: T[], seedKey: string): T[] {
  const arr = [...items];
  const rand = createPrng(hashSeed(seedKey));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface RoadmapStage {
  id: string;
  titleFa: string;
  subtitle: string;
  done: number;
  total: number;
  percent: number;
  status: 'completed' | 'active' | 'upcoming';
}

export interface DailyStudyPack {
  dateKey: string;
  packTitle: string;
  dailyVocabulary: VocabularyItem[];
  dailyGrammar: GrammarLesson[];
  primaryGrammar: GrammarLesson | null;
  reviewQueue: VocabularyItem[];
  writingTask: {
    title: string;
    instructionFa: string;
    targetWords: string[];
    grammarFocus: string;
  };
  roadmapStages: RoadmapStage[];
  stats: {
    totalVocabPool: number;
    totalGrammarPool: number;
    learnedCount: number;
    dueCount: number;
    overallPercent: number;
  };
}

export function buildDailyStudyPack(
  pool: CurriculumPool,
  vocabStates: LocalUserVocabulary[],
  options: {
    userId?: string;
    dailyWordGoal: number;
    shuffleSalt: number;
    dateKey?: string;
  },
): DailyStudyPack {
  const dateKey = options.dateKey ?? getTodayKey();
  const baseSeed = `${options.userId ?? 'guest'}:${dateKey}:salt-${options.shuffleSalt}`;
  const stateMap = new Map(vocabStates.map((s) => [s.contentId, s]));
  const now = new Date();

  // دسته‌بندی لغات به: موعد مرور رسیده / دیده‌نشده / مرور شده
  const dueItems: VocabularyItem[] = [];
  const unseenItems: VocabularyItem[] = [];
  const reviewedItems: VocabularyItem[] = [];

  for (const item of pool.allVocabulary) {
    const st = stateMap.get(item.id);
    if (!st || st.repetitions === 0) {
      unseenItems.push(item);
    } else if (new Date(st.dueAt) <= now) {
      dueItems.push(item);
    } else {
      reviewedItems.push(item);
    }
  }

  const shuffledDue = seededShuffle(dueItems, `${baseSeed}:due`);
  const shuffledUnseen = seededShuffle(unseenItems, `${baseSeed}:unseen`);
  const shuffledReviewed = seededShuffle(reviewedItems, `${baseSeed}:reviewed`);

  const targetCount = Math.min(Math.max(options.dailyWordGoal, 5), Math.max(pool.allVocabulary.length, 5));
  const dailyVocabulary = [...shuffledDue, ...shuffledUnseen, ...shuffledReviewed].slice(0, targetCount);

  // صف مرور هوشمند (اولویت با کارت‌های موعدرسیده + لغات رندوم امروز، حداکثر ۱۵ کارت در هر دور)
  const reviewQueue = [...shuffledDue, ...shuffledUnseen, ...shuffledReviewed].slice(0, Math.min(15, pool.allVocabulary.length));

  // انتخاب رندوم ۲ تا ۳ مبحث گرامری برای امروز
  const shuffledGrammar = seededShuffle(pool.allGrammar, `${baseSeed}:grammar`);
  const dailyGrammar = shuffledGrammar.slice(0, Math.min(3, shuffledGrammar.length));
  const primaryGrammar = dailyGrammar[0] ?? null;

  // ساخت موضوع رایتینگ داینامیک بر اساس لغات و گرامر رندوم امروز
  const targetWords = dailyVocabulary.slice(0, 6).map((v) => v.word);
  const grammarFocus = primaryGrammar ? primaryGrammar.title : 'B1–B2 Natural Sentence Structure';
  const baseUnitPrompt = pool.units[0]?.writingPrompt;

  const writingTask = {
    title: primaryGrammar ? `Write with ${primaryGrammar.title}` : baseUnitPrompt?.title ?? 'Daily Guided Writing',
    instructionFa: primaryGrammar
      ? `یک پاراگراف کوتاه (۶۰ تا ۱۲۰ کلمه) درباره تجربه‌ای واقعی یا نظر شخصی خودت بنویس و تلاش کن از ساختار «${primaryGrammar.title}» و دست‌کم ۳ تا ۴ لغت از لیست هدف امروز استفاده کنی.`
      : baseUnitPrompt?.instructionFa ??
        'یک پاراگراف کوتاه انگلیسی (۶۰ تا ۱۲۰ کلمه) با استفاده از لغات هدف امروز بنویس تا Groq بر اساس همین درس به تو فیدبک بدهد.',
    targetWords,
    grammarFocus,
  };

  // ساخت رودمپ داینامیک بر اساس کل دیتای موجود و پیشرفت واقعی کاربر
  const totalVocab = pool.allVocabulary.length;
  const learnedCount = vocabStates.filter((s) => s.repetitions > 0).length;
  const overallPercent = totalVocab > 0 ? Math.min(100, Math.round((learnedCount / totalVocab) * 100)) : 0;

  const chunkSize = Math.max(20, Math.ceil(totalVocab / 4));
  const stageDefinitions = [
    { id: 'stage-1', titleFa: 'فاز ۱ · تثبیت پایه B1', subtitle: 'واژگان پرکاربرد و ساختارهای روزمره' },
    { id: 'stage-2', titleFa: 'فاز ۲ · پل B1 به B2', subtitle: 'گسترش دایره لغات و گرامر کاربردی' },
    { id: 'stage-3', titleFa: 'فاز ۳ · روانی و نگارش B2', subtitle: 'ترکیب‌ها، مثال‌سازی و رایتینگ دقیق' },
    { id: 'stage-4', titleFa: 'فاز ۴ · تسلط و مرور ماندگار', subtitle: 'جمع‌بندی کامل و تثبیت بلندمدت FSRS' },
  ];

  const roadmapStages: RoadmapStage[] = stageDefinitions.map((stage, idx) => {
    const start = idx * chunkSize;
    const total = Math.max(0, Math.min(chunkSize, totalVocab - start));
    const done = Math.max(0, Math.min(total, learnedCount - start));
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;
    const prevCompleted = idx === 0 || learnedCount >= start;
    const status: RoadmapStage['status'] =
      total > 0 && done >= total ? 'completed' : prevCompleted ? 'active' : 'upcoming';
    return {
      ...stage,
      done,
      total,
      percent,
      status,
    };
  }).filter((s) => s.total > 0);

  return {
    dateKey,
    packTitle: primaryGrammar ? `${primaryGrammar.title}` : pool.units[0]?.title ?? 'بسته مطالعه امروز',
    dailyVocabulary,
    dailyGrammar,
    primaryGrammar,
    reviewQueue,
    writingTask,
    roadmapStages,
    stats: {
      totalVocabPool: totalVocab,
      totalGrammarPool: pool.allGrammar.length,
      learnedCount,
      dueCount: dueItems.length,
      overallPercent,
    },
  };
}

export function useCurriculumPack() {
  const userId = useAppStore((s) => s.user?.id);
  const dailyWordGoal = useAppStore((s) => s.dailyWordGoal);
  const dailyShuffleSalt = useAppStore((s) => s.dailyShuffleSalt);
  const vocabStates = useLiveQuery(() => db.userVocabulary.toArray(), []);

  const query = useQuery({
    queryKey: ['curriculum-pool'],
    queryFn: fetchCurriculumPool,
  });

  const pack = useMemo(() => {
    if (!query.data) return null;
    return buildDailyStudyPack(query.data, vocabStates ?? [], {
      userId,
      dailyWordGoal,
      shuffleSalt: dailyShuffleSalt,
    });
  }, [query.data, vocabStates, userId, dailyWordGoal, dailyShuffleSalt]);

  return {
    pool: query.data ?? null,
    pack,
    isLoading: query.isLoading,
    error: query.error,
    vocabStates: vocabStates ?? [],
  };
}
