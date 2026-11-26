import React from 'react';

export type BrandSurface = 'ivory' | 'berry' | 'charcoal' | 'monochrome';

interface BrandEmblemProps {
  size?: number;
  surface?: BrandSurface;
  adaptiveDark?: boolean;
  className?: string;
}

export const BrandEmblem: React.FC<BrandEmblemProps> = ({
  size = 48,
  surface = 'ivory',
  adaptiveDark = false,
  className = '',
}) => {
  const primaryArc =
    surface === 'berry' || surface === 'charcoal'
      ? '#F8F3EF'
      : surface === 'monochrome'
      ? '#343139'
      : '#633B52';

  const secondaryArc =
    surface === 'monochrome'
      ? '#343139'
      : '#C9826B';

  const sproutLeafLeft =
    surface === 'monochrome'
      ? '#343139'
      : '#879783';

  const sproutLeafRight =
    surface === 'berry' || surface === 'charcoal'
      ? '#EAD8DC'
      : surface === 'monochrome'
      ? '#343139'
      : '#633B52';

  const stemStroke =
    surface === 'berry' || surface === 'charcoal'
      ? '#F8F3EF'
      : '#343139';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="SINGLE MOTHER emblem"
    >
      {/* Left/bottom protective organic arc */}
      <path
        d="M54 16C31.5 19.5 16 39 16 62C16 86 35 104 59 104C68.5 104 77.5 101 84.5 95.5"
        stroke={primaryArc}
        className={adaptiveDark ? 'dark:stroke-[#F8F3EF]' : undefined}
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      {/* Right/upper counterpart organic arc forming an open protective circle */}
      <path
        d="M68 102.5C90 98 104 78.5 104 56.5C104 35.5 88.5 18.5 67 15.5"
        stroke={secondaryArc}
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      {/* Growing central botanical sprout */}
      <path
        d="M60 80V49"
        stroke={stemStroke}
        className={adaptiveDark ? 'dark:stroke-[#F8F3EF]' : undefined}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M60 63C50.5 62 45 54.5 46 46C55 46.5 59.5 53 60 63Z"
        fill={sproutLeafLeft}
      />
      <path
        d="M60 56.5C60.5 46 66.5 39 76.5 39C77 48.5 70.5 55.5 60 56.5Z"
        fill={sproutLeafRight}
        className={adaptiveDark ? 'dark:fill-[#EAD8DC]' : undefined}
      />
    </svg>
  );
};

interface LogoLockupProps {
  variant?: 'primary' | 'secondary';
  surface?: 'ivory' | 'berry';
  adaptiveDark?: boolean;
  compact?: boolean;
  className?: string;
}

export const BrandLogoLockup: React.FC<LogoLockupProps> = ({
  variant = 'primary',
  surface = 'ivory',
  adaptiveDark = false,
  compact = false,
  className = '',
}) => {
  const textColor =
    surface === 'berry'
      ? 'text-[#F8F3EF]'
      : adaptiveDark
      ? 'text-[#343139] dark:text-[#F8F3EF]'
      : 'text-[#343139]';

  if (variant === 'secondary') {
    return (
      <div
        dir="ltr"
        className={`inline-flex items-center ${compact ? 'gap-2.5' : 'gap-3.5'} select-none ${className}`}
      >
        <BrandEmblem
          size={compact ? 30 : 38}
          surface={surface}
          adaptiveDark={adaptiveDark}
          className="shrink-0"
        />
        <span
          className={`${
            compact ? 'text-xs sm:text-sm tracking-[0.18em]' : 'text-sm sm:text-base tracking-[0.2em]'
          } font-semibold uppercase whitespace-nowrap ${textColor}`}
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          SINGLE MOTHER
        </span>
      </div>
    );
  }

  return (
    <div
      dir="ltr"
      className={`inline-flex flex-col items-center gap-5 select-none ${className}`}
    >
      <BrandEmblem size={84} surface={surface} adaptiveDark={adaptiveDark} />
      <span
        className={`text-xl sm:text-2xl font-semibold tracking-[0.26em] uppercase whitespace-nowrap ${textColor}`}
        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
      >
        SINGLE MOTHER
      </span>
    </div>
  );
};

export const BrandPatternSvg: React.FC<{
  bg?: string;
  strokeA?: string;
  strokeB?: string;
  leaf?: string;
  className?: string;
}> = ({
  bg = '#F8F3EF',
  strokeA = '#633B52',
  strokeB = '#C9826B',
  leaf = '#879783',
  className = 'w-full h-full',
}) => {
  const patternId = React.useId();
  return (
    <svg
      className={className}
      viewBox="0 0 360 220"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id={patternId} width="90" height="90" patternUnits="userSpaceOnUse">
          <rect width="90" height="90" fill={bg} />
          <path
            d="M41 16C25 18.5 14 32 14 48C14 64 26 76 42 76"
            stroke={strokeA}
            strokeOpacity="0.24"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M49 74C65 71 76 58 76 42C76 26 64 15 49 14"
            stroke={strokeB}
            strokeOpacity="0.34"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M45 55V37"
            stroke={strokeA}
            strokeOpacity="0.22"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M45 45C39 44.5 36 40 36.5 34.5C41.5 35 44.5 39 45 45Z"
            fill={leaf}
            fillOpacity="0.45"
          />
          <path
            d="M45 41C45.5 35 49 30.5 55 30.5C55.5 36 51.5 40.5 45 41Z"
            fill={strokeB}
            fillOpacity="0.32"
          />
        </pattern>
      </defs>
      <rect width="360" height="220" fill={`url(#${patternId})`} />
    </svg>
  );
};

