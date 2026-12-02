/**
 * Bespoke ZOPLI Custom SVG Icon Suite
 * Hand-crafted rounded geometric two-tone icons matching ZOPLI's signature
 * tangerine orange (#FF6B00), sky blue (#38BDF8 / #BAE6FD), and crisp ink (#0F172A).
 * Zero system emojis or generic icon packs anywhere in the storefront.
 */

export function ZopliSparkIcon({ size = 18, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5C12.8 7.5 16.5 11.2 21.5 12C16.5 12.8 12.8 16.5 12 21.5C11.2 16.5 7.5 12.8 2.5 12C7.5 11.2 11.2 7.5 12 2.5Z"
        fill="#FF6B00"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.2" fill="#FF6B00" />
    </svg>
  );
}

export function ZopliFlameIcon({ size = 17, active = false, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12.4 2.6C12.4 2.6 17.5 6.4 17.5 12.2C17.5 15.8 15 19.2 11.8 19.8C8.3 20.4 5.8 17.5 5.8 14C5.8 11.6 7 9.6 8.3 8.3C8.5 10.2 9.7 11.1 9.7 11.1C9.5 7.6 12.4 2.6 12.4 2.6Z"
        fill={active ? "currentColor" : "#FF6B00"}
        fillOpacity={active ? "0.28" : "0.22"}
        stroke={active ? "currentColor" : "#FF6B00"}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.9 19.8C13.7 19.8 14.8 18.2 14.8 16.5C14.8 14.9 13.4 13.5 12.1 12.7C11.1 14 10.1 15 10.1 16.6C10.1 18.4 10.8 19.8 11.9 19.8Z"
        fill={active ? "currentColor" : "#FF6B00"}
      />
    </svg>
  );
}

