import {
  BarChart3,
  BookOpen,
  FileSearch,
  Home,
  LogIn,
  RefreshCw,
  ScrollText,
  SlidersHorizontal,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';

const SIDEBAR_ITEMS = [
  { to: '/', label: 'داشبورد امروز', icon: Home },
  { to: '/vocabulary', label: 'واژگان (Unit 10)', icon: BookOpen },
  { to: '/grammar', label: 'آموزش گرامر', icon: ScrollText },
  { to: '/review', label: 'مرور هوشمند (FSRS)', icon: RefreshCw },
  { to: '/analyze', label: 'تحلیل متن با Groq', icon: FileSearch },
  { to: '/progress', label: 'امتیاز و پیشرفت', icon: BarChart3 },
  { to: '/settings', label: 'تنظیمات', icon: SlidersHorizontal },
];

export function DesktopSidebar() {
  const user = useAppStore((s) => s.user);

  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:right-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:p-4">
      <div className="lamp-card flex h-full flex-col justify-between rounded-3xl p-4">
        <div>
          <div className="mb-6 flex items-center gap-3 px-2 pt-1">
            <img
              src="./icons/pwa-192x192.png"
              alt="لوگو"
              className="h-11 w-11 rounded-2xl object-cover shadow-sm ring-1 ring-forest-600/20"
            />
            <div>
              <p className="text-sm font-extrabold text-forest-900 dark:text-parchment-50">
                زبان برای فرار از ایران
              </p>
              <p className="text-[11px] text-forest-700/80 dark:text-forest-300/80">
                پلتفرم شخصی B1 → B2
              </p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {SIDEBAR_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-forest-600 text-parchment-50 shadow-sm dark:bg-forest-500'
                      : 'text-forest-900/80 hover:bg-forest-500/10 dark:text-parchment-100/80 dark:hover:bg-white/5'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <NavLink
          to={user ? '/settings' : '/login'}
          className="flex items-center gap-2.5 rounded-2xl border border-forest-600/20 bg-forest-50/70 px-3.5 py-3 text-xs font-semibold text-forest-900 transition hover:bg-forest-100/80 dark:border-white/10 dark:bg-white/5 dark:text-parchment-100"
        >
          <LogIn className="h-4 w-4 text-forest-600 dark:text-forest-400" />
          <div className="min-w-0 flex-1">
            <p className="truncate">{user ? user.displayName : 'ورود به حساب کاربری'}</p>
            <p className="text-[10px] font-normal text-forest-700/75 dark:text-parchment-200/70">
              {user ? 'همگام‌سازی فعال' : 'حالت مهمان (ذخیره محلی)'}
            </p>
          </div>
        </NavLink>
      </div>
    </aside>
  );
}
