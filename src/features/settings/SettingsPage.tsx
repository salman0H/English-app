import { Check, LogOut, Moon, Sun, UserPen } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../data/supabase/client';
import { useAppStore } from '../../store/useAppStore';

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

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = nameInput.trim();
    setCustomDisplayName(cleaned);

    if (user && supabase && cleaned) {
      await supabase.auth.updateUser({ data: { display_name: cleaned } });
      await supabase.from('profiles').upsert({ id: user.id, display_name: cleaned });
    }

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  }

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    const { clearLocalUserData } = await import('../../data/sync/syncEngine');
    await clearLocalUserData();
    setUser(null);
  }

  return (
    <div className="space-y-4">
      <h2 className="px-1 text-xl font-extrabold text-forest-950 dark:text-parchment-50">تنظیمات</h2>

      {/* نام نمایشی دلخواه */}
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

      {/* ظاهر */}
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

      {/* هدف روزانه */}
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

      {/* وضعیت حساب کاربری */}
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
    </div>
  );
}
