import { useState } from 'react';
import { Check, Copy, LogOut, ShieldAlert } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface UnauthorizedViewProps {
  email: string | null;
  uid: string;
  mode: 'unauthorized' | 'error';
  onSignOut: () => void;
  onRetry?: () => void;
}

export function UnauthorizedView({
  email,
  uid,
  mode,
  onSignOut,
  onRetry,
}: UnauthorizedViewProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyUid() {
    try {
      await navigator.clipboard.writeText(uid);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-[var(--color-canvas)]">
      <div className="w-full max-w-[440px] bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl p-8 sm:p-10 text-center">
        <div className="flex justify-center mb-6">
          <BrandMark size="md" />
        </div>

        <div className="flex justify-center mb-4 text-[var(--color-danger)]">
          <ShieldAlert size={36} strokeWidth={1.7} aria-hidden="true" />
        </div>

        <h1 className="text-2xl font-bold text-[var(--color-ink)] mb-2">
          {mode === 'error' ? 'تعذّر التحقق من الصلاحية' : 'مش مسموح'}
        </h1>

        <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed mb-6">
          {mode === 'error'
            ? 'حدث خطأ أثناء الاتصال بقاعدة البيانات للتحقق من صلاحية الحساب. تأكد من الاتصال وحاول مجدداً.'
            : 'هذا الحساب غير مسجّل ضمن المديرين في كولكشن admins. أضف مستنداً باسم معرّف المستخدم التالي للمتابعة.'}
        </p>

        <div className="text-start py-3.5 px-4 bg-[var(--color-surface-subtle)] rounded-md mb-6 space-y-2">
          {email && (
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-[var(--color-ink-muted)] shrink-0">الحساب</span>
              <span dir="ltr" className="font-mono text-[var(--color-ink)] truncate">
                {email}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[var(--color-ink-muted)] shrink-0">UID</span>
            <div className="flex items-center gap-1.5 min-w-0">
              <span dir="ltr" className="font-mono text-[var(--color-ink)] truncate">
                {uid}
              </span>
              <button
                type="button"
                onClick={handleCopyUid}
                aria-label="نسخ معرّف المستخدم"
                className="p-1 text-[var(--color-ink-secondary)] hover:text-[var(--color-brand)] transition-colors shrink-0"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          {mode === 'error' && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="h-11 px-5 text-sm font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] rounded-md transition-colors whitespace-nowrap"
            >
              إعادة المحاولة
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-line-strong)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors whitespace-nowrap"
          >
            <LogOut size={16} aria-hidden="true" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </div>
    </main>
  );
}
