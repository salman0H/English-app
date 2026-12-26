import { KeyRound, Lightbulb, LogOut, Moon, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../../data/supabase/client';
import { useAppStore } from '../../store/useAppStore';

export function SettingsPage() {
  const {
    theme,
    toggleTheme,
    lampOn,
    toggleLamp,
    dailyGoalMinutes,
    setDailyGoalMinutes,
    groqApiKey,
    setGroqApiKey,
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
      <h2 className="px-1 text-xl font-extrabold text-forest-950 dark:text-parchment-50">تنظیمات سیستم</h2>

      {/* ظاهر و چراغ مطالعه */}
      <section className="lamp-card space-y-3 rounded-3xl p-5">
        <h3 className="text-sm font-extrabold">ظاهر و نورپردازی</h3>

        <div className="flex items-center justify-between rounded-2xl bg-forest-500/8 px-4 py-3 dark:bg-white/5">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            {theme === 'light' ? <Sun className="h-4 w-4 text-amber-600" /> : <Moon className="h-4 w-4 text-amber-300" />}
            <span>حالت نمایش ({theme === 'light' ? 'روشن' : 'تاریک'})</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-xl bg-forest-600 px-3.5 py-1.5 text-xs font-bold text-parchment-50"
          >
            تغییر تم
          </button>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-forest-500/8 px-4 py-3 dark:bg-white/5">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-300" />
            <span>نور چراغ مطالعه بالاسری</span>
          </div>
          <button
            type="button"
            onClick={toggleLamp}
            className="rounded-xl border border-forest-600/30 px-3.5 py-1.5 text-xs font-bold"
          >
            {lampOn ? 'روشن' : 'خاموش'}
          </button>
        </div>
      </section>

      {/* هدف روزانه */}
      <section className="lamp-card space-y-3 rounded-3xl p-5">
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

      {/* تنظیمات کلید Groq API */}
      <section className="lamp-card space-y-2.5 rounded-3xl p-5">
        <label className="flex items-center gap-2 text-sm font-extrabold">
          <KeyRound className="h-4 w-4 text-forest-600 dark:text-amber-300" />
          <span>کلید Groq API (شخصی روی دستگاه)</span>
        </label>
        <input
          type="password"
          dir="ltr"
          value={groqApiKey}
          onChange={(e) => setGroqApiKey(e.target.value)}
          placeholder="gsk_..."
          className="w-full rounded-2xl border border-forest-600/20 bg-white/85 px-3.5 py-2.5 text-xs outline-none focus:border-forest-600 dark:border-white/10 dark:bg-black/25"
        />
        <p className="text-[11px] text-forest-800/75 dark:text-parchment-200/70">
          این کلید فقط در مرورگر خودت ذخیره می‌شود. برای نسخه عمومی می‌توانی از Supabase Edge Function موجود در پوشه <span className="ltr-text">supabase/functions/groq-analyze</span> استفاده کنی.
        </p>
      </section>

      {/* وضعیت حساب کاربری */}
      <section className="lamp-card flex items-center justify-between rounded-3xl p-5">
        <div>
          <p className="text-sm font-extrabold">{user ? user.displayName : 'حالت مهمان'}</p>
          <p className="text-xs text-forest-800/75 dark:text-parchment-200/75">
            {user ? user.email : 'برای ذخیره ابری امتیازها وارد حسابت شو'}
          </p>
        </div>
        {user ? (
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-600/12 px-4 py-2 text-xs font-bold text-rose-900 dark:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>خروج</span>
          </button>
        ) : (
          <Link
            to="/login"
            className="rounded-2xl bg-forest-600 px-4 py-2 text-xs font-bold text-parchment-50"
          >
            ورود / ثبت‌نام
          </Link>
        )}
      </section>
    </div>
  );
}
