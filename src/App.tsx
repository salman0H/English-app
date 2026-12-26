import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './app/AppShell';
import { supabase } from './data/supabase/client';
import { flushSyncOutbox, pullFromSupabase, syncAccountData } from './data/sync/syncEngine';
import { NotificationHost } from './design-system/NotificationHost';
import { GroqAnalyzerPage } from './features/analyzer/GroqAnalyzerPage';
import { LoginPage } from './features/auth/LoginPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { GrammarPage } from './features/grammar/GrammarPage';
import { ProgressPage } from './features/progress/ProgressPage';
import { ReviewPage } from './features/review/ReviewPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { VocabularyPage } from './features/vocabulary/VocabularyPage';
import { useAppStore } from './store/useAppStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 60,
      gcTime: 1000 * 60 * 60 * 24,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
});

export function App() {
  const theme = useAppStore((s) => s.theme);
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const userId = user?.id;

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // همگام‌سازی وضعیت سشن Supabase در همه دستگاه‌ها
  useEffect(() => {
    if (!supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      const authUser = data.session?.user;
      if (authUser) {
        const displayName =
          (authUser.user_metadata?.display_name as string) ||
          useAppStore.getState().customDisplayName ||
          authUser.email?.split('@')[0] ||
          'کاربر';
        setUser({
          id: authUser.id,
          email: authUser.email ?? '',
          displayName,
        });
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const authUser = session?.user;
      if (authUser) {
        const displayName =
          (authUser.user_metadata?.display_name as string) ||
          useAppStore.getState().customDisplayName ||
          authUser.email?.split('@')[0] ||
          'کاربر';
        setUser({
          id: authUser.id,
          email: authUser.email ?? '',
          displayName,
        });
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [setUser]);

  // همگام‌سازی دوطرفه امتیازها و پیشرفت هنگام ورود، بازگشت به تب و اتصال اینترنت
  useEffect(() => {
    if (!userId || userId === 'local-user') return;

    void syncAccountData(userId, user?.displayName);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void flushSyncOutbox(userId);
      } else if (document.visibilityState === 'visible') {
        void pullFromSupabase(userId);
      }
    };
    const handleOnline = () => {
      void syncAccountData(userId, user?.displayName);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
    };
  }, [userId, user?.displayName]);

  return (
    <QueryClientProvider client={queryClient}>
      <NotificationHost />
      <HashRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<AppShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/vocabulary" element={<VocabularyPage />} />
            <Route path="/grammar" element={<GrammarPage />} />
            <Route path="/review" element={<ReviewPage />} />
            <Route path="/analyze" element={<GroqAnalyzerPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </QueryClientProvider>
  );
}

export default App;
