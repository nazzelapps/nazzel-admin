import { useState, type FormEvent } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { auth } from '../lib/firebase';
import { mapAuthErrorToArabic } from '../utils/appLogic';
import { BrandMark } from './BrandMark';

export function LoginView() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError('أدخل البريد الإلكتروني.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('صيغة البريد الإلكتروني غير صحيحة.');
      return;
    }
    if (!password) {
      setError('أدخل كلمة المرور.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
    } catch (err) {
      setError(mapAuthErrorToArabic(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-[var(--color-canvas)]">
      <div className="w-full max-w-[420px] bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl p-8 sm:p-10">
        <div className="flex items-center gap-3 mb-7">
          <BrandMark size="md" />
          <div className="leading-tight">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">
              نزّل
            </h1>
            <p className="text-sm text-[var(--color-ink-secondary)]">
              لوحة الإدارة
            </p>
          </div>
        </div>

        <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed mb-6">
          سجّل الدخول بحساب المدير للوصول إلى إدارة التطبيقات والنشر.
        </p>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-medium text-[var(--color-ink)] mb-1.5"
            >
              البريد الإلكتروني
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="admin@nazzel.app"
              disabled={submitting}
              className="w-full h-11 px-3.5 text-sm text-left bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-medium text-[var(--color-ink)] mb-1.5"
            >
              كلمة المرور
            </label>
            <div className="relative" dir="ltr">
              <input
                id="admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="••••••••"
                disabled={submitting}
                className="w-full h-11 pl-3.5 pr-11 text-sm text-left bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                className="absolute inset-y-0 right-0 w-11 flex items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-[#f0cbc6] rounded-md px-3.5 py-2.5 leading-relaxed"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] active:bg-[var(--color-brand-active)] rounded-md transition-colors disabled:opacity-70 whitespace-nowrap"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                <span>جارٍ الدخول...</span>
              </>
            ) : (
              <span>تسجيل الدخول</span>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
