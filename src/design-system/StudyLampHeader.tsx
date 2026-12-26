import { Moon, Sun, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';

export function StudyLampHeader() {
  const { theme, toggleTheme, lampOn, toggleLamp, user } = useAppStore();

  return (
    <header className="relative z-20 pt-2 pb-4">
      {/* چراغ مطالعه فیزیکی در بالای صفحه با مخروط نور طبیعی به سمت پایین */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-0 flex justify-center overflow-hidden">
        <div
          className={`study-lamp-beam h-[540px] w-[760px] max-w-[140vw] transition-opacity duration-500 ${
            lampOn ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* بدنه چراغ مطالعه در مرکز بالا (قابل کلیک برای خاموش/روشن کردن نور) */}
      <div className="relative z-20 flex flex-col items-center">
        <div className="h-3 w-[2px] bg-forest-900/60 dark:bg-forest-300/30" />
        <button
          type="button"
          onClick={toggleLamp}
          title={lampOn ? 'خاموش کردن نور چراغ مطالعه' : 'روشن کردن نور چراغ مطالعه'}
          className="group relative flex flex-col items-center focus:outline-none"
          aria-label="تغییر وضعیت چراغ مطالعه"
        >
          {/* کلاهک چراغ مطالعه */}
          <div className="h-7 w-24 rounded-t-full bg-gradient-to-b from-forest-800 to-forest-950 shadow-md ring-1 ring-white/15 transition-transform duration-200 group-hover:scale-[1.03] dark:from-forest-700 dark:to-forest-900" />
          {/* لبه و حباب گرم زیر کلاهک */}
          <div
            className={`-mt-1 h-2.5 w-20 rounded-b-full transition-all duration-300 ${
              lampOn
                ? 'bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-200 shadow-[0_6px_26px_8px_rgba(246,216,140,0.65)] dark:shadow-[0_6px_28px_8px_rgba(232,184,92,0.45)]'
                : 'bg-stone-400/50 dark:bg-stone-700/60'
            }`}
          />
        </button>
      </div>

      {/* نوار برند و کنترل‌های سریع */}
      <div className="relative z-20 mx-auto mt-3 flex max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="./icons/pwa-192x192.png"
            alt="لوگوی زبان برای فرار از ایران"
            className="h-10 w-10 rounded-2xl object-cover shadow-sm ring-1 ring-forest-600/20"
          />
          <div>
            <h1 className="text-sm font-extrabold tracking-tight text-forest-900 dark:text-parchment-50 sm:text-base">
              زبان برای فرار از ایران
            </h1>
            <p className="text-[11px] font-medium text-forest-700/80 dark:text-forest-300/80">
              مسیر شخصی B1 → B2
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-forest-800 transition hover:scale-105 dark:text-amber-200"
            title={theme === 'light' ? 'تغییر به تم تاریک' : 'تغییر به تم روشن'}
            aria-label="تغییر تم"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <Link
            to={user ? '/settings' : '/login'}
            className="glass-pill flex h-10 items-center gap-2 rounded-full px-3.5 text-xs font-semibold text-forest-900 transition hover:scale-[1.02] dark:text-parchment-50"
          >
            <User className="h-4 w-4 text-forest-600 dark:text-forest-400" />
            <span className="hidden sm:inline">{user ? user.displayName : 'ورود / ذخیره امتیاز'}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
