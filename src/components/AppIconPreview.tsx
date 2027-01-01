import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { isRenderableImageSource } from '../utils/appLogic';

interface AppIconPreviewProps {
  src: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}

export function AppIconPreview({ src, alt, size = 'md' }: AppIconPreviewProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeClasses =
    size === 'sm'
      ? 'w-9 h-9 rounded-md'
      : size === 'lg'
        ? 'w-14 h-14 rounded-lg'
        : 'w-10 h-10 rounded-md';

  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18;
  const trimmed = src.trim();
  const canRenderImage = Boolean(trimmed) && isRenderableImageSource(trimmed) && !failed;

  if (canRenderImage) {
    return (
      <img
        src={trimmed}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClasses} object-cover border border-[var(--color-line)] bg-[var(--color-surface-subtle)] shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses} inline-flex items-center justify-center border border-[var(--color-line)] bg-[var(--color-surface-subtle)] text-[var(--color-brand)] shrink-0`}
      aria-label={alt}
    >
      <Package size={iconSize} strokeWidth={1.8} />
    </div>
  );
}
