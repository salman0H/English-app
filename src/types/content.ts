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
  word: z.string(),
  phonetic: z.string(),
  partOfSpeech: z.string(),
  level: z.string(),
  meaningFa: z.string(),
  definitionEn: z.string(),
  collocations: z.array(z.string()),
  synonyms: z.array(z.string()),
  antonyms: z.array(z.string()),
  wordFamily: z.array(WordFamilyItemSchema),
  examples: z.array(ExampleItemSchema),
  tags: z.array(z.string()),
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
  level: z.string(),
  summaryFa: z.string(),
  rules: z.array(GrammarRuleSchema),
  commonMistakeFa: z.string(),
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

export const ContentManifestSchema = z.object({
  version: z.string(),
  updatedAt: z.string(),
  units: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      subtitleFa: z.string(),
      level: z.string(),
      file: z.string(),
      wordCount: z.number(),
      grammarCount: z.number(),
    }),
  ),
});

export type VocabularyItem = z.infer<typeof VocabularyItemSchema>;
export type GrammarLesson = z.infer<typeof GrammarLessonSchema>;
export type UnitContent = z.infer<typeof UnitContentSchema>;
export type ContentManifest = z.infer<typeof ContentManifestSchema>;
