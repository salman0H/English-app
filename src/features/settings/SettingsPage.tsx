import { useLiveQuery } from 'dexie-react-hooks';
import { Bug, Check, Copy, LogOut, Moon, Sun, Trash2, UserPen } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../../data/db/dexie';
import { clearErrorLogs, logAppError } from '../../data/logging/errorLogger';
import { supabase } from '../../data/supabase/client';
import { useAppStore } from '../../store/useAppStore';
import { notifyApp } from '../../store/useNotificationStore';

const ERROR_LOG_ADMIN_EMAIL = 'salmanhashemi247@gmail.com';

export function SettingsPage() {
  const {
    theme,
    toggleTheme,
    dailyGoalMinutes,
    setDailyGoalMinutes,
    customDisplayName,
    setCustomDisplayName,
    user,
    setUser,
  } = useAppStore();

  const [nameInput, setNameInput] = useState(user?.displayName || customDisplayName || '');
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedLogs, setCopiedLogs] = useState(false);

  const canViewErrorLogs = user?.email?.trim().toLowerCase() === ERROR_LOG_ADMIN_EMAIL;
  const errorLogs = useLiveQuery(
    async () => (canViewErrorLogs ? db.errorLogs.orderBy('id').reverse().limit(20).toArray() : []),
    [canViewErrorLogs],
  );

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = nameInput.trim();
    setCustomDisplayName(cleaned);

    if (user && supabase && cleaned) {
      const { error: authErr } = await supabase.auth.updateUser({ data: { display_name: cleaned } });
      if (authErr) {
        await logAppError('auth', `updateUser failed: ${authErr.message}`, { details: authErr });
      }
      const { error: profileErr } = await supabase
        .from('profiles')
        .upsert({ id: user.id, display_name: cleaned });
      if (profileErr) {
        await logAppError('sync', `profiles display_name upsert failed: ${profileErr.message}`, {
          details: profileErr,
        });
      }
    }

    setSavedNotice(true);
    notifyApp({ type: 'success', message: 'نام نمایشی با موفقیت ذخیره شد.' });
    setTimeout(() => setSavedNotice(false), 2000);
  }

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    const { clearLocalUserData } = await import('../../data/sync/syncEngine');
    await clearLocalUserData();
    setUser(null);
    notifyApp({ type: 'info', message: 'از حساب کاربری خارج شدی.' });
  }

  async function handleCopyLogs() {
    if (!errorLogs || errorLogs.length === 0) return;
    const text = errorLogs
      .map(
        (l) =>
          `[${l.createdAt}] [${l.source}${l.status ? ` HTTP ${l.status}` : ''}] ${l.message}${l.details ? `\n  ${l.details}` : ''}`,
      )
      .join('\n');
    await navigator.clipboard.writeText(text);
    setCopiedLogs(true);
    notifyApp({ type: 'success', message: 'لاگ خطاها در کلیپ‌بورد کپی شد.' });
    setTimeout(() => setCopiedLogs(false), 2000);
  }

  return (
    <div className="space-y-4">
      <h2 className="px-1 text-xl font-extrabold text-forest-950 dark:text-parchment-50">تنظیمات</h2>

      <form onSubmit={handleSaveName} className="app-card space-y-3 rounded-3xl p-5">
        <div className="flex items-center gap-2">
          <UserPen className="h-4 w-4 text-forest-700 dark:text-forest-300" />
          <h3 className="text-sm font-extrabold">نام نمایشی دلخواه</h3>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={32}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="نام دلخواهت را بنویس..."
            className="flex-1 rounded-2xl border border-forest-600/20 bg-white/85 px-3.5 py-2.5 text-sm outline-none focus:border-forest-600 dark:border-white/10 dark:bg-black/25"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-forest-600 px-5 py-2.5 text-xs font-bold text-parchment-50 transition hover:bg-forest-700 dark:bg-forest-500"
          >
            {savedNotice ? <Check className="h-4 w-4" /> : null}
            <span>{savedNotice ? 'ذخیره شد' : 'ذخیره'}</span>
          </button>
        </div>
      </form>

      <section className="app-card space-y-3 rounded-3xl p-5">
        <h3 className="text-sm font-extrabold">ظاهر اپلیکیشن</h3>
        <div className="flex items-center justify-between rounded-2xl bg-forest-500/8 px-4 py-3 dark:bg-white/5">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            {theme === 'light' ? <Sun className="h-4 w-4 text-forest-700" /> : <Moon className="h-4 w-4 text-amber-300" />}
            <span>حالت نمایش ({theme === 'light' ? 'روشن' : 'تاریک'})</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-full bg-forest-600 px-4 py-1.5 text-xs font-bold text-parchment-50"
          >
            تغییر تم
          </button>
        </div>
      </section>

      <section className="app-card space-y-3 rounded-3xl p-5">
        <h3 className="text-sm font-extrabold">هدف مطالعه روزانه</h3>
        <div className="grid grid-cols-3 gap-2">
          {[15, 30, 60].map((min) => (
            <button
              key={min}
              type="button"
              onClick={() => setDailyGoalMinutes(min)}
              className={`rounded-2xl py-2.5 text-xs font-bold transition ${
                dailyGoalMinutes === min
                  ? 'bg-forest-600 text-parchment-50'
                  : 'bg-forest-500/10 text-forest-900 dark:bg-white/5 dark:text-parchment-100'
              }`}
            >
              {min} دقیقه
            </button>
          ))}
        </div>
      </section>

      <section className="app-card flex items-center justify-between rounded-3xl p-5">
        <div>
          <p className="text-sm font-extrabold">{user?.displayName || customDisplayName || 'حالت مهمان'}</p>
          <p className="text-xs text-forest-800/75 dark:text-parchment-200/75">
            {user ? user.email : 'برای ذخیره ابری امتیازها و دسترسی به Groq وارد شو'}
          </p>
        </div>
        {user ? (
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-600/12 px-4 py-2 text-xs font-bold text-rose-900 dark:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>خروج</span>
          </button>
        ) : (
          <Link
            to="/login"
            className="rounded-full bg-forest-600 px-4 py-2 text-xs font-bold text-parchment-50"
          >
            ورود / ثبت‌نام
          </Link>
        )}
      </section>

      {canViewErrorLogs && (
        <details className="app-card rounded-3xl p-5">
          <summary className="flex cursor-pointer items-center justify-between text-sm font-extrabold">
            <span className="flex items-center gap-2">
              <Bug className="h-4 w-4 text-forest-700 dark:text-forest-300" />
              <span>لاگ خطاهای سیستم ({errorLogs?.length ?? 0})</span>
            </span>
          </summary>

          <div className="mt-4 space-y-3">
            {!errorLogs || errorLogs.length === 0 ? (
              <p className="text-xs text-forest-800/70 dark:text-parchment-200/70">
                هیچ خطایی ثبت نشده است.
              </p>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyLogs()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-forest-600/12 px-3 py-1.5 text-xs font-bold text-forest-900 dark:text-forest-200"
                  >
                    {copiedLogs ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedLogs ? 'کپی شد' : 'کپی همه لاگ‌ها'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void clearErrorLogs()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/12 px-3 py-1.5 text-xs font-bold text-rose-900 dark:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>پاک‌سازی</span>
                  </button>
                </div>

                <div dir="ltr" className="max-h-64 space-y-2 overflow-y-auto text-left font-mono text-[11px]">
                  {errorLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-forest-600/15 bg-white/75 p-3 dark:border-white/10 dark:bg-black/25"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] text-forest-700/80 dark:text-forest-300/80">
                        <span className="font-bold uppercase">
                          {log.source}
                          {log.status ? ` · HTTP ${log.status}` : ''}
                        </span>
                        <span>{new Date(log.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <p className="mt-1 break-words font-semibold text-rose-900 dark:text-rose-200">
                        {log.message}
                      </p>
                      {log.details && (
                        <p className="mt-1 break-all text-[10px] text-forest-800/75 dark:text-parchment-200/65">
                          {log.details}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </details>
      )}
    </div>
  );
}
