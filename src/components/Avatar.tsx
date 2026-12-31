import { useState } from 'react';

interface AvatarProps {
  name: string;
  photoURL?: string;
  size?: 'sm' | 'md' | 'lg';
}

const PALETTE = [
  'bg-[#f5b83d] text-[#1d243b]',
  'bg-[#d94b4b] text-[#ffffff]',
  'bg-[#2e7d5f] text-[#ffffff]',
  'bg-[#dceeff] text-[#1d243b]',
  'bg-[#f5c6aa] text-[#1d243b]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getColorClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-lg',
};

export function Avatar({ name, photoURL, size = 'md' }: AvatarProps) {
  const [imgError, setImgError] = useState(false);

  if (photoURL && !imgError) {
    return (
      <img
        src={photoURL}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 border-2 border-[#1d243b]`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} ${getColorClass(name)} rounded-full flex items-center justify-center font-display font-semibold shrink-0 border-2 border-[#1d243b]`}
    >
      {getInitials(name)}
    </div>
  );
}
