import { Bookmark, ChevronLeft, Loader2, Lock, RefreshCw, Search, Shuffle, Volume2, Wand2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCurriculumPack } from '../../data/content/roadmap';
import { addDailyScore, db } from '../../data/db/dexie';
import { runLessonAI } from '../../data/groq/client';
import { BiDiLines } from '../../design-system/BiDiLines';
import { useAppStore } from '../../store/useAppStore';
import { notifyApp } from '../../store/useNotificationStore';
import type { VocabularyItem } from '../../types/content';

function speakWord(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
}

interface ExpandState {
  loading: boolean;
  output: string;
  error: string;
  variation: number;
}

export function VocabularyPage() {
  const user = useAppStore((s) => s.user);
  const bumpDailyShuffle = useAppStore((s) => s.bumpDailyShuffle);
  const { pool, pack, isLoading, vocabStates } = useCurriculumPack();

  const [selected, setSelected] = useState<VocabularyItem | null>(null);
  const [viewMode, setViewMode] = useState<'today' | 'all'>('today');
  const [query, setQuery] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [visibleCount, setVisibleCount] = useState(24);
  const [expandStates, setExpandStates] = useState<Record<string, ExpandState>>({});

  const bookmarkMap = useMemo(
    () => new Map(vocabStates.map((s) => [s.contentId, s.isBookmarked])),
    [vocabStates],
  );

  const sourceList = useMemo(() => {
    if (query.trim() || onlyBookmarked || viewMode === 'all') {
      return pool?.allVocabulary ?? [];
    }
    return pack?.dailyVocabulary ?? [];
  }, [query, onlyBookmarked, viewMode, pool?.allVocabulary, pack?.dailyVocabulary]);

  const filteredVocab = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return sourceList.filter((item) => {
      if (onlyBookmarked && !bookmarkMap.get(item.id)) return false;
      if (!normalized) return true;
      return (
        item.word.toLowerCase().includes(normalized) ||
        item.meaningFa.includes(normalized) ||
        item.partOfSpeech.toLowerCase().includes(normalized)
      );
    });
  }, [sourceList, query, onlyBookmarked, bookmarkMap]);

  const shownVocab = filteredVocab.slice(0, visibleCount);
  const todayWords = (pack?.dailyVocabulary ?? []).slice(0, 8).map((v) => v.word);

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

  async function handleExpandWord(item: VocabularyItem, nextVariation?: number) {
    const current = expandStates[item.id];
    const variation = nextVariation ?? (current?.variation ?? 1);

    setExpandStates((prev) => ({
      ...prev,
      [item.id]: {
        loading: true,
        output: prev[item.id]?.output ?? '',
        error: '',
        variation,
      },
    }));

    try {
      const res = await runLessonAI({
        taskType: 'vocab_expand',
        historyLabel: `لغات مرتبط با ${item.word}`,
        context: {
          unitTitle: pack?.packTitle ?? 'بسته مطالعه امروز',
          focusWord: item.word,
          focusMeaningFa: item.meaningFa,
          focusPos: item.partOfSpeech,
          targetWords: todayWords,
          variation,
        },
      });

      setExpandStates((prev) => ({
        ...prev,
        [item.id]: {
          loading: false,
          output: res.output,
          error: '',
          variation,
        },
      }));

      if (!res.fromCache) {
        await addDailyScore(8);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در دریافت لغات مرتبط';
      notifyApp({ type: 'error', title: 'خطا در گسترش لغت', message: msg });
      setExpandStates((prev) => ({
        ...prev,
        [item.id]: {
          loading: false,
          output: prev[item.id]?.output ?? '',
          error: msg,
          variation,
        },
      }));
    }
  }

  const selectedExpand = selected ? expandStates[selected.id] : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <p className="text-xs font-semibold text-forest-700 dark:text-forest-300">
            {viewMode === 'today' && !query.trim() && !onlyBookmarked
              ? 'بسته رندوم امروز از منابع شما'
              : 'کل بانک واژگان همگام‌سازی‌شده'}
          </p>
          <h2 className="text-xl font-extrabold text-forest-950 dark:text-parchment-50">بانک واژگان درس</h2>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex rounded-2xl border border-forest-600/15 bg-white/80 p-1 dark:border-white/10 dark:bg-white/5">
            <button
              type="button"
              onClick={() => {
                setViewMode('today');
                setVisibleCount(24);
              }}
              className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                viewMode === 'today'
                  ? 'bg-forest-600 text-parchment-50 dark:bg-forest-500'
                  : 'text-forest-800/75 dark:text-parchment-200/75'
              }`}
            >
              امروز ({pack?.dailyVocabulary.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('all');
                setVisibleCount(24);
              }}
              className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                viewMode === 'all'
                  ? 'bg-forest-600 text-parchment-50 dark:bg-forest-500'
                  : 'text-forest-800/75 dark:text-parchment-200/75'
              }`}
            >
              همه ({pool?.allVocabulary.length ?? 0})
            </button>
          </div>

          {viewMode === 'today' && (
            <button
              type="button"
              onClick={bumpDailyShuffle}
              title="تولید بسته رندوم جدید"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-forest-600/15 bg-white/80 text-forest-800 transition hover:bg-forest-500/10 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* جستجو و فیلتر نشان‌شده‌ها */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-700/50 dark:text-parchment-200/45" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(24);
            }}
            placeholder="جستجو در همه لغات یا معنی فارسی..."
            className="w-full rounded-2xl border border-forest-600/15 bg-white/80 py-2.5 pr-10 pl-3.5 text-sm text-forest-950 outline-none transition placeholder:text-forest-700/45 focus:border-forest-500 dark:border-white/10 dark:bg-white/5 dark:text-parchment-50 dark:placeholder:text-parchment-200/40"
          />
        </div>
        <button
          type="button"
          onClick={() => setOnlyBookmarked((v) => !v)}
          className={`flex shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition ${
            onlyBookmarked
              ? 'border-amber-500/30 bg-amber-500/15 text-amber-900 dark:text-amber-300'
              : 'border-forest-600/15 bg-white/80 text-forest-800 hover:bg-forest-500/10 dark:border-white/10 dark:bg-white/5 dark:text-parchment-200'
          }`}
        >
          <Bookmark className={`h-3.5 w-3.5 ${onlyBookmarked ? 'fill-current' : ''}`} />
          <span>نشان‌شده</span>
        </button>
      </div>

      {isLoading && <div className="app-card rounded-3xl p-6 text-center text-sm">در حال بارگذاری لغات...</div>}

      {!isLoading && filteredVocab.length === 0 && (
        <div className="app-card rounded-3xl p-6 text-center text-sm text-forest-800/75 dark:text-parchment-200/70">
          {onlyBookmarked ? 'هنوز لغتی نشان‌گذاری نشده است.' : 'لغتی با این عبارت پیدا نشد.'}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {shownVocab.map((item) => {
          const isBookmarked = bookmarkMap.get(item.id) ?? false;
          return (
            <article
              key={item.id}
              onClick={() => setSelected(item)}
              className="app-card group cursor-pointer rounded-3xl p-4 transition hover:-translate-y-0.5 hover:border-forest-500/30"
            >
              {/* بخش بالایی: اطلاعات انگلیسی یکدست چپ‌چین + دکمه‌های عملیات */}
              <div dir="ltr" className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 text-left">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-extrabold tracking-tight text-forest-950 dark:text-parchment-50">
                      {item.word}
                    </h3>
                    <span className="rounded-md bg-forest-600/12 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-forest-800 dark:bg-forest-400/15 dark:text-forest-300">
                      {item.level}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-forest-700/75 dark:text-parchment-200/65">
                    {item.phonetic && <span className="font-mono text-[11px]">{item.phonetic}</span>}
                    {item.phonetic && item.partOfSpeech && <span aria-hidden="true">·</span>}
                    {item.partOfSpeech && <span className="italic">{item.partOfSpeech}</span>}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => speakWord(item.word)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest-500/10 text-forest-800 transition hover:bg-forest-500/20 dark:text-forest-200"
                    title="پخش تلفظ"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(item)}
                    className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
                      isBookmarked
                        ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                        : 'bg-forest-500/10 text-forest-800/55 hover:text-forest-900 dark:text-parchment-200/55'
                    }`}
                    title="ذخیره لغت"
                  >
                    <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              {/* خط جداکننده ظریف بین بخش انگلیسی و فارسی */}
              <div className="my-3 border-t border-forest-600/10 dark:border-white/8" />

              {/* بخش پایینی: معنی فارسی راست‌چین + دعوت به مشاهده جزئیات */}
              <div dir="rtl" className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold leading-snug text-forest-900 dark:text-parchment-100">
                  {item.meaningFa || 'مشاهده تعریف و لغات مرتبط'}
                </p>
                <span className="flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-forest-700/75 transition group-hover:text-forest-900 dark:text-forest-300/80 dark:group-hover:text-forest-200">
                  <span>جزئیات</span>
                  <ChevronLeft className="h-3.5 w-3.5" />
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {filteredVocab.length > visibleCount && (
        <button
          type="button"
          onClick={() => setVisibleCount((c) => c + 24)}
          className="w-full rounded-2xl border border-forest-600/20 bg-white/80 py-3 text-xs font-bold text-forest-900 transition hover:bg-forest-500/10 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
        >
          نمایش لغات بیشتر ({filteredVocab.length - visibleCount} لغت باقی‌مانده)
        </button>
      )}

      {/* شیت جزئیات کامل لغت + گسترش هوشمند با Groq */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-4xl bg-parchment-50 p-6 shadow-2xl dark:bg-[#16221c] sm:rounded-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-forest-900/15 dark:bg-white/15 sm:hidden" />

            <div dir="ltr" className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-2xl font-extrabold tracking-tight text-forest-950 dark:text-parchment-50">
                    {selected.word}
                  </h3>
                  <span className="rounded-md bg-forest-600/12 px-2 py-0.5 text-[11px] font-bold text-forest-800 dark:bg-forest-400/15 dark:text-forest-300">
                    {selected.level}
                  </span>
                </div>
                <p className="mt-1 text-xs text-forest-700/80 dark:text-forest-300/85">
                  {selected.phonetic && <span className="font-mono">{selected.phonetic}</span>}
                  {selected.phonetic && selected.partOfSpeech ? ' · ' : ''}
                  {selected.partOfSpeech}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakWord(selected.word)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-500/15 text-forest-800 transition hover:bg-forest-500/25 dark:text-forest-300"
                  title="پخش تلفظ"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleBookmark(selected)}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    bookmarkMap.get(selected.id)
                      ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                      : 'bg-forest-500/10 text-forest-800/60 dark:text-parchment-200/60'
                  }`}
                  title="ذخیره لغت"
                >
                  <Bookmark className={`h-4 w-4 ${bookmarkMap.get(selected.id) ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-900/10 text-forest-900 dark:bg-white/10 dark:text-parchment-100"
                  title="بستن"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              {selected.meaningFa && (
                <div dir="rtl" className="rounded-2xl bg-forest-50 p-4 text-right dark:bg-white/5">
                  <p className="text-[11px] font-bold text-forest-700/75 dark:text-forest-300/80">معنی فارسی</p>
                  <p className="mt-1 text-base font-extrabold text-forest-950 dark:text-parchment-50">
                    {selected.meaningFa}
                  </p>
                </div>
              )}

              {selected.definitionEn && (
                <div
                  dir="ltr"
                  className="rounded-2xl border border-forest-600/12 bg-white/75 p-4 text-left dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-forest-700/70 dark:text-forest-300/75">
                    English Definition
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-forest-900 dark:text-parchment-100">
                    {selected.definitionEn}
                  </p>
                </div>
              )}

              {selected.synonyms.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-bold text-forest-700 dark:text-forest-300">مترادف‌ها (Synonyms)</h4>
                  <div dir="ltr" className="flex flex-wrap gap-2">
                    {selected.synonyms.map((syn) => (
                      <span
                        key={syn}
                        className="rounded-xl border border-forest-600/15 bg-forest-50/70 px-3 py-1 text-xs font-medium text-forest-900 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
                      >
                        {syn}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selected.collocations.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-bold text-forest-700 dark:text-forest-300">ترکیب‌های رایج (Collocations)</h4>
                  <div dir="ltr" className="flex flex-wrap gap-2">
                    {selected.collocations.map((col) => (
                      <span
                        key={col}
                        className="rounded-xl border border-forest-600/20 bg-white px-3 py-1.5 text-xs font-medium text-forest-900 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
                      >
                        {col}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selected.examples.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-bold text-forest-700 dark:text-forest-300">مثال‌های کاربردی</h4>
                  <div className="space-y-2.5">
                    {selected.examples.map((ex, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-forest-600/15 bg-white/80 p-3.5 dark:border-white/10 dark:bg-white/5"
                      >
                        <p dir="ltr" className="text-left text-sm font-medium leading-relaxed text-forest-950 dark:text-parchment-50">
                          {ex.en}
                        </p>
                        <div className="my-2 border-t border-forest-600/10 dark:border-white/8" />
                        <p dir="rtl" className="text-right text-xs leading-relaxed text-forest-800/85 dark:text-parchment-200/80">
                          {ex.fa}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selected.wordFamily.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-bold text-forest-700 dark:text-forest-300">خانواده کلمه (Word Family)</h4>
                  <div dir="ltr" className="flex flex-wrap gap-2">
                    {selected.wordFamily.map((wf) => (
                      <span
                        key={wf.word}
                        className="rounded-xl bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-950 dark:text-amber-200"
                      >
                        {wf.word} <span className="opacity-70">({wf.pos})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* بخش داینامیک Groq داخل شیت لغت: نمایش لغات مرتبط و مثال‌های تازه */}
              <div className="border-t border-forest-600/12 pt-4 dark:border-white/10">
                {!user ? (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-2xl bg-forest-500/10 px-3.5 py-2 text-xs font-bold text-forest-800 dark:text-forest-200"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>برای دریافت لغات مرتبط و مثال‌های جدید وارد حساب شو</span>
                  </Link>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={selectedExpand?.loading}
                        onClick={() => void handleExpandWord(selected, 1)}
                        className="inline-flex items-center gap-2 rounded-2xl bg-forest-600 px-4 py-2.5 text-xs font-bold text-parchment-50 transition hover:bg-forest-700 disabled:opacity-60 dark:bg-forest-500"
                      >
                        {selectedExpand?.loading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {selectedExpand?.loading
                            ? 'در حال استخراج لغات مرتبط...'
                            : 'لغات مرتبط و کاربرد بیشتر در جمله'}
                        </span>
                      </button>

                      {selectedExpand?.output && !selectedExpand.loading && (
                        <button
                          type="button"
                          onClick={() => void handleExpandWord(selected, (selectedExpand.variation || 1) + 1)}
                          className="inline-flex items-center gap-1.5 rounded-2xl border border-forest-600/20 bg-white/80 px-3 py-2 text-xs font-bold text-forest-800 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>پیشنهادهای جدیدتر</span>
                        </button>
                      )}
                    </div>

                    {selectedExpand?.error && (
                      <p className="rounded-2xl bg-rose-600/12 px-3 py-2 text-xs font-semibold text-rose-900 dark:text-rose-200">
                        {selectedExpand.error}
                      </p>
                    )}

                    {selectedExpand?.output && (
                      <div className="rounded-2xl border border-forest-600/15 bg-forest-50/75 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                        <p className="mb-2 text-[11px] font-bold text-forest-700 dark:text-forest-300">
                          لغات مرتبط و مثال‌های تازه (بر اساس درس امروز)
                        </p>
                        <BiDiLines text={selectedExpand.output} compact />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
