import React from 'react';

export const FruitGoLogoMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#ffffff" />
    <path
      d="M33 17c4-6 11-7 12-6-1 6-6 9-12 8Z"
      fill="#15803d"
    />
    <path
      d="M32 22c-10 0-16 7-16 16 0 9 7 15 16 15s16-6 16-15c0-9-6-16-16-16Z"
      fill="#16a34a"
    />
    <path
      d="M25 27c-3 2-5 6-4 11"
      stroke="#bbf7d0"
      strokeWidth="3"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

export const FruitArtwork: React.FC<{
  svgKey: 'banana' | 'apple' | 'dragon' | 'rambutan' | 'pineapple';
  imageUrl?: string;
  alt: string;
  className?: string;
}> = ({ svgKey, imageUrl, alt, className = 'w-full h-36 object-contain' }) => {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        className={className}
      />
    );
  }

  if (svgKey === 'dragon') {
    return (
      <svg viewBox="0 0 160 120" className={className} aria-label={alt}>
        <ellipse cx="80" cy="66" rx="34" ry="40" fill="#db2777" />
        <ellipse cx="80" cy="66" rx="22" ry="29" fill="#fdf2f8" />
        <circle cx="72" cy="56" r="2" fill="#1e293b" />
        <circle cx="86" cy="60" r="2" fill="#1e293b" />
        <circle cx="78" cy="70" r="2" fill="#1e293b" />
        <circle cx="88" cy="76" r="2" fill="#1e293b" />
        <circle cx="70" cy="74" r="2" fill="#1e293b" />
        <path d="M55 38 L42 26 L62 32 Z" fill="#16a34a" />
        <path d="M105 38 L118 26 L98 32 Z" fill="#16a34a" />
        <path d="M80 26 L75 12 L88 26 Z" fill="#22c55e" />
      </svg>
    );
  }

  if (svgKey === 'rambutan') {
    return (
      <svg viewBox="0 0 160 120" className={className} aria-label={alt}>
        <circle cx="70" cy="68" r="28" fill="#b91c1c" />
        <circle cx="96" cy="56" r="24" fill="#dc2626" />
        <path d="M44 58 L32 52 M48 82 L36 88 M72 38 L70 24 M98 30 L104 18 M118 52 L130 48 M114 74 L126 82" stroke="#65a30d" strokeWidth="4" strokeLinecap="round" />
        <circle cx="96" cy="56" r="14" fill="#fef2f2" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 160 120" className={className} aria-label={alt}>
      <path d="M80 14 L70 36 L90 36 Z" fill="#15803d" />
      <path d="M62 20 L74 38 L80 34 Z" fill="#16a34a" />
      <path d="M98 20 L86 38 L80 34 Z" fill="#22c55e" />
      <ellipse cx="80" cy="72" rx="28" ry="34" fill="#eab308" />
      <path d="M60 56 L100 84 M60 84 L100 56" stroke="#ca8a04" strokeWidth="2.5" opacity="0.55" />
    </svg>
  );
};

export const EmptyDocumentIllustration: React.FC<{ className?: string }> = ({
  className = 'w-24 h-24',
}) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
    <path d="M22 44 L25 38 L28 44 L34 47 L28 50 L25 56 L22 50 L16 47 Z" fill="#34d399" />
    <path d="M98 54 L100 49 L102 54 L107 56 L102 58 L100 63 L98 58 L93 56 Z" fill="#34d399" />
    <rect x="34" y="20" width="48" height="66" rx="10" fill="#dbeafe" />
    <path d="M68 20 L82 34 H72 C69.8 34 68 32.2 68 30 V20 Z" fill="#93c5fd" />
    <rect x="44" y="42" width="24" height="5" rx="2.5" fill="#60a5fa" />
    <rect x="44" y="54" width="18" height="5" rx="2.5" fill="#60a5fa" />
    <rect x="44" y="66" width="14" height="5" rx="2.5" fill="#60a5fa" />
    <circle cx="72" cy="68" r="16" fill="#eff6ff" stroke="#3b82f6" strokeWidth="6" />
    <line x1="84" y1="80" x2="96" y2="92" stroke="#2563eb" strokeWidth="7" strokeLinecap="round" />
  </svg>
);

export const DemoUpiQrSvg: React.FC<{ value: string; className?: string }> = ({
  value,
  className = 'w-44 h-44',
}) => {
  // Deterministic visual QR matrix seeded from value string
  const size = 21;
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= size - 7;
    const inBottomLeft = r >= size - 7 && c < 7;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;
    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: React.ReactNode[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const finder = isFinder(r, c);
      let dark = false;
      if (finder !== null) {
        dark = finder;
      } else {
        const bit = ((hash ^ (r * 73 + c * 137)) >>> ((r + c) % 16)) & 1;
        dark = bit === 1;
      }
      if (dark) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={c + 1}
            y={r + 1}
            width={1}
            height={1}
            fill="#0f172a"
          />
        );
      }
    }
  }

  return (
    <svg viewBox={`0 0 ${size + 2} ${size + 2}`} className={className} aria-label="Demo UPI QR Code">
      <rect width={size + 2} height={size + 2} fill="#ffffff" />
      {cells}
    </svg>
  );
};
