import { ArrowRight, Loader2, Lock, Mail, Moon, Sun, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { logAppError } from '../../data/logging/errorLogger';
import { isSupabaseConfigured, supabase } from '../../data/supabase/client';
import { useAppStore } from '../../store/useAppStore';
import { notifyApp } from '../../store/useNotificationStore';

function formatAuthError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'ایمیل یا رمز عبور اشتباه است یا هنوز ثبت‌نام نکرده‌ای.';
  }
  if (lower.includes('email not confirmed')) {
    return 'سرور Supabase هنوز تأیید ایمیل می‌خواهد. در پنل Supabase گزینه Confirm email را خاموش کن.';
  }
  if (lower.includes('user already registered')) {
    return 'این ایمیل قبلاً ثبت شده است؛ از تب «ورود» وارد شو.';
  }
  return rawMessage;
}

export function LoginPage() {
  const navigate = useNavigate();
  const { setUser, theme, toggleTheme, customDisplayName } = useAppStore();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState(customDisplayName);
  const [loading, setLoading] = useState(false);

  async function enterAppWithUser(userId: string, userEmail: string, resolvedName: string, isNewSignup: boolean) {
    const { syncAccountData } = await import('../../data/sync/syncEngine');
    setUser({
      id: userId,
      email: userEmail,
      displayName: resolvedName,
    });
    await syncAccountData(userId, resolvedName);
    notifyApp({
      type: 'success',
      title: isNewSignup ? 'حساب ساخته شد' : 'خوش آمدی!',
      message: isNewSignup ? `${resolvedName}، مستقیم وارد سیستم شدی.` : `سلام ${resolvedName}، ورود با موفقیت انجام شد.`,
    });
    navigate('/');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      if (!isSupabaseConfigured || !supabase) {
        const localName = displayName.trim() || cleanEmail.split('@')[0] || 'کاربر';
        setUser({
          id: 'local-user',
          email: cleanEmail,
          displayName: localName,
        });
        notifyApp({ type: 'success', message: `خوش آمدی ${localName}!` });
        navigate('/');
        return;
      }

      if (mode === 'signup') {
        const chosenName = displayName.trim() || cleanEmail.split('@')[0];
        const redirectUrl = `${window.location.origin}${window.location.pathname}`;
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: { display_name: chosenName },
          },
        });
        if (signUpErr) throw signUpErr;

        if (data.user && data.session) {
          await enterAppWithUser(data.user.id, data.user.email ?? cleanEmail, chosenName, true);
          return;
        }

        // Attempt immediate sign-in in case server allows session creation without email confirmation.
        if (data.user) {
          const { data: immediateSignIn, error: immediateErr } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (!immediateErr && immediateSignIn.user) {
            await enterAppWithUser(
              immediateSignIn.user.id,
              immediateSignIn.user.email ?? cleanEmail,
              chosenName,
              true,
            );
            return;
          }

          notifyApp({
            type: 'warning',
            title: 'تأیید ایمیل در Supabase فعال است',
            message: 'حساب ساخته شد، ولی برای ورود مستقیم بدون تأیید ایمیل باید Confirm email را در پنل Supabase خاموش کنی.',
            durationMs: 7000,
          });
        }
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInErr) throw signInErr;
        if (data.user) {
          const resolvedName =
            (data.user.user_metadata?.display_name as string) ||
            customDisplayName ||
            cleanEmail.split('@')[0];
          await enterAppWithUser(data.user.id, data.user.email ?? cleanEmail, resolvedName, false);
        }
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'خطا در احراز هویت';
      const friendly = formatAuthError(raw);
      await logAppError('auth', `${mode} failed: ${raw}`, {
        details: { mode, email: cleanEmail },
        toastMessage: friendly,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="flex h-dvh w-full flex-col justify-between overflow-hidden px-4"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)',
      }}
    >
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link
          to="/"
          className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-forest-900 dark:text-parchment-100"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          <span>بازگشت</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-forest-800 dark:text-amber-200"
          aria-label="تغییر تم"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </div>

      <div className="app-card mx-auto w-full max-w-md rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <img
            src="./icons/pwa-192x192.png"
            alt="لوگو"
            className="h-12 w-12 shrink-0 rounded-2xl object-cover shadow-sm ring-1 ring-forest-600/20"
          />
          <div>
            <h1 className="text-base font-extrabold text-forest-950 dark:text-parchment-50">
              زبان برای فرار از ایران
            </h1>
            <p className="text-[11px] text-forest-800/75 dark:text-parchment-200/75">
              ذخیره ابری امتیازها، پیشرفت و تمرین هوشمند Groq
            </p>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 rounded-2xl bg-forest-900/8 p-1 text-xs font-bold dark:bg-white/5">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`rounded-xl py-2 transition ${
              mode === 'signin'
                ? 'bg-forest-600 text-parchment-50 shadow-sm'
                : 'text-forest-900/75 dark:text-parchment-200/75'
            }`}
          >
            ورود
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`rounded-xl py-2 transition ${
              mode === 'signup'
                ? 'bg-forest-600 text-parchment-50 shadow-sm'
                : 'text-forest-900/75 dark:text-parchment-200/75'
            }`}
          >
            ثبت‌نام
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-semibold">نام نمایشی</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="مثلاً سلمان"
                className="w-full rounded-2xl border border-forest-600/20 bg-white/85 px-3.5 py-2 text-sm outline-none focus:border-forest-600 dark:border-white/10 dark:bg-black/25"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold">ایمیل</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute right-3.5 top-2.5 h-4 w-4 text-forest-700/60" />
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-forest-600/20 bg-white/85 py-2 pl-3.5 pr-10 text-sm outline-none focus:border-forest-600 dark:border-white/10 dark:bg-black/25"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">رمز عبور</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute right-3.5 top-2.5 h-4 w-4 text-forest-700/60" />
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-forest-600/20 bg-white/85 py-2 pl-3.5 pr-10 text-sm outline-none focus:border-forest-600 dark:border-white/10 dark:bg-black/25"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-forest-600 py-2.5 text-sm font-bold text-parchment-50 transition hover:bg-forest-700 disabled:opacity-50 dark:bg-forest-500"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
            <span>{mode === 'signin' ? 'ورود به حساب' : 'ساخت حساب کاربری'}</span>
          </button>
        </form>
      </div>

      <div className="h-4" />
    </div>
  );
}
