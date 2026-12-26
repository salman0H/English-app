import { BarChart3, BookOpen, FileSearch, Home, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'خانه', icon: Home },
  { to: '/vocabulary', label: 'یادگیری', icon: BookOpen },
  { to: '/review', label: 'مرور', icon: RefreshCw },
  { to: '/progress', label: 'پیشرفت', icon: BarChart3 },
  { to: '/settings', label: 'تنظیمات', icon: SlidersHorizontal },
];

export function GlassBottomNav() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-2 lg:hidden">
      <div className="mx-auto flex max-w-md items-center gap-2.5">
        <nav className="glass-pill flex flex-1 items-center justify-between rounded-full px-2 py-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center rounded-full px-3 py-1.5 text-[10px] font-semibold transition-all ${
                  isActive
                    ? 'bg-forest-600 text-parchment-50 shadow-sm dark:bg-forest-500'
                    : 'text-forest-900/75 hover:text-forest-900 dark:text-parchment-100/75 dark:hover:text-parchment-50'
                }`
              }
            >
              <Icon className="mb-0.5 h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* دکمه دایره‌ای مجزا برای دسترسی سریع به تحلیلگر متن Groq */}
        <NavLink
          to="/analyze"
          title="تحلیلگر متن Groq"
          className={({ isActive }) =>
            `flex h-12 w-12 shrink-0 items-center justify-center rounded-full p-3 transition-transform active:scale-95 ${
              isActive
                ? 'bg-forest-600 text-parchment-50 shadow-md dark:bg-forest-500'
                : 'glass-pill text-forest-800 dark:text-amber-200'
            }`
          }
        >
          <FileSearch className="h-5 w-5" />
        </NavLink>
      </div>
    </div>
  );
}
