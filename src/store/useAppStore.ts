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
  user: AuthUserSummary | null;
  activeSessionStartedAt: number | null;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  setDailyGoalMinutes: (minutes: number) => void;
  setUser: (user: AuthUserSummary | null) => void;
  startStudySession: () => void;
  endStudySession: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      dailyGoalMinutes: 30,
      dailyWordGoal: 20,
      user: null,
      activeSessionStartedAt: null,
      toggleTheme: () =>
        set((state) => ({
          theme: state.theme === 'light' ? 'dark' : 'light',
        })),
      setTheme: (theme) => set({ theme }),
      setDailyGoalMinutes: (dailyGoalMinutes) => set({ dailyGoalMinutes }),
      setUser: (user) => set({ user }),
      startStudySession: () => set({ activeSessionStartedAt: Date.now() }),
      endStudySession: () => set({ activeSessionStartedAt: null }),
    }),
    {
      name: 'zaban-baraye-farar-store',
    },
  ),
);
