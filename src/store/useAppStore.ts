import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark';

export interface AuthUserSummary {
  id: string;
  email: string;
  displayName: string;
}

interface AppState {
  theme: ThemeMode;
  dailyGoalMinutes: number;
  dailyWordGoal: number;
  customDisplayName: string;
  dailyShuffleSalt: number;
  user: AuthUserSummary | null;
  activeSessionStartedAt: number | null;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  setDailyGoalMinutes: (minutes: number) => void;
  setCustomDisplayName: (name: string) => void;
  bumpDailyShuffle: () => void;
  setUser: (user: AuthUserSummary | null) => void;
  startStudySession: () => void;
  endStudySession: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      dailyGoalMinutes: 30,
      dailyWordGoal: 12,
      customDisplayName: '',
      dailyShuffleSalt: 0,
      user: null,
      activeSessionStartedAt: null,
      toggleTheme: () =>
        set((state) => ({
          theme: state.theme === 'light' ? 'dark' : 'light',
        })),
      setTheme: (theme) => set({ theme }),
      setDailyGoalMinutes: (dailyGoalMinutes) => set({ dailyGoalMinutes }),
      setCustomDisplayName: (name) =>
        set((state) => {
          const trimmed = name.trim();
          return {
            customDisplayName: trimmed,
            user: state.user ? { ...state.user, displayName: trimmed || state.user.displayName } : null,
          };
        }),
      bumpDailyShuffle: () =>
        set((state) => ({ dailyShuffleSalt: state.dailyShuffleSalt + 1 })),
      setUser: (user) =>
        set((state) => ({
          user,
          customDisplayName: user?.displayName || state.customDisplayName,
        })),
      startStudySession: () => set({ activeSessionStartedAt: Date.now() }),
      endStudySession: () => set({ activeSessionStartedAt: null }),
    }),
    {
      name: 'zaban-baraye-farar-store',
    },
  ),
);
