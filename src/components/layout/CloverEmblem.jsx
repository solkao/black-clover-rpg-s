import React from 'react';

export default function CloverEmblem({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="cloverGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F0C75E" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="46" stroke="url(#cloverGold)" strokeWidth="2.5" strokeOpacity="0.5" />
      <path d="M50 48 C38 30, 38 14, 50 14 C62 14, 62 30, 50 48 Z" fill="url(#cloverGold)" />
      <path d="M52 50 C70 38, 86 38, 86 50 C86 62, 70 62, 52 50 Z" fill="url(#cloverGold)" />
      <path d="M48 50 C30 38, 14 38, 14 50 C14 62, 30 62, 48 50 Z" fill="url(#cloverGold)" />
      <path d="M50 52 C47 68, 45 80, 50 88 C55 80, 53 68, 50 52 Z" fill="#D4AF37" />
    </svg>
  );
}
