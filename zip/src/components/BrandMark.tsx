import { Zap } from 'lucide-react';

interface BrandMarkProps {
  inverted?: boolean;
  size?: 'sm' | 'md';
}

export function BrandMark({ inverted = false, size = 'md' }: BrandMarkProps) {
  const boxSize = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';
  const textClass =
    size === 'sm'
      ? 'text-[16px] font-semibold tracking-tight'
      : 'text-[18px] font-semibold tracking-tight';

  return (
    <span className="inline-flex items-center gap-2 shrink-0 whitespace-nowrap">
      <span
        className={`inline-flex items-center justify-center ${boxSize} rounded-lg ${
          inverted
            ? 'bg-light-surface-container-lowest text-light-primary'
            : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        }`}
      >
        <Zap className={iconSize} fill="currentColor" aria-hidden="true" />
      </span>
      <span
        className={`${textClass} ${
          inverted
            ? 'text-light-on-primary'
            : 'text-light-on-surface dark:text-dark-on-surface'
        }`}
      >
        ClearBrief
      </span>
    </span>
  );
}
