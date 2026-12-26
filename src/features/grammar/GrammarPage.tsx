import { useQuery } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { fetchUnitContent } from '../../data/content/loader';

export function GrammarPage() {
  const { data: unit, isLoading } = useQuery({
    queryKey: ['unit-10'],
    queryFn: () => fetchUnitContent('units/unit-10.json'),
  });

  return (
    <div className="space-y-4">
      <div className="px-1">
        <p className="ltr-text text-xs font-semibold text-forest-700 dark:text-forest-300">
          {unit?.title ?? 'Unit 10 · Grammar'}
        </p>
        <h2 className="text-xl font-extrabold text-forest-950 dark:text-parchment-50">آموزش و مرور گرامر</h2>
      </div>

      {isLoading && <div className="app-card rounded-3xl p-6 text-center text-sm">در حال بارگذاری گرامر...</div>}

      {unit?.grammar.map((lesson) => (
        <section key={lesson.id} className="app-card space-y-4 rounded-3xl p-5">
          <div className="space-y-2.5">
            <div dir="ltr" className="flex items-center justify-between gap-2">
              <h3 className="text-left text-lg font-extrabold tracking-tight text-forest-950 dark:text-parchment-50">
                {lesson.title}
              </h3>
              <span className="shrink-0 rounded-md bg-forest-600/12 px-2 py-0.5 text-[11px] font-bold text-forest-800 dark:bg-forest-400/15 dark:text-forest-300">
                {lesson.level}
              </span>
            </div>
            <div className="border-t border-forest-600/10 pt-2.5 dark:border-white/8">
              <p className="text-sm font-bold text-forest-700 dark:text-forest-300">{lesson.titleFa}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-forest-900/85 dark:text-parchment-100/85">
                {lesson.summaryFa}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {lesson.rules.map((rule, index) => (
              <div
                key={index}
                className="rounded-2xl border border-forest-600/15 bg-white/75 p-3.5 dark:border-white/10 dark:bg-white/5"
              >
                <p dir="ltr" className="ltr-text text-xs font-bold text-forest-700 dark:text-forest-300">{rule.pattern}</p>
                <p dir="ltr" className="ltr-text mt-1 text-sm text-forest-950 dark:text-parchment-50">{rule.direct}</p>
                <p
                  dir={/[\u0600-\u06FF]/.test(rule.reported) ? 'rtl' : 'ltr'}
                  className={`mt-1 text-xs font-medium text-forest-800/85 dark:text-parchment-200/80 ${
                    /[\u0600-\u06FF]/.test(rule.reported) ? 'text-right' : 'ltr-text'
                  }`}
                >
                  {rule.reported}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl bg-amber-500/12 p-3.5 text-xs leading-relaxed text-amber-950 dark:bg-amber-400/10 dark:text-amber-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <p>{lesson.commonMistakeFa}</p>
          </div>
        </section>
      ))}
    </div>
  );
}
