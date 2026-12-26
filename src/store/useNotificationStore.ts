import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type NotificationType = 'error' | 'success' | 'warning' | 'info';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title?: string;
  message: string;
  createdAt: number;
  read: boolean;
}

interface NotifyInput {
  type: NotificationType;
  title?: string;
  message: string;
  durationMs?: number;
}

interface NotificationState {
  activeToasts: AppNotification[];
  history: AppNotification[];
  notify: (input: NotifyInput) => string;
  dismissToast: (id: string) => void;
  markAllRead: () => void;
  clearHistory: () => void;
}

const MAX_ACTIVE_TOASTS = 3;
const MAX_HISTORY = 30;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      activeToasts: [],
      history: [],

      notify: ({ type, title, message, durationMs }) => {
        const now = Date.now();
        const trimmed = message.trim();

        // Deduplicate identical messages triggered within 2 seconds
        const duplicate = get().activeToasts.find(
          (item) => item.message === trimmed && item.type === type && now - item.createdAt < 2000,
        );
        if (duplicate) return duplicate.id;

        const id = `${now}-${Math.random().toString(36).slice(2, 8)}`;
        const nextItem: AppNotification = {
          id,
          type,
          title,
          message: trimmed,
          createdAt: now,
          read: false,
        };

        set((state) => ({
          activeToasts: [nextItem, ...state.activeToasts].slice(0, MAX_ACTIVE_TOASTS),
          history: [nextItem, ...state.history].slice(0, MAX_HISTORY),
        }));

        const timeout = durationMs ?? (type === 'error' ? 5000 : 3200);
        if (timeout > 0) {
          const timer = setTimeout(() => {
            get().dismissToast(id);
          }, timeout);
          timers.set(id, timer);
        }

        return id;
      },

      dismissToast: (id) => {
        const existingTimer = timers.get(id);
        if (existingTimer) {
          clearTimeout(existingTimer);
          timers.delete(id);
        }
        set((state) => ({
          activeToasts: state.activeToasts.filter((item) => item.id !== id),
        }));
      },

      markAllRead: () =>
        set((state) => ({
          history: state.history.map((item) => ({ ...item, read: true })),
        })),

      clearHistory: () => set({ history: [] }),
    }),
    {
      name: 'zaban-notifications-history',
      partialize: (state) => ({ history: state.history }),
    },
  ),
);

export function notifyApp(input: NotifyInput): string {
  return useNotificationStore.getState().notify(input);
}
