import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function LogoMark(props: P) {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" {...props}>
      <rect x="2" y="2" width="11" height="11" rx="2" fill="#2541E6" />
      <rect x="15" y="2" width="11" height="11" rx="2" fill="#1B1B1F" />
      <rect x="2" y="15" width="11" height="11" rx="2" fill="#1B1B1F" />
      <rect x="15" y="15" width="11" height="11" rx="2" fill="#F26B1D" />
    </svg>
  );
}

export const SearchIcon = (p: P) => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

export const PlusIcon = (p: P) => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...stroke} {...p}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const DocIcon = (p: P) => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...stroke} {...p}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h6" />
  </svg>
);

export const ChevronLeft = (p: P) => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...stroke} {...p}>
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

export const ChevronRight = (p: P) => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...stroke} {...p}>
    <path d="M9 18l6-6-6-6" />
  </svg>
);

export const GridIcon = (p: P) => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
);

export const WalletIcon = (p: P) => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} {...p}>
    <rect x="3" y="6" width="18" height="14" rx="2" />
    <path d="M16 13h2M3 10h18M7 6V4h10v2" />
  </svg>
);

export const PlusCircleIcon = (p: P) => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);

export const ClockIcon = (p: P) => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const CloseIcon = (p: P) => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
