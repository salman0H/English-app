import { z } from 'zod';

export const WordFamilyItemSchema = z.object({
  word: z.string(),
  pos: z.string(),
});

export const ExampleItemSchema = z.object({
  en: z.string(),
  fa: z.string(),
});

export const VocabularyItemSchema = z.object({
  id: z.string(),
  order: z.number().optional(),
  word: z.string(),
  phonetic: z.string().default(''),
  partOfSpeech: z.string().default('phrase'),
  level: z.string().default('B1'),
  meaningFa: z.string().default(''),
  definitionEn: z.string().default(''),
  collocations: z.array(z.string()).default([]),
  synonyms: z.array(z.string()).default([]),
  antonyms: z.array(z.string()).default([]),
  wordFamily: z.array(WordFamilyItemSchema).default([]),
  examples: z.array(ExampleItemSchema).default([]),
  tags: z.array(z.string()).default([]),
  source: z.string().optional(),
});

export const GrammarRuleSchema = z.object({
  pattern: z.string(),
  direct: z.string(),
  reported: z.string(),
});

export const GrammarLessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  titleFa: z.string(),
  level: z.string().default('B1'),
  summaryFa: z.string().default(''),
  rules: z.array(GrammarRuleSchema).default([]),
  commonMistakeFa: z.string().default(''),
  source: z.string().optional(),
});

export const SyncedDocSectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
});

export const UnitContentSchema = z.object({
  id: z.string(),
  title: z.string(),
  topic: z.string(),
  level: z.string(),
  vocabulary: z.array(VocabularyItemSchema),
  grammar: z.array(GrammarLessonSchema),
  speakingPrompts: z.array(z.string()),
  writingPrompt: z.object({
    title: z.string(),
    instructionFa: z.string(),
  }),
});

const SyncedSourceMetaSchema = z.object({
  file: z.string(),
  count: z.number(),
});

export const ContentManifestSchema = z.object({
  version: z.string().default('1.0.0'),
  updatedAt: z.string(),
  units: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        subtitleFa: z.string(),
        level: z.string(),
        file: z.string(),
        wordCount: z.number(),
        grammarCount: z.number(),
      }),
    )
    .default([]),
  syncedSources: z
    .object({
      vocabularySheet: SyncedSourceMetaSchema.optional(),
      grammarHandbook: SyncedSourceMetaSchema.optional(),
      englishClass: SyncedSourceMetaSchema.optional(),
    })
    .optional(),
});

export type VocabularyItem = z.infer<typeof VocabularyItemSchema>;
export type GrammarLesson = z.infer<typeof GrammarLessonSchema>;
export type SyncedDocSection = z.infer<typeof SyncedDocSectionSchema>;
export type UnitContent = z.infer<typeof UnitContentSchema>;
export type ContentManifest = z.infer<typeof ContentManifestSchema>;
