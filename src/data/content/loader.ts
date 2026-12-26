import { z } from 'zod';
import {
  ContentManifestSchema,
  SyncedDocSectionSchema,
  UnitContentSchema,
  VocabularyItemSchema,
  type ContentManifest,
  type GrammarLesson,
  type SyncedDocSection,
  type UnitContent,
  type VocabularyItem,
} from '../../types/content';

export interface CurriculumPool {
  manifest: ContentManifest;
  units: UnitContent[];
  allVocabulary: VocabularyItem[];
  allGrammar: GrammarLesson[];
  classNotes: SyncedDocSection[];
}

export async function fetchContentManifest(): Promise<ContentManifest> {
  const res = await fetch('./content/manifest.json', { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error('خطا در دریافت فهرست محتوای آموزشی');
  }
  const raw = await res.json();
  return ContentManifestSchema.parse(raw);
}

export async function fetchUnitContent(unitFile = 'units/unit-10.json'): Promise<UnitContent> {
  const res = await fetch(`./content/${unitFile}`, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error('خطا در دریافت محتوای درس');
  }
  const raw = await res.json();
  return UnitContentSchema.parse(raw);
}

async function fetchOptionalJson(relativePath: string): Promise<unknown | null> {
  try {
    const res = await fetch(`./content/${relativePath}`, { cache: 'no-cache' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** تبدیل بخش‌های همگام‌سازی‌شده جزوه گرامر به ساختار کارت گرامر */
function docSectionToGrammarLesson(section: SyncedDocSection): GrammarLesson {
  const rawLines = section.body
    .split('\n')
    .map((line) => line.replace(/^[-*•#>\s]+/, '').replace(/\*\*/g, '').trim())
    .filter(Boolean);

  const summaryLines: string[] = [];
  const rules: GrammarLesson['rules'] = [];

  for (const line of rawLines) {
    const hasPersian = /[\u0600-\u06FF]/.test(line);
    const hasLatin = /[A-Za-z]{3,}/.test(line);

    if (hasLatin && rules.length < 6) {
      const parts = line.split(/\s*(?:→|=>|->|:)\s*/);
      if (parts.length >= 2) {
        rules.push({
          pattern: parts[0].slice(0, 90),
          direct: parts.slice(1).join(' — ').slice(0, 180),
          reported: '',
        });
      } else {
        rules.push({
          pattern: hasPersian ? 'نکته و مثال' : 'Example',
          direct: line.slice(0, 200),
          reported: '',
        });
      }
    } else if (summaryLines.length < 3) {
      summaryLines.push(line);
    }
  }

  return {
    id: section.id,
    title: section.title,
    titleFa: /[\u0600-\u06FF]/.test(section.title) ? section.title : `مبحث گرامری: ${section.title}`,
    level: 'B1–B2',
    summaryFa: summaryLines.join(' ') || 'مرور ساختار، کاربرد و مثال‌های کلیدی این مبحث گرامری.',
    rules,
    commonMistakeFa: '',
    source: 'google_docs',
  };
}

/** بارگذاری یکپارچه کل مخزن محتوای درسی (واحدها + فایل‌های سینک‌شده از Google Docs/Sheets) */
export async function fetchCurriculumPool(): Promise<CurriculumPool> {
  const manifest = await fetchContentManifest();

  const unitFiles = manifest.units.length > 0 ? manifest.units.map((u) => u.file) : ['units/unit-10.json'];
  const unitsSettled = await Promise.allSettled(unitFiles.map((file) => fetchUnitContent(file)));
  const units = unitsSettled
    .filter((r): r is PromiseFulfilledResult<UnitContent> => r.status === 'fulfilled')
    .map((r) => r.value);

  const vocabPath = manifest.syncedSources?.vocabularySheet?.file ?? 'vocabulary/class-vocab.json';
  const grammarPath = manifest.syncedSources?.grammarHandbook?.file ?? 'grammar/grammar-handbook.json';
  const classPath = manifest.syncedSources?.englishClass?.file ?? 'units/english-class.json';

  const [rawSyncedVocab, rawSyncedGrammar, rawClassNotes] = await Promise.all([
    fetchOptionalJson(vocabPath),
    fetchOptionalJson(grammarPath),
    fetchOptionalJson(classPath),
  ]);

  const syncedVocabParsed = z.array(VocabularyItemSchema).safeParse(rawSyncedVocab);
  const syncedGrammarParsed = z.array(SyncedDocSectionSchema).safeParse(rawSyncedGrammar);
  const classNotesParsed = z.array(SyncedDocSectionSchema).safeParse(rawClassNotes);

  // ادغام و یکتاسازی لغات (اولویت با لغات غنی‌شده درس و سپس شیت کلاس)
  const vocabByKey = new Map<string, VocabularyItem>();
  for (const unit of units) {
    for (const item of unit.vocabulary) {
      vocabByKey.set(item.word.toLowerCase().trim(), item);
    }
  }
  if (syncedVocabParsed.success) {
    for (const item of syncedVocabParsed.data) {
      const key = item.word.toLowerCase().trim();
      if (!vocabByKey.has(key)) {
        vocabByKey.set(key, item);
      }
    }
  }

  // ادغام مباحث گرامری (واحدها + جزوه گرامر سینک‌شده)
  const grammarById = new Map<string, GrammarLesson>();
  for (const unit of units) {
    for (const lesson of unit.grammar) {
      grammarById.set(lesson.id, lesson);
    }
  }
  if (syncedGrammarParsed.success) {
    for (const section of syncedGrammarParsed.data) {
      if (!grammarById.has(section.id)) {
        grammarById.set(section.id, docSectionToGrammarLesson(section));
      }
    }
  }

  return {
    manifest,
    units,
    allVocabulary: Array.from(vocabByKey.values()),
    allGrammar: Array.from(grammarById.values()),
    classNotes: classNotesParsed.success ? classNotesParsed.data : [],
  };
}
