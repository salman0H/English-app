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
    return 'ایمیل یا رمز عبور در سرور پیدا نشد. اگر قبلاً در حالت آفلاین وارد شده بودی، یک بار از تب «ثبت‌نام» حساب واقعی بساز.';
  }
  if (lower.includes('email not confirmed')) {
    return 'ایمیل این حساب هنوز تأیید نشده است. لینک تأیید داخل ایمیلت را بزن یا در پنل Supabase بخش Auth آن را تأیید کن.';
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
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      if (!isSupabaseConfigured || !supabase) {
        setUser({
          id: 'local-user',
          email: cleanEmail,
          displayName: displayName.trim() || cleanEmail.split('@')[0] || 'کاربر',
        });
        navigate('/');
        return;
      }

      if (mode === 'signup') {
        const chosenName = displayName.trim() || cleanEmail.split('@')[0];
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { display_name: chosenName } },
        });
        if (signUpErr) throw signUpErr;

        if (data.user && data.session) {
          const { syncAccountData } = await import('../../data/sync/syncEngine');
          setUser({
            id: data.user.id,
            email: data.user.email ?? cleanEmail,
            displayName: chosenName,
          });
          await syncAccountData(data.user.id, chosenName);
          notifyApp({ type: 'success', title: 'خوش آمدی!', message: 'حساب کاربری با موفقیت ساخته شد.' });
          navigate('/');
        } else if (data.user) {
          const msg = 'حساب ساخته شد. لینک تأیید ارسال‌شده به ایمیلت را بزن و سپس وارد شو.';
          setMessage(msg);
          notifyApp({ type: 'success', title: 'ثبت‌نام انجام شد', message: msg, durationMs: 6000 });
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
          const { syncAccountData } = await import('../../data/sync/syncEngine');
          setUser({
            id: data.user.id,
            email: data.user.email ?? cleanEmail,
            displayName: resolvedName,
          });
          await syncAccountData(data.user.id, resolvedName);
          notifyApp({ type: 'success', message: `خوش آمدی ${resolvedName}!` });
          navigate('/');
        }
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'خطا در احراز هویت';
      const friendly = formatAuthError(raw);
      await logAppError('auth', `${mode} failed: ${raw}`, {
        details: { mode, email: cleanEmail },
        toastMessage: friendly,
      });
      setError(friendly);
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
            onClick={() => {
              setMode('signin');
              setError('');
              setMessage('');
            }}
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
            onClick={() => {
              setMode('signup');
              setError('');
              setMessage('');
            }}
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

          {error && <p className="rounded-xl bg-rose-600/12 px-3 py-2 text-xs leading-relaxed text-rose-900 dark:text-rose-200">{error}</p>}
          {message && (
            <p className="rounded-xl bg-forest-600/12 px-3 py-2 text-xs leading-relaxed text-forest-900 dark:text-forest-200">{message}</p>
          )}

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
