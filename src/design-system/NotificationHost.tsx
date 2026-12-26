import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useNotificationStore, type NotificationType } from '../store/useNotificationStore';

const STYLE_MAP: Record<
  NotificationType,
  { container: string; iconWrap: string; icon: typeof AlertCircle }
> = {
  error: {
    container:
      'border-rose-600/25 bg-parchment-50/95 text-rose-950 dark:border-rose-400/25 dark:bg-[#241619]/95 dark:text-rose-100',
    iconWrap: 'bg-rose-600/15 text-rose-700 dark:bg-rose-400/20 dark:text-rose-300',
    icon: AlertCircle,
  },
  success: {
    container:
      'border-forest-600/25 bg-parchment-50/95 text-forest-950 dark:border-forest-400/25 dark:bg-[#14241c]/95 dark:text-parchment-50',
    iconWrap: 'bg-forest-600/15 text-forest-700 dark:bg-forest-400/20 dark:text-forest-300',
    icon: CheckCircle2,
  },
  warning: {
    container:
      'border-amber-600/25 bg-parchment-50/95 text-amber-950 dark:border-amber-400/25 dark:bg-[#241e12]/95 dark:text-amber-100',
    iconWrap: 'bg-amber-600/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300',
    icon: AlertTriangle,
  },
  info: {
    container:
      'border-forest-600/20 bg-parchment-50/95 text-forest-950 dark:border-white/15 dark:bg-[#16221c]/95 dark:text-parchment-50',
    iconWrap: 'bg-forest-600/12 text-forest-700 dark:bg-white/10 dark:text-forest-300',
    icon: Info,
  },
};

export function NotificationHost() {
  const items = useNotificationStore((s) => s.items);
  const dismiss = useNotificationStore((s) => s.dismiss);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-[100] mx-auto flex max-w-md flex-col gap-2 px-4"
      style={{ top: 'calc(env(safe-area-inset-top, 0px) + 0.75rem)' }}
    >
      {items.map((item) => {
        const cfg = STYLE_MAP[item.type];
        const Icon = cfg.icon;
        return (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border p-3.5 shadow-lg backdrop-blur-md transition-all ${cfg.container}`}
          >
            <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${cfg.iconWrap}`}>
              <Icon className="h-4 w-4" />
            </span>

            <div className="min-w-0 flex-1 text-right">
              {item.title && <p className="text-xs font-extrabold">{item.title}</p>}
              <p className="text-xs font-medium leading-relaxed opacity-90">{item.message}</p>
            </div>

            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="بستن اعلان"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg opacity-60 transition hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
