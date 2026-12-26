import { LogOut, Moon, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../../data/supabase/client';
import { useAppStore } from '../../store/useAppStore';

export function SettingsPage() {
  const {
    theme,
    toggleTheme,
    dailyGoalMinutes,
    setDailyGoalMinutes,
    user,
    setUser,
  } = useAppStore();

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  }

  return (
    <div className="space-y-4">
      <h2 className="px-1 text-xl font-extrabold text-forest-950 dark:text-parchment-50">تنظیمات</h2>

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
          <p className="text-sm font-extrabold">{user ? user.displayName : 'حالت مهمان'}</p>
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
