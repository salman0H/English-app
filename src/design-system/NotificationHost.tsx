import { AlertCircle, AlertTriangle, Bell, CheckCircle2, Info, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNotificationStore, type NotificationType } from '../store/useNotificationStore';

const STYLE_MAP: Record<
  NotificationType,
  { pill: string; iconWrap: string; icon: typeof AlertCircle }
> = {
  error: {
    pill: 'border-rose-600/30 bg-parchment-50/95 text-rose-950 shadow-rose-950/10 dark:border-rose-400/30 dark:bg-[#271519]/95 dark:text-rose-100',
    iconWrap: 'bg-rose-600 text-white dark:bg-rose-500',
    icon: AlertCircle,
  },
  success: {
    pill: 'border-forest-600/30 bg-parchment-50/95 text-forest-950 shadow-forest-950/10 dark:border-forest-400/30 dark:bg-[#13261d]/95 dark:text-parchment-50',
    iconWrap: 'bg-forest-600 text-parchment-50 dark:bg-forest-500',
    icon: CheckCircle2,
  },
  warning: {
    pill: 'border-amber-600/30 bg-parchment-50/95 text-amber-950 shadow-amber-950/10 dark:border-amber-400/30 dark:bg-[#261f12]/95 dark:text-amber-100',
    iconWrap: 'bg-amber-600 text-white dark:bg-amber-500',
    icon: AlertTriangle,
  },
  info: {
    pill: 'border-forest-600/20 bg-parchment-50/95 text-forest-950 shadow-forest-950/10 dark:border-white/15 dark:bg-[#16221c]/95 dark:text-parchment-50',
    iconWrap: 'bg-forest-700 text-parchment-50 dark:bg-forest-500',
    icon: Info,
  },
};

export function NotificationHost() {
  const activeToasts = useNotificationStore((s) => s.activeToasts);
  const dismissToast = useNotificationStore((s) => s.dismissToast);

  if (activeToasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-[100] mx-auto flex max-w-md flex-col items-center gap-2 px-4"
      style={{ top: 'calc(env(safe-area-inset-top, 0px) + 0.75rem)' }}
    >
      {activeToasts.map((item) => {
        const cfg = STYLE_MAP[item.type];
        const Icon = cfg.icon;
        return (
          <div
            key={item.id}
            role="status"
            className={`animate-toast-pop pointer-events-auto flex w-full items-center gap-2.5 rounded-full border py-2 pr-2.5 pl-3 shadow-xl backdrop-blur-xl ${cfg.pill}`}
          >
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-sm ${cfg.iconWrap}`}>
              <Icon className="h-4 w-4" />
            </span>

            <div className="min-w-0 flex-1 text-right">
              {item.title && <p className="text-[11px] font-extrabold leading-tight">{item.title}</p>}
              <p className="text-xs font-semibold leading-snug opacity-95">{item.message}</p>
            </div>

            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="بستن اعلان"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full opacity-60 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function NotificationBell() {
  const history = useNotificationStore((s) => s.history);
  const markAllRead = useNotificationStore((s) => s.markAllRead);
  const clearHistory = useNotificationStore((s) => s.clearHistory);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const unreadCount = history.filter((item) => !item.read).length;

  useEffect(() => {
    if (!open) return;
    markAllRead();

    function handleOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open, markAllRead]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="glass-pill relative flex h-10 w-10 items-center justify-center rounded-full text-forest-800 transition hover:scale-105 dark:text-parchment-100"
        title="اعلان‌ها"
        aria-label="اعلان‌ها"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-extrabold text-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="app-card animate-toast-pop absolute left-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-3xl p-4 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-forest-950 dark:text-parchment-50">
              اعلان‌ها ({history.length})
            </h3>
            {history.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="inline-flex items-center gap-1 rounded-full bg-rose-600/10 px-2.5 py-1 text-[10px] font-bold text-rose-800 transition hover:bg-rose-600/20 dark:text-rose-200"
              >
                <Trash2 className="h-3 w-3" />
                <span>پاک کردن</span>
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="py-6 text-center text-xs text-forest-800/65 dark:text-parchment-200/65">
              هنوز اعلانی ثبت نشده است.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pl-0.5">
              {history.map((item) => {
                const cfg = STYLE_MAP[item.type];
                const Icon = cfg.icon;
                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-2.5 rounded-2xl border border-forest-600/10 bg-white/75 p-3 dark:border-white/8 dark:bg-white/[0.04]"
                  >
                    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${cfg.iconWrap}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1 text-right">
                      {item.title && (
                        <p className="text-[11px] font-extrabold text-forest-950 dark:text-parchment-50">
                          {item.title}
                        </p>
                      )}
                      <p className="text-[11px] leading-relaxed text-forest-900/85 dark:text-parchment-100/85">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[9px] text-forest-700/60 dark:text-parchment-200/50">
                        {new Date(item.createdAt).toLocaleTimeString('fa-IR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
