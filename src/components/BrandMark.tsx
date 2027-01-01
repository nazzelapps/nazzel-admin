interface BrandMarkProps {
  size?: 'sm' | 'md';
}

export function BrandMark({ size = 'sm' }: BrandMarkProps) {
  const dimension = size === 'md' ? 'w-10 h-10 rounded-lg' : 'w-8 h-8 rounded-md';
  const iconSize = size === 'md' ? 22 : 18;

  return (
    <span
      className={`${dimension} inline-flex items-center justify-center bg-[var(--color-brand)] text-white shrink-0`}
      aria-hidden="true"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 4.5V15.5M12 15.5L7.5 11M12 15.5L16.5 11"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5.5 19H18.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
