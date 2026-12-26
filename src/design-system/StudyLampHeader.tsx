import { Moon, Sun, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { NotificationBell } from './NotificationHost';

export function TopHeader() {
  const { theme, toggleTheme, user, customDisplayName } = useAppStore();
  const shownName = user?.displayName || customDisplayName;

  return (
    <header
      className="relative z-30 pb-2"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.85rem)' }}
    >
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 lg:invisible">
          <img
            src="./icons/pwa-192x192.png"
            alt="لوگوی زبان برای فرار از ایران"
            className="h-10 w-10 rounded-2xl object-cover shadow-sm ring-1 ring-forest-600/20"
          />
          <h1 className="text-sm font-extrabold tracking-tight text-forest-950 dark:text-parchment-50 sm:text-base">
            زبان برای فرار از ایران
          </h1>
        </Link>

        <div className="flex items-center gap-2">
          <NotificationBell />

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
            <span className="hidden sm:inline">{shownName || 'ورود / ذخیره امتیاز'}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
