import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './app/AppShell';
import { flushSyncOutbox } from './data/sync/syncEngine';
import { GroqAnalyzerPage } from './features/analyzer/GroqAnalyzerPage';
import { LoginPage } from './features/auth/LoginPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { GrammarPage } from './features/grammar/GrammarPage';
import { ProgressPage } from './features/progress/ProgressPage';
import { ReviewPage } from './features/review/ReviewPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { VocabularyPage } from './features/vocabulary/VocabularyPage';
import { useAppStore } from './store/useAppStore';

// جلوگیری از درخواست‌های تکراری هنگام تغییر تب یا اتصال مجدد
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 60, // ۱ ساعت کش محتوای استاتیک
      gcTime: 1000 * 60 * 60 * 24,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
});

export function App() {
  const theme = useAppStore((s) => s.theme);
  const userId = useAppStore((s) => s.user?.id);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // ارسال دسته‌ای تغییرات ذخیره‌شده هنگام رفتن اپ به پس‌زمینه یا وصل شدن اینترنت
  useEffect(() => {
    if (!userId) return;

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void flushSyncOutbox(userId);
      }
    };
    const handleOnline = () => {
      void flushSyncOutbox(userId);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
    };
  }, [userId]);

  return (
    <QueryClientProvider client={queryClient}>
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
