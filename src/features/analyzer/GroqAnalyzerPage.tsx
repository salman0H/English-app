import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpenCheck,
  Check,
  Clock,
  Loader2,
  Lock,
  MessageCircle,
  PenTool,
  RefreshCw,
  Send,
  Shuffle,
  Wand2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCurriculumPack } from '../../data/content/roadmap';
import { addDailyScore, db } from '../../data/db/dexie';
import { fetchTodayAIQuota, runLessonAI, type AIQuotaInfo } from '../../data/groq/client';
import { BiDiLines } from '../../design-system/BiDiLines';
import { useAppStore } from '../../store/useAppStore';
import { notifyApp } from '../../store/useNotificationStore';

type StudioTab = 'writing-feedback' | 'writing-model' | 'speaking-drills';

export function GroqAnalyzerPage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('preset');

  const user = useAppStore((s) => s.user);
  const bumpDailyShuffle = useAppStore((s) => s.bumpDailyShuffle);
  const { pack, isLoading } = useCurriculumPack();

  const resolveTab = (raw: string | null): StudioTab => {
    if (raw === 'speaking-drills') return 'speaking-drills';
    if (raw === 'writing-model') return 'writing-model';
    return 'writing-feedback';
  };

  const [activeTab, setActiveTab] = useState<StudioTab>(() => resolveTab(initialTab));
  const [userWriting, setUserWriting] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [variation, setVariation] = useState(1);
  const [quota, setQuota] = useState<AIQuotaInfo | null>(null);

  const history = useLiveQuery(() => db.groqAnalyses.orderBy('id').reverse().limit(5).toArray(), []);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(resolveTab(initialTab));
    }
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    if (!user) return;
    void fetchTodayAIQuota(user.id, user.email).then((q) => {
      if (active && q) setQuota(q);
    });
    return () => {
      active = false;
    };
  }, [user]);

  function switchTab(tab: StudioTab) {
    setActiveTab(tab);
    setOutput('');
    setVariation(1);
  }

  if (!user) {
    return (
      <div className="app-card mx-auto max-w-md rounded-3xl p-7 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-600/12 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
          <Lock className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-lg font-extrabold text-forest-950 dark:text-parchment-50">
          تمرین هوشمند درس مخصوص کاربران واردشده است
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-forest-800/80 dark:text-parchment-200/75">
          برای نوشتن رایتینگ هدفمند بر اساس لغات و گرامر درس امروز و گرفتن فیدبک دقیق از Groq، وارد حساب کاربری خود شو.
        </p>
        <Link
          to="/login"
          className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-forest-600 py-3 text-sm font-bold text-parchment-50 transition hover:bg-forest-700 dark:bg-forest-500"
        >
          ورود یا ثبت‌نام
        </Link>
      </div>
    );
  }

  if (isLoading || !pack) {
    return <div className="app-card rounded-3xl p-6 text-center text-sm">در حال آماده‌سازی بسته تمرینی امروز...</div>;
  }

  const { writingTask } = pack;
  const normalizedWriting = userWriting.toLowerCase();
  const usedTargetWords = writingTask.targetWords.filter((word) =>
    normalizedWriting.includes(word.toLowerCase().split(' ')[0]),
  );

  async function handleRunTask(nextVariation = 1) {
    if (!pack) return;
    if (activeTab === 'writing-feedback' && userWriting.trim().length < 20) {
      notifyApp({
        type: 'warning',
        title: 'متن کوتاه است',
        message: 'دست‌کم چند جمله انگلیسی بنویس تا فیدبک دقیق تولید شود.',
      });
      return;
    }

    setLoading(true);
    setOutput('');
    setVariation(nextVariation);

    try {
      const taskType =
        activeTab === 'writing-feedback'
          ? 'lesson_writing_feedback'
          : activeTab === 'writing-model'
            ? 'lesson_writing_model'
            : 'lesson_speaking_coach';

      const historyLabel =
        activeTab === 'writing-feedback'
          ? `فیدبک رایتینگ درس: ${writingTask.grammarFocus}`
          : activeTab === 'writing-model'
            ? `نمونه رایتینگ درس: ${writingTask.grammarFocus}`
            : `تمرین مکالمه درس: ${writingTask.grammarFocus}`;

      const res = await runLessonAI({
        taskType,
        historyLabel,
        context: {
          unitTitle: pack.packTitle,
          grammarTitle: writingTask.grammarFocus,
          grammarSummary: pack.primaryGrammar?.summaryFa,
          targetWords: writingTask.targetWords,
          writingTask: writingTask.instructionFa,
          userWriting: activeTab === 'writing-feedback' ? userWriting.trim() : undefined,
          variation: nextVariation,
        },
      });

      setOutput(res.output);
      if (res.quota) {
        setQuota(res.quota);
      }
      if (!res.fromCache) {
        await addDailyScore(activeTab === 'writing-feedback' ? 20 : 12);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در اجرای تمرین هوشمند';
      notifyApp({ type: 'error', title: 'خطا در تمرین هوشمند', message: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <p className="text-xs font-semibold text-forest-700 dark:text-forest-300">
            متصل به بسته رندوم امروز (بدون پرامپت آزاد)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold text-forest-950 dark:text-parchment-50">
              تمرین هوشمند درس
            </h2>
            {quota && (
              <span className="rounded-full bg-forest-600/12 px-2.5 py-0.5 text-[11px] font-bold text-forest-800 dark:bg-forest-400/15 dark:text-forest-200">
                {quota.isUnlimited
                  ? 'سهمیه: نامحدود'
                  : `باقی‌مانده امروز: ${Math.max(0, quota.requestsLimit - quota.requestsUsed)} از ${quota.requestsLimit}`}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            bumpDailyShuffle();
            setOutput('');
          }}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-forest-600/15 bg-white/80 px-3 py-1.5 text-xs font-bold text-forest-800 transition hover:bg-forest-500/10 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
        >
          <Shuffle className="h-3.5 w-3.5" />
          <span>تغییر رندوم درس</span>
        </button>
      </div>

      {/* خلاصه کانتکست درس فعال (لغات هدف + گرامر هدف) */}
      <section className="app-card space-y-3 rounded-3xl p-4">
        <div dir="ltr" className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-left text-sm font-extrabold text-forest-950 dark:text-parchment-50">
            {writingTask.grammarFocus}
          </span>
          <span className="rounded-md bg-forest-600/12 px-2 py-0.5 text-[10px] font-bold text-forest-800 dark:bg-forest-400/15 dark:text-forest-300">
            گرامر هدف امروز
          </span>
        </div>

        <div className="border-t border-forest-600/10 pt-2.5 dark:border-white/8">
          <p className="mb-2 text-[11px] font-bold text-forest-700/80 dark:text-forest-300/80">
            لغات هدف این تمرین ({usedTargetWords.length}/{writingTask.targetWords.length} استفاده‌شده در متن):
          </p>
          <div dir="ltr" className="flex flex-wrap gap-1.5">
            {writingTask.targetWords.map((word) => {
              const isUsed = usedTargetWords.includes(word);
              return (
                <span
                  key={word}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold transition ${
                    isUsed
                      ? 'bg-forest-600 text-parchment-50 dark:bg-forest-500'
                      : 'border border-forest-600/15 bg-white/80 text-forest-900 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100'
                  }`}
                >
                  {isUsed && <Check className="h-3 w-3" />}
                  <span>{word}</span>
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* سه حالت کنترل‌شده و ساختاریافته */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => switchTab('writing-feedback')}
          className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-center transition ${
            activeTab === 'writing-feedback'
              ? 'border-forest-600 bg-forest-600 text-parchment-50 shadow-sm dark:border-forest-400 dark:bg-forest-500'
              : 'app-card text-forest-900 dark:text-parchment-100'
          }`}
        >
          <PenTool className="h-4 w-4" />
          <span className="text-[11px] font-bold">رایتینگ و فیدبک</span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('writing-model')}
          className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-center transition ${
            activeTab === 'writing-model'
              ? 'border-forest-600 bg-forest-600 text-parchment-50 shadow-sm dark:border-forest-400 dark:bg-forest-500'
              : 'app-card text-forest-900 dark:text-parchment-100'
          }`}
        >
          <BookOpenCheck className="h-4 w-4" />
          <span className="text-[11px] font-bold">نمونه رایتینگ درس</span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('speaking-drills')}
          className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-center transition ${
            activeTab === 'speaking-drills'
              ? 'border-forest-600 bg-forest-600 text-parchment-50 shadow-sm dark:border-forest-400 dark:bg-forest-500'
              : 'app-card text-forest-900 dark:text-parchment-100'
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          <span className="text-[11px] font-bold">تمرین مکالمه</span>
        </button>
      </div>

      {/* پنل فعال هر حالت */}
      <section className="app-card space-y-4 rounded-3xl p-5">
        {activeTab === 'writing-feedback' && (
          <>
            <div className="rounded-2xl bg-forest-50/80 p-3.5 text-xs leading-relaxed text-forest-900 dark:bg-white/5 dark:text-parchment-100">
              <p className="font-bold text-forest-800 dark:text-forest-300">مأموریت نگارش امروز:</p>
              <p className="mt-1">{writingTask.instructionFa}</p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-forest-900 dark:text-parchment-100">
                متن انگلیسی خودت را برای این درس بنویس (حداکثر ۱۸۰۰ کاراکتر):
              </label>
              <textarea
                rows={5}
                dir="ltr"
                maxLength={1800}
                value={userWriting}
                onChange={(e) => setUserWriting(e.target.value)}
                placeholder="Write a short paragraph using today's target words and grammar..."
                className="ltr-text w-full rounded-2xl border border-forest-600/20 bg-white/85 p-3.5 text-sm leading-relaxed text-forest-950 outline-none focus:border-forest-600 dark:border-white/10 dark:bg-black/25 dark:text-parchment-50"
              />
            </div>

            <button
              type="button"
              disabled={loading || userWriting.trim().length < 20}
              onClick={() => void handleRunTask(1)}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-forest-600 py-3 text-sm font-bold text-parchment-50 transition hover:bg-forest-700 disabled:opacity-50 dark:bg-forest-500"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>{loading ? 'در حال ارزیابی رایتینگ بر اساس درس...' : 'دریافت فیدبک بر اساس لغات و گرامر درس'}</span>
            </button>
          </>
        )}

        {activeTab === 'writing-model' && (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-forest-800/85 dark:text-parchment-200/80">
              یک پاراگراف نمونه در سطح B2 با استفاده از همین لغات و گرامر بسته امروز ساخته می‌شود تا نحوه به‌کارگیری طبیعی آن‌ها را ببینی.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleRunTask(1)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-forest-600 py-3 text-sm font-bold text-parchment-50 transition hover:bg-forest-700 disabled:opacity-50 dark:bg-forest-500"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                <span>{loading ? 'در حال نگارش نمونه درس...' : 'ساخت نمونه رایتینگ برای این درس'}</span>
              </button>
              {output && !loading && (
                <button
                  type="button"
                  onClick={() => void handleRunTask(variation + 1)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-forest-600/20 px-4 py-3 text-xs font-bold text-forest-800 dark:border-white/10 dark:text-parchment-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>نمونه جدید</span>
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === 'speaking-drills' && (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-forest-800/85 dark:text-parchment-200/80">
              ۳ سؤال واقعی مکالمه همراه با جمله‌سازهای پیشنهادی دقیقاً بر اساس لغات و گرامر امروز ساخته می‌شود.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleRunTask(1)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-forest-600 py-3 text-sm font-bold text-parchment-50 transition hover:bg-forest-700 disabled:opacity-50 dark:bg-forest-500"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
                <span>{loading ? 'در حال ساخت تمرین مکالمه...' : 'تولید سؤال‌های مکالمه این درس'}</span>
              </button>
              {output && !loading && (
                <button
                  type="button"
                  onClick={() => void handleRunTask(variation + 1)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-forest-600/20 px-4 py-3 text-xs font-bold text-forest-800 dark:border-white/10 dark:text-parchment-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>سؤال‌های جدید</span>
                </button>
              )}
            </div>
          </div>
        )}

      </section>

      {/* خروجی ساختاریافته Groq */}
      {output && (
        <section className="app-card rounded-3xl p-5">
          <h3 className="mb-3 text-sm font-extrabold text-forest-900 dark:text-forest-300">
            نتیجه تمرین هوشمند
          </h3>
          <BiDiLines text={output} />
        </section>
      )}

      {/* تاریخچه تمرین‌های اخیر */}
      {history && history.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="flex items-center gap-1.5 px-1 text-xs font-bold text-forest-800/80 dark:text-parchment-200/80">
            <Clock className="h-3.5 w-3.5" />
            <span>تمرین‌های هوشمند اخیر</span>
          </h3>
          {history.map((item) => (
            <details key={item.id} className="app-card rounded-2xl p-3.5">
              <summary className="cursor-pointer text-right text-xs font-bold text-forest-950 dark:text-parchment-50">
                {item.presetTitle}
              </summary>
              <div className="mt-3 border-t border-forest-600/15 pt-3 dark:border-white/10">
                <BiDiLines text={item.outputMarkdown} compact />
              </div>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
