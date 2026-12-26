import { ArrowRight, Loader2, Lock, Mail, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../../data/supabase/client';
import { useAppStore } from '../../store/useAppStore';

export function LoginPage() {
  const navigate = useNavigate();
  const setUser = useAppStore((s) => s.setUser);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      if (!isSupabaseConfigured || !supabase) {
        // حالت دموی محلی تا زمانی که متغیرهای Supabase در .env تنظیم شوند
        setUser({
          id: 'local-user',
          email,
          displayName: displayName.trim() || email.split('@')[0] || 'کاربر',
        });
        navigate('/');
        return;
      }

      if (mode === 'signup') {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName || email.split('@')[0] } },
        });
        if (signUpErr) throw signUpErr;
        if (data.user) {
          setMessage('حساب کاربری ساخته شد. در صورت نیاز ایمیل خود را تأیید کرده و وارد شوید.');
        }
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
        if (signInErr) throw signInErr;
        if (data.user) {
          setUser({
            id: data.user.id,
            email: data.user.email ?? email,
            displayName: (data.user.user_metadata?.display_name as string) || email.split('@')[0],
          });
          navigate('/');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در احراز هویت');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4 py-4">
      <div className="lamp-card rounded-3xl p-6">
        <div className="mb-5 flex flex-col items-center text-center">
          <img
            src="./icons/pwa-192x192.png"
            alt="لوگو"
            className="h-16 w-16 rounded-3xl object-cover shadow-md ring-1 ring-forest-600/20"
          />
          <h2 className="mt-3 text-xl font-extrabold text-forest-950 dark:text-parchment-50">
            {mode === 'signin' ? 'ورود به حساب کاربری' : 'ساخت حساب برای ذخیره پیشرفت'}
          </h2>
          <p className="mt-1 text-xs text-forest-800/75 dark:text-parchment-200/75">
            امتیازها، Streak روزانه و وضعیت لغاتت بین موبایل و دسکتاپ همگام می‌ماند.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-2xl bg-forest-900/8 p-1 text-xs font-bold dark:bg-white/5">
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
            ثبت‌نام جدید
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-semibold">نام نمایشی</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="مثلاً سلمان"
                className="w-full rounded-2xl border border-forest-600/20 bg-white/85 px-3.5 py-2.5 text-sm outline-none focus:border-forest-600 dark:border-white/10 dark:bg-black/25"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold">ایمیل</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-forest-700/60" />
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-forest-600/20 bg-white/85 py-2.5 pl-3.5 pr-10 text-sm outline-none focus:border-forest-600 dark:border-white/10 dark:bg-black/25"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">رمز عبور</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-forest-700/60" />
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-forest-600/20 bg-white/85 py-2.5 pl-3.5 pr-10 text-sm outline-none focus:border-forest-600 dark:border-white/10 dark:bg-black/25"
              />
            </div>
          </div>

          {!isSupabaseConfigured && (
            <p className="rounded-2xl bg-amber-500/12 p-3 text-[11px] leading-relaxed text-amber-950 dark:text-amber-200">
              متغیرهای Supabase هنوز در فایل <span className="ltr-text font-bold">.env</span> تنظیم نشده‌اند؛ ورود فعلاً به‌صورت پروفایل محلی ذخیره می‌شود.
            </p>
          )}

          {error && <p className="rounded-2xl bg-rose-600/12 p-3 text-xs text-rose-900 dark:text-rose-200">{error}</p>}
          {message && (
            <p className="rounded-2xl bg-forest-600/12 p-3 text-xs text-forest-900 dark:text-forest-200">{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-forest-600 py-3 text-sm font-bold text-parchment-50 transition hover:bg-forest-700 disabled:opacity-50 dark:bg-forest-500"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
            <span>{mode === 'signin' ? 'ورود به حساب' : 'ایجاد حساب کاربری'}</span>
          </button>
        </form>

        <Link
          to="/"
          className="mt-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-forest-800/80 hover:text-forest-950 dark:text-parchment-200/80"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          <span>ادامه بدون ورود (حالت مهمان)</span>
        </Link>
      </div>
    </div>
  );
}
