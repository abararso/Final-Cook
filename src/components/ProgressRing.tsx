import React from 'react';

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  accentColor?: string;
  label?: string;
  sublabel?: string;
  lightText?: boolean;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  percent,
  size = 88,
  strokeWidth = 8,
  trackColor,
  accentColor = '#E89B0C',
  label,
  sublabel,
  lightText = false,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor ?? 'currentColor'}
          strokeWidth={strokeWidth}
          className={trackColor ? '' : 'text-[#E4E7EE] dark:text-[#24304A]'}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={accentColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`font-mono-num text-lg font-bold leading-none ${
            lightText ? 'text-white' : 'text-[#13203B] dark:text-[#EDF0F7]'
          }`}
        >
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span
            className={`mt-1 text-[10px] leading-none ${
              lightText ? 'text-white/75' : 'text-[#5C667A] dark:text-[#93A0B8]'
            }`}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};
