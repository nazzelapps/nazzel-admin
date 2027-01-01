import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled UI Error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center p-6 bg-[var(--color-canvas)]">
          <div className="w-full max-w-md bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg p-8 text-center">
            <h1 className="text-xl font-bold text-[var(--color-ink)] mb-2">
              حدث خطأ أثناء عرض اللوحة
            </h1>
            <p className="text-sm text-[var(--color-ink-secondary)] mb-6 leading-relaxed">
              حاول إعادة تحميل الصفحة. إذا استمرت المشكلة فتأكد من إعدادات وصلاحيات Firebase.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] rounded-md transition-colors"
            >
              إعادة التحميل
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
