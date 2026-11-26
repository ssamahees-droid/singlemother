import React from 'react';
import { BrandEmblem } from './BrandMark';

export const AVATAR_PRESETS = [
  { id: 'berry_sprout', labelAr: 'توتي دافئ', labelEn: 'Deep Berry', bg: '#633B52', fg: '#F8F3EF' },
  { id: 'terracotta_arc', labelAr: 'تيراكوتا', labelEn: 'Terracotta', bg: '#C9826B', fg: '#F8F3EF' },
  { id: 'sage_leaf', labelAr: 'أخضر هادئ', labelEn: 'Sage Green', bg: '#879783', fg: '#F8F3EF' },
  { id: 'rose_halo', labelAr: 'وردي ناعم', labelEn: 'Dusty Rose', bg: '#EAD8DC', fg: '#633B52' },
] as const;

export const ProfileAvatar: React.FC<{
  displayName?: string;
  preset?: string;
  localPhotoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}> = ({ displayName = 'M', preset = 'berry_sprout', localPhotoUrl, size = 'md' }) => {
  const dims = size === 'lg' ? 'w-16 h-16 text-lg' : size === 'sm' ? 'w-9 h-9 text-xs' : 'w-12 h-12 text-sm';

  if (localPhotoUrl) {
    return (
      <img
        src={localPhotoUrl}
        alt={displayName}
        className={`${dims} rounded-full object-cover border-2 border-[#EAD8DC] dark:border-[#3A323B] shrink-0`}
      />
    );
  }

  const chosen = AVATAR_PRESETS.find((p) => p.id === preset) || AVATAR_PRESETS[0];
  const initial = displayName.trim().charAt(0).toUpperCase() || 'S';

  return (
    <div
      className={`${dims} rounded-full flex items-center justify-center font-bold border border-[#EAD8DC]/70 shrink-0 relative overflow-hidden`}
      style={{ backgroundColor: chosen.bg, color: chosen.fg }}
      aria-hidden="true"
    >
      {preset === 'berry_sprout' ? (
        <BrandEmblem size={size === 'lg' ? 34 : size === 'sm' ? 20 : 26} surface="berry" />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
};