// Exportable SVG generators for studio download actions
export function buildPrimaryLogoSvgString(surface: 'ivory' | 'berry' = 'ivory'): string {
  const bg = surface === 'berry' ? '#633B52' : '#F8F3EF';
  const arc1 = surface === 'berry' ? '#F8F3EF' : '#633B52';
  const arc2 = '#C9826B';
  const leafL = '#879783';
  const leafR = surface === 'berry' ? '#EAD8DC' : '#633B52';
  const stem = surface === 'berry' ? '#F8F3EF' : '#343139';
  const word = surface === 'berry' ? '#F8F3EF' : '#343139';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="640" height="420" viewBox="0 0 640 420" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="640" height="420" fill="${bg}"/>
  <g transform="translate(230, 70) scale(1.5)">
    <path d="M54 16C31.5 19.5 16 39 16 62C16 86 35 104 59 104C68.5 104 77.5 101 84.5 95.5" stroke="${arc1}" stroke-width="9.5" stroke-linecap="round"/>
    <path d="M68 102.5C90 98 104 78.5 104 56.5C104 35.5 88.5 18.5 67 15.5" stroke="${arc2}" stroke-width="9.5" stroke-linecap="round"/>
    <path d="M60 80V49" stroke="${stem}" stroke-width="5" stroke-linecap="round"/>
    <path d="M60 63C50.5 62 45 54.5 46 46C55 46.5 59.5 53 60 63Z" fill="${leafL}"/>
    <path d="M60 56.5C60.5 46 66.5 39 76.5 39C77 48.5 70.5 55.5 60 56.5Z" fill="${leafR}"/>
  </g>
  <text x="320" y="330" text-anchor="middle" fill="${word}" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="30" font-weight="600" letter-spacing="8">SINGLE MOTHER</text>
</svg>`;
}

export function buildAvatarSvgString(size = 1024, rounded = false): string {
  const rx = rounded ? Math.round(size * 0.22) : 0;
  const scale = size / 120;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${rx}" fill="#633B52"/>
  <g transform="scale(${scale * 0.72}) translate(${120 * 0.195}, ${120 * 0.195})">
    <path d="M54 16C31.5 19.5 16 39 16 62C16 86 35 104 59 104C68.5 104 77.5 101 84.5 95.5" stroke="#F8F3EF" stroke-width="10.5" stroke-linecap="round"/>
    <path d="M68 102.5C90 98 104 78.5 104 56.5C104 35.5 88.5 18.5 67 15.5" stroke="#C9826B" stroke-width="10.5" stroke-linecap="round"/>
    <path d="M60 80V49" stroke="#EAD8DC" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M60 63C50.5 62 45 54.5 46 46C55 46.5 59.5 53 60 63Z" fill="#879783"/>
    <path d="M60 56.5C60.5 46 66.5 39 76.5 39C77 48.5 70.5 55.5 60 56.5Z" fill="#F8F3EF"/>
  </g>
</svg>`;
}

export function buildPatternSvgString(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="720" height="720" viewBox="0 0 720 720" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="sm-pattern" width="90" height="90" patternUnits="userSpaceOnUse">
      <rect width="90" height="90" fill="#F8F3EF"/>
      <path d="M41 16C25 18.5 14 32 14 48C14 64 26 76 42 76" stroke="#633B52" stroke-opacity="0.26" stroke-width="3.5" stroke-linecap="round" fill="none"/>
      <path d="M49 74C65 71 76 58 76 42C76 26 64 15 49 14" stroke="#C9826B" stroke-opacity="0.34" stroke-width="3.5" stroke-linecap="round" fill="none"/>
      <path d="M45 55V37" stroke="#633B52" stroke-opacity="0.22" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M45 45C39 44.5 36 40 36.5 34.5C41.5 35 44.5 39 45 45Z" fill="#879783" fill-opacity="0.45"/>
      <path d="M45 41C45.5 35 49 30.5 55 30.5C55.5 36 51.5 40.5 45 41Z" fill="#C9826B" fill-opacity="0.32"/>
    </pattern>
  </defs>
  <rect width="720" height="720" fill="url(#sm-pattern)"/>
</svg>`;
}

export function triggerSvgDownload(filename: string, svgString: string) {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function triggerPngDownload(filename: string, svgString: string, size: number) {
  const img = new Image();
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG render failed'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, size, size);
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = filename;
    a.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}
