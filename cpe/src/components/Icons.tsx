import type { SVGProps } from "react";

const base = (props: SVGProps<SVGSVGElement>) => ({
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  "aria-hidden": true,
  ...props,
});

export const Play = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none" />
  </svg>
);
export const Pause = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" fill="currentColor" stroke="none" />
  </svg>
);
export const Back = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" strokeLinecap="square" />
    <text x="12" y="15.2" textAnchor="middle" fontSize="9" fill="currentColor" stroke="none" fontFamily="var(--font-mono)">15</text>
  </svg>
);
export const Forward = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" strokeLinecap="square" />
    <text x="12" y="15.2" textAnchor="middle" fontSize="9" fill="currentColor" stroke="none" fontFamily="var(--font-mono)">15</text>
  </svg>
);
export const Check = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M4 12.5l5 5L20 6" strokeWidth={2.5} strokeLinecap="square" />
  </svg>
);
export const Arrow = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M4 12h15M13 6l6 6-6 6" strokeLinecap="square" />
  </svg>
);
export const Search = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5L21 21" strokeLinecap="square" />
  </svg>
);
export const Lock = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <rect x="5" y="11" width="14" height="10" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);
export const Plus = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" strokeLinecap="square" />
  </svg>
);
export const Close = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="square" />
  </svg>
);
export const Download = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" strokeLinecap="square" />
  </svg>
);
export const Home = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M4 10.5L12 4l8 6.5V20h-5.5v-6h-5v6H4z" strokeLinejoin="round" />
  </svg>
);
export const Ledger = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <rect x="4" y="3.5" width="16" height="17" />
    <path d="M12 3.5v17M4 8h16M7 12h2.5M14.5 12H17M7 15.5h2.5M14.5 15.5H17" />
  </svg>
);
export const Copy = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <rect x="8.5" y="8.5" width="11" height="11" />
    <path d="M15.5 8.5v-4h-11v11h4" />
  </svg>
);
export const Bookmark = ({ filled = false, ...p }: SVGProps<SVGSVGElement> & { filled?: boolean }) => (
  <svg {...base(p)}>
    <path d="M6 3.5h12V21l-6-4.5L6 21z" strokeLinejoin="round" fill={filled ? "currentColor" : "none"} />
  </svg>
);
export const Share = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12.5V20.5h14V12.5" strokeLinecap="square" />
  </svg>
);
export const Star = ({ filled = false, ...p }: SVGProps<SVGSVGElement> & { filled?: boolean }) => (
  <svg {...base(p)}>
    <path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" strokeLinejoin="round" fill={filled ? "currentColor" : "none"} />
  </svg>
);
export const Person = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
  </svg>
);
export const Mail = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <rect x="3.5" y="5.5" width="17" height="13" />
    <path d="M3.5 6l8.5 7 8.5-7" />
  </svg>
);
export const Doc = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M6 3.5h8.5L18.5 7.5V20.5H6z" strokeLinejoin="round" />
    <path d="M14 3.5v4.5h4.5M9 12h6M9 15.5h6" />
  </svg>
);
export const Badge = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <rect x="4" y="5" width="16" height="14" />
    <circle cx="9.5" cy="11" r="2.2" />
    <path d="M6.5 16a3 3 0 0 1 6 0M14.5 10H17M14.5 13.5H17" />
  </svg>
);
export const Cog = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" strokeLinecap="square" />
  </svg>
);
export const Chevron = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M9.5 6l6 6-6 6" strokeLinecap="square" />
  </svg>
);
export const External = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9" strokeLinecap="square" />
  </svg>
);
