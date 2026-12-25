import React from 'react';

interface JpsEmblemProps {
  className?: string;
}

export function JpsEmblem({ className = 'w-9 h-9' }: JpsEmblemProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="jpsShieldBg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e40af" />
          <stop offset="55%" stopColor="#0f2757" />
          <stop offset="100%" stopColor="#07142e" />
        </linearGradient>
        <linearGradient id="jpsGoldRim" x1="12" y1="4" x2="52" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f4c663" />
          <stop offset="100%" stopColor="#b8841b" />
        </linearGradient>
      </defs>
      {/* Outer Crest Shield */}
      <path
        d="M32 4L54 12V30C54 44.2 44.2 54.4 32 60C19.8 54.4 10 44.2 10 30V12L32 4Z"
        fill="url(#jpsShieldBg)"
        stroke="url(#jpsGoldRim)"
        strokeWidth="2.6"
      />
      {/* Inner Orbital Arc */}
      <path
        d="M17 20C21.2 15.6 26.4 13.4 32 13.4C37.6 13.4 42.8 15.6 47 20"
        stroke="#38bdf8"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Rising Torch / Flame of Knowledge */}
      <path
        d="M32 16C34.8 19.6 36.2 22.4 35.4 25.4C34.7 28 33.4 29.4 32 30.2C30.6 29.4 29.3 28 28.6 25.4C27.8 22.4 29.2 19.6 32 16Z"
        fill="#f4c663"
      />
      <path
        d="M32 20.5C33.4 22.6 33.9 24.4 33.4 26.1C33.1 27.1 32.6 27.8 32 28.2C31.4 27.8 30.9 27.1 30.6 26.1C30.1 24.4 30.6 22.6 32 20.5Z"
        fill="#fff8dc"
      />
      {/* Open Book */}
      <path
        d="M18 35.5C22.4 33.2 27.2 33.2 32 36C36.8 33.2 41.6 33.2 46 35.5V43.5C41.6 41.4 36.8 41.5 32 44.2C27.2 41.5 22.4 41.4 18 43.5V35.5Z"
        fill="#e0f2fe"
        stroke="#1e3a8a"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M32 36V44.2" stroke="#1e3a8a" strokeWidth="1.3" />
      {/* Base Monogram */}
      <text
        x="32"
        y="53"
        textAnchor="middle"
        fill="#fde68a"
        fontSize="7.5"
        fontWeight="700"
        fontFamily="Outfit, sans-serif"
        letterSpacing="1.2"
      >
        JPS
      </text>
    </svg>
  );
}
