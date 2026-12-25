import React from 'react';

interface BrandEmblemProps {
  className?: string;
  size?: number;
}

export const BrandEmblem: React.FC<BrandEmblemProps> = ({ className = '', size = 34 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ms-prism-cyan" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="52%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
        <linearGradient id="ms-prism-inner" x1="10" y1="30" x2="30" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <path
        d="M20 3.5L34.5 11.75V28.25L20 36.5L5.5 28.25V11.75L20 3.5Z"
        fill="rgba(10, 15, 29, 0.9)"
        stroke="url(#ms-prism-cyan)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 25V15L20 20.5L27.5 15V25"
        stroke="url(#ms-prism-inner)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 3.5V12M5.5 11.75L12.5 15.8M34.5 11.75L27.5 15.8"
        stroke="url(#ms-prism-cyan)"
        strokeWidth="1.2"
        strokeOpacity="0.6"
        strokeLinecap="round"
      />
    </svg>
  );
};
