import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { DesktopSidebar } from '../design-system/DesktopSidebar';
import { GlassBottomNav } from '../design-system/GlassBottomNav';
import { StudyLampHeader } from '../design-system/StudyLampHeader';
import { useAppStore } from '../store/useAppStore';

export function AppShell() {
  const theme = useAppStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  return (
    <div className="relative min-h-dvh lg:pr-64">
      <DesktopSidebar />
      <StudyLampHeader />
      <main className="relative z-10 mx-auto max-w-4xl px-4 pb-28 pt-2 sm:px-6 lg:pb-12">
        <Outlet />
      </main>
      <GlassBottomNav />
    </div>
  );
}