export function ZopliUmbrellaIcon({ size = 17, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 12.5C4.2 7.5 7.8 4.5 12 4.5C16.2 4.5 19.8 7.5 20.5 12.5H3.5Z"
        fill="#38BDF8"
        fillOpacity="0.28"
        stroke="#0284C7"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M12 4.5V2.8M12 12.5V18.2C12 19.6 10.9 20.7 9.5 20.7C8.4 20.7 7.6 20 7.4 19"
        stroke="#0284C7"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ZopliStarIcon({ size = 15, filled = true, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.1L14.7 8.6L20.8 9.5L16.4 13.8L17.4 19.8L12 16.9L6.6 19.8L7.6 13.8L3.2 9.5L9.3 8.6L12 3.1Z"
        fill={filled ? "#FF6B00" : "none"}
        stroke="#FF6B00"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ZopliClockIcon({ size = 17, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.8" fill="#FFF4EC" stroke="#FF6B00" strokeWidth="1.9" />
      <path d="M12 7.4V12.2L15.2 14" stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ZopliBookmarkIcon({ size = 16, saved = false, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.5 4.2C6.5 3.5 7 3 7.7 3H16.3C17 3 17.5 3.5 17.5 4.2V20.5L12 16.6L6.5 20.5V4.2Z"
        fill={saved ? "#0284C7" : "none"}
        fillOpacity={saved ? "0.24" : "0"}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ZopliShareIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="17.5" cy="5.5" r="2.6" fill="#38BDF8" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="6.5" cy="12" r="2.6" fill="#FF6B00" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.5" cy="18.5" r="2.6" fill="#38BDF8" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.8 10.6L15.1 6.9M8.8 13.4L15.1 17.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ZopliArrowRightIcon({ size = 17, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 12H19M19 12L13.5 6.5M19 12L13.5 17.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ZopliArrowUpRightIcon({ size = 18, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M7 17L17 7M17 7H8.8M17 7V15.2"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ZopliCheckBadgeIcon({ size = 18, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.8L14.6 4.4L17.6 4.6L18.8 7.4L21 9.5L20.4 12.5L21 15.5L18.8 17.6L17.6 20.4L14.6 20.6L12 22.2L9.4 20.6L6.4 20.4L5.2 17.6L3 15.5L3.6 12.5L3 9.5L5.2 7.4L6.4 4.6L9.4 4.4L12 2.8Z"
        fill="#BAE6FD"
        fillOpacity="0.6"
        stroke="#0284C7"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M8.7 12.6L10.9 14.8L15.6 9.8" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ZopliBoxIcon({ size = 18, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.2L20 7.6V16.4L12 20.8L4 16.4V7.6L12 3.2Z"
        fill="#FF6B00"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M4 7.6L12 12L20 7.6M12 12V20.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ZopliTrendDownIcon({ size = 18, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 7.5L9.5 13.5L13.5 9.5L20.5 16.5"
        stroke="#FF6B00"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M15.2 16.5H20.5V11.2" stroke="#FF6B00" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ZopliTagIcon({ size = 18, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.8 11.4V4.8C3.8 4.2 4.2 3.8 4.8 3.8H11.4L20.4 12.8C21 13.4 21 14.3 20.4 14.9L14.9 20.4C14.3 21 13.4 21 12.8 20.4L3.8 11.4Z"
        fill="#FF6B00"
        fillOpacity="0.18"
        stroke="#FF6B00"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="8.3" cy="8.3" r="1.4" fill="#0F172A" />
    </svg>
  );
}

export function ZopliBookIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 5.5C4 4.7 4.7 4 5.5 4H10.5C11.3 4 12 4.7 12 5.5V19.5C12 18.7 11.3 18 10.5 18H5.5C4.7 18 4 17.3 4 16.5V5.5Z"
        fill="#38BDF8"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M20 5.5C20 4.7 19.3 4 18.5 4H13.5C12.7 4 12 4.7 12 5.5V19.5C12 18.7 12.7 18 13.5 18H18.5C19.3 18 20 17.3 20 16.5V5.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ZopliUserIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="8.2" r="3.6" fill="#FF6B00" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M4.8 19.8C5.8 16.2 8.6 14.4 12 14.4C15.4 14.4 18.2 16.2 19.2 19.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ZopliBagIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5.2 8.5H18.8L19.8 19.2C19.9 20.2 19.1 21 18.1 21H5.9C4.9 21 4.1 20.2 4.2 19.2L5.2 8.5Z"
        fill="#38BDF8"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M8.8 8.5V6.8C8.8 5 10.2 3.5 12 3.5C13.8 3.5 15.2 5 15.2 6.8V8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ZopliCrownIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 17.5L5.2 7.5L9.8 11.4L12 5.8L14.2 11.4L18.8 7.5L20.5 17.5H3.5Z"
        fill="#FF6B00"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M4.5 20H19.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ZopliThumbDownIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M7 14V4.8C7 4.2 7.4 3.8 8 3.8H16.2C17.4 3.8 18.4 4.6 18.6 5.8L19.6 11.4C19.8 12.8 18.8 14 17.4 14H13.5L14.3 17.7C14.5 18.8 13.7 19.8 12.6 19.8C12 19.8 11.4 19.4 11.1 18.9L7 14ZM7 14H4.5C3.9 14 3.5 13.6 3.5 13V5.2C3.5 4.6 3.9 4.2 4.5 4.2H7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ZopliCopyIcon({ size = 14, copied = false, className = "" }) {
  if (copied) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M5 12.5L9.5 17L19 7.5" stroke="#047857" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
      <path d="M15 9V6.5C15 5.1 13.9 4 12.5 4H6.5C5.1 4 4 5.1 4 6.5V12.5C4 13.9 5.1 15 6.5 15H9" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function ZopliShieldIcon({ size = 18, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3L19.5 6.2V11.8C19.5 16.5 16.3 19.9 12 21.3C7.7 19.9 4.5 16.5 4.5 11.8V6.2L12 3Z"
        fill="#BAE6FD"
        fillOpacity="0.45"
        stroke="#0284C7"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M8.8 12.2L11 14.4L15.4 9.8" stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ZopliBoltIcon({ size = 17, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M13.2 2.8L5.2 13.2H11.6L10.8 21.2L18.8 10.8H12.4L13.2 2.8Z"
        fill="#FF6B00"
        fillOpacity="0.22"
        stroke="#FF6B00"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ZopliPlusMinusIcon({ open = false, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12H19" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path
        d="M12 5V19"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        style={{
          transformOrigin: "12px 12px",
          transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease",
          transform: open ? "rotate(90deg) scaleY(0)" : "rotate(0deg) scaleY(1)",
          opacity: open ? 0 : 1,
        }}
      />
    </svg>
  );
}

export function ZopliSlidersIcon({ size = 17, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 7H20M4 12H20M4 17H20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="9" cy="7" r="2.3" fill="#FF6B00" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="15" cy="12" r="2.3" fill="#0284C7" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="11" cy="17" r="2.3" fill="#FF6B00" stroke="#ffffff" strokeWidth="1.2" />
    </svg>
  );
}

export function ZopliBotIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="7" width="16" height="12" rx="4" fill="#38BDF8" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 3.5V7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="9.3" cy="13" r="1.4" fill="#FF6B00" />
      <circle cx="14.7" cy="13" r="1.4" fill="#FF6B00" />
    </svg>
  );
}

export function ZopliDollarIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#FF6B00" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 6.8V17.2M14.7 9.4C14.7 8.3 13.5 7.7 12 7.7C10.5 7.7 9.4 8.3 9.4 9.5C9.4 10.9 10.8 11.4 12 11.8C13.3 12.2 14.8 12.7 14.8 14.3C14.8 15.6 13.5 16.3 12 16.3C10.4 16.3 9.2 15.6 9.2 14.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function ZopliInboxIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 13.5L6.3 5.8C6.6 4.7 7.5 4 8.6 4H15.4C16.5 4 17.4 4.7 17.7 5.8L19.5 13.5V17.5C19.5 18.9 18.4 20 17 20H7C5.6 20 4.5 18.9 4.5 17.5V13.5Z"
        fill="#38BDF8"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M4.5 13.5H8.5L9.8 15.8H14.2L15.5 13.5H19.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function ZopliRefreshIcon({ size = 15, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M19.5 8.5A7.8 7.8 0 0 0 6.2 6.8L4.5 8.5M4.5 4.2V8.5H8.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 15.5A7.8 7.8 0 0 0 17.8 17.2L19.5 15.5M19.5 19.8V15.5H15.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ZopliLockIcon({ size = 17, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="10" rx="3" fill="#FF6B00" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.5 10.5V7.5C8.5 5.6 10.1 4 12 4C13.9 4 15.5 5.6 15.5 7.5V10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ZopliCloseIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

export function ZopliCardIcon({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.2" y="5.5" width="17.6" height="13" rx="3" fill="#FF6B00" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.2 10H20.8M7 14.8H11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ZopliGoogleIcon({ size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.3-1 2.4-2.1 3.1v2.6h3.4c2-1.8 3-4.5 3-7.6z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.8 0 5.1-.9 6.8-2.5l-3.4-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.8v2.7C4.5 19.8 8 22 12 22z"
      />
      <path
        fill="#FBBC05"
        d="M6.3 13.7c-.2-.6-.3-1.2-.3-1.7s.1-1.1.3-1.7V7.6H2.8C2.1 9 1.7 10.5 1.7 12s.4 3 1.1 4.4l3.5-2.7z"
      />
      <path
        fill="#EA4335"
        d="M12 6.1c1.5 0 2.9.5 3.9 1.5l2.9-2.9C17.1 3.1 14.8 2 12 2 8 2 4.5 4.2 2.8 7.6l3.5 2.7c.8-2.4 3.1-4.2 5.7-4.2z"
      />
    </svg>
  );
}
