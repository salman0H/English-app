import { create } from 'zustand';

export type NotificationType = 'error' | 'success' | 'warning' | 'info';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title?: string;
  message: string;
  createdAt: number;
}

interface NotifyInput {
  type: NotificationType;
  title?: string;
  message: string;
  durationMs?: number;
}

interface NotificationState {
  items: AppNotification[];
  notify: (input: NotifyInput) => string;
  dismiss: (id: string) => void;
  clearAll: () => void;
}

const MAX_VISIBLE = 3;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

export const useNotificationStore = create<NotificationState>((set, get) => ({
  items: [],

  notify: ({ type, title, message, durationMs }) => {
    const now = Date.now();
    const trimmed = message.trim();

    // Deduplicate identical messages triggered within 2 seconds
    const duplicate = get().items.find(
      (item) => item.message === trimmed && item.type === type && now - item.createdAt < 2000,
    );
    if (duplicate) return duplicate.id;

    const id = `${now}-${Math.random().toString(36).slice(2, 8)}`;
    const nextItem: AppNotification = { id, type, title, message: trimmed, createdAt: now };

    set((state) => ({
      items: [nextItem, ...state.items].slice(0, MAX_VISIBLE),
    }));

    const timeout = durationMs ?? (type === 'error' ? 5500 : 3500);
    if (timeout > 0) {
      const timer = setTimeout(() => {
        get().dismiss(id);
      }, timeout);
      timers.set(id, timer);
    }

    return id;
  },

  dismiss: (id) => {
    const existingTimer = timers.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timers.delete(id);
    }
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    }));
  },

  clearAll: () => {
    for (const timer of timers.values()) {
      clearTimeout(timer);
    }
    timers.clear();
    set({ items: [] });
  },
}));

export function notifyApp(input: NotifyInput): string {
  return useNotificationStore.getState().notify(input);
}
