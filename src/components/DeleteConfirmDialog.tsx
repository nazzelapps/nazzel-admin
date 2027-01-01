import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import type { NazzelApp } from '../types/app';

interface DeleteConfirmDialogProps {
  app: NazzelApp | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmDialog({
  app,
  deleting,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  useEffect(() => {
    if (!app) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !deleting) {
        onCancel();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [app, deleting, onCancel]);

  if (!app) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1714]/45 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !deleting) onCancel();
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-desc"
        className="w-full max-w-md bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl p-6"
      >
        <h2 id="delete-dialog-title" className="text-lg font-bold text-[var(--color-ink)] mb-2">
          حذف التطبيق؟
        </h2>
        <p
          id="delete-dialog-desc"
          className="text-sm text-[var(--color-ink-secondary)] leading-relaxed mb-6"
        >
          سيتم حذف <strong className="text-[var(--color-ink)]">{app.nameAr || app.nameEn}</strong>{' '}
          نهائياً من كولكشن apps ولا يمكن التراجع عن هذه الخطوة.
        </p>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="h-10 px-4 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-line-strong)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="h-10 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[var(--color-danger)] hover:bg-[var(--color-danger-hover)] rounded-md transition-colors disabled:opacity-70 whitespace-nowrap"
          >
            {deleting && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
            <span>{deleting ? 'جارٍ الحذف...' : 'حذف نهائي'}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
