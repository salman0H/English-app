import { useQuery } from '@tanstack/react-query';
import { Bookmark, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { fetchUnitContent } from '../../data/content/loader';
import { db } from '../../data/db/dexie';
import type { VocabularyItem } from '../../types/content';
import { useLiveQuery } from 'dexie-react-hooks';

function speakWord(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
}

export function VocabularyPage() {
  const [selected, setSelected] = useState<VocabularyItem | null>(null);
  const { data: unit, isLoading } = useQuery({
    queryKey: ['unit-10'],
    queryFn: () => fetchUnitContent('units/unit-10.json'),
  });

  const savedStates = useLiveQuery(() => db.userVocabulary.toArray(), []);
  const bookmarkMap = new Map((savedStates ?? []).map((s) => [s.contentId, s.isBookmarked]));

  async function toggleBookmark(item: VocabularyItem) {
    const existing = await db.userVocabulary.get(item.id);
    if (existing) {
      await db.userVocabulary.update(item.id, {
        isBookmarked: !existing.isBookmarked,
        updatedAt: new Date().toISOString(),
      });
    } else {
      await db.userVocabulary.put({
        contentId: item.id,
        state: 'new',
        stability: 0,
        difficulty: 5,
        repetitions: 0,
        lapses: 0,
        isBookmarked: true,
        dueAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between px-1">
        <div>
          <p className="ltr-text text-xs font-semibold text-forest-700 dark:text-forest-300">
            {unit?.title ?? 'Unit 10 · Getting Better'}
          </p>
          <h2 className="text-xl font-extrabold text-forest-950 dark:text-parchment-50">بانک واژگان درس</h2>
        </div>
        <span className="rounded-full bg-forest-500/15 px-3 py-1 text-xs font-bold text-forest-800 dark:text-forest-300">
          {unit?.vocabulary.length ?? 0} لغت
        </span>
      </div>

      {isLoading && <div className="app-card rounded-3xl p-6 text-center text-sm">در حال بارگذاری لغات...</div>}

      <div className="space-y-3">
        {unit?.vocabulary.map((item) => {
          const isBookmarked = bookmarkMap.get(item.id) ?? false;
          return (
            <article
              key={item.id}
              onClick={() => setSelected(item)}
              className="app-card cursor-pointer rounded-3xl p-4 transition hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="ltr-text text-lg font-extrabold text-forest-950 dark:text-parchment-50">
                      {item.word}
                    </h3>
                    <span className="ltr-text text-xs text-forest-700/80 dark:text-parchment-200/70">
                      {item.phonetic}
                    </span>
                    <span className="rounded-full bg-forest-600/10 px-2 py-0.5 text-[10px] font-bold text-forest-800 dark:bg-forest-400/15 dark:text-forest-300">
                      {item.partOfSpeech} · {item.level}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-forest-900 dark:text-parchment-100">
                    {item.meaningFa}
                  </p>
                  <p className="ltr-text mt-1 text-xs text-forest-800/75 dark:text-parchment-200/70">
                    {item.definitionEn}
                  </p>
                </div>

                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => speakWord(item.word)}
                    className="flex h-9 w-9 items-center justify-center rounded-2xl bg-forest-500/10 text-forest-800 transition hover:bg-forest-500/20 dark:text-forest-200"
                    title="پخش تلفظ"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(item)}
                    className={`flex h-9 w-9 items-center justify-center rounded-2xl transition ${
                      isBookmarked
                        ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                        : 'bg-forest-500/10 text-forest-800/60 hover:text-forest-900 dark:text-parchment-200/60'
                    }`}
                    title="ذخیره لغت"
                  >
                    <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* شیت جزئیات کامل لغت (الهام از شیت خواندن iOS) */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-4xl bg-parchment-50 p-6 shadow-2xl dark:bg-[#16221c] sm:rounded-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-forest-900/15 dark:bg-white/15 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="ltr-text text-2xl font-extrabold text-forest-950 dark:text-parchment-50">
                    {selected.word}
                  </h3>
                  <button
                    type="button"
                    onClick={() => speakWord(selected.word)}
                    className="rounded-full bg-forest-500/15 p-2 text-forest-800 dark:text-forest-300"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="ltr-text text-xs text-forest-700 dark:text-forest-300">
                  {selected.partOfSpeech} · {selected.phonetic} · {selected.level}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-full bg-forest-900/10 p-2 text-forest-900 dark:bg-white/10 dark:text-parchment-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="rounded-2xl bg-forest-50 p-3.5 dark:bg-white/5">
                <p className="font-bold text-forest-950 dark:text-parchment-50">{selected.meaningFa}</p>
                <p className="ltr-text mt-1 text-xs text-forest-800/80 dark:text-parchment-200/80">
                  {selected.definitionEn}
                </p>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold text-forest-700 dark:text-forest-300">Collocations</h4>
                <div dir="ltr" className="flex flex-wrap gap-2">
                  {selected.collocations.map((col) => (
                    <span
                      key={col}
                      className="ltr-text rounded-xl border border-forest-600/20 bg-white px-3 py-1 text-xs font-medium text-forest-900 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold text-forest-700 dark:text-forest-300">مثال‌های کاربردی</h4>
                <div className="space-y-2">
                  {selected.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-forest-600/15 bg-white/80 p-3 dark:border-white/10 dark:bg-white/5"
                    >
                      <p dir="ltr" className="ltr-text text-sm font-medium text-forest-950 dark:text-parchment-50">{ex.en}</p>
                      <p className="mt-1 text-xs text-forest-800/80 dark:text-parchment-200/75">{ex.fa}</p>
                    </div>
                  ))}
                </div>
              </div>

              {selected.wordFamily.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-bold text-forest-700 dark:text-forest-300">Word Family</h4>
                  <div dir="ltr" className="flex flex-wrap gap-2">
                    {selected.wordFamily.map((wf) => (
                      <span
                        key={wf.word}
                        className="ltr-text rounded-xl bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-950 dark:text-amber-200"
                      >
                        {wf.word} ({wf.pos})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
