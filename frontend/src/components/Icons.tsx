interface IconProps {
  className?: string;
}

export function FlagIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d="M6 3v18" stroke="var(--color-flag)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6.8 3.5L19.5 8.5L6.8 13.8V3.5Z" fill="var(--color-flag)" />
    </svg>
  );
}

export function StopwatchIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="9.5" y="2" width="5" height="2.4" rx="1" fill="#fbbc04" />
      <circle cx="12" cy="13.5" r="8.2" fill="#fbbc04" />
      <circle cx="12" cy="13.5" r="5.8" fill="#ffffff" />
      <path
        d="M12 13.5V9.8M12 13.5L14.8 11.4"
        stroke="#4a752c"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MineIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="5.5" fill="#1f2937" />
      <path
        d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"
        stroke="#1f2937"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="10.2" cy="10.2" r="1.4" fill="#ffffff" opacity="0.7" />
    </svg>
  );
}

export function ResetIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M20 12a8 8 0 1 1-2.34-5.66L20 8.7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 3.5v5.2h-5.2"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
