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
  lampOn: boolean;
  dailyGoalMinutes: number;
  dailyWordGoal: number;
  groqApiKey: string;
  user: AuthUserSummary | null;
  activeSessionStartedAt: number | null;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleLamp: () => void;
  setDailyGoalMinutes: (minutes: number) => void;
  setGroqApiKey: (key: string) => void;
  setUser: (user: AuthUserSummary | null) => void;
  startStudySession: () => void;
  endStudySession: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      lampOn: true,
      dailyGoalMinutes: 30,
      dailyWordGoal: 20,
      groqApiKey: '',
      user: null,
      activeSessionStartedAt: null,
      toggleTheme: () =>
        set((state) => ({
          theme: state.theme === 'light' ? 'dark' : 'light',
        })),
      setTheme: (theme) => set({ theme }),
      toggleLamp: () => set((state) => ({ lampOn: !state.lampOn })),
      setDailyGoalMinutes: (dailyGoalMinutes) => set({ dailyGoalMinutes }),
      setGroqApiKey: (groqApiKey) => set({ groqApiKey }),
      setUser: (user) => set({ user }),
      startStudySession: () => set({ activeSessionStartedAt: Date.now() }),
      endStudySession: () => set({ activeSessionStartedAt: null }),
    }),
    {
      name: 'zaban-baraye-farar-store',
    },
  ),
);
