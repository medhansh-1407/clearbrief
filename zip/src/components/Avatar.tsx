import { useState } from 'react';
import { getAvatarName, getAvatarSrc } from '../data/seed';
import type { AvatarKey } from '../types';

interface AvatarProps {
  avatarKey: AvatarKey;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
  ring?: boolean;
}

export function Avatar({ avatarKey, name, size = 'md', ring = false }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const src = getAvatarSrc(avatarKey);
  const label = name || getAvatarName(avatarKey);
  const initials = label
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const sizeClass =
    size === 'sm' ? 'w-6 h-6 text-[10px]' : size === 'lg' ? 'w-10 h-10 text-sm' : 'w-8 h-8 text-xs';
  const ringClass = ring
    ? 'ring-2 ring-light-surface-container-lowest dark:ring-dark-surface-container-low'
    : '';

  if (!src || failed) {
    return (
      <span
        title={label}
        aria-label={label}
        className={`inline-flex items-center justify-center rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-semibold shrink-0 select-none ${sizeClass} ${ringClass}`}
      >
        {initials || 'CB'}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={label}
      title={label}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`rounded-full object-cover shrink-0 bg-light-surface-container-high dark:bg-dark-surface-container-high ${sizeClass} ${ringClass}`}
    />
  );
}
