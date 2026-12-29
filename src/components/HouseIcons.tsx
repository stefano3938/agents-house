import React from "react";

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Bespoke architectural icon system for Agents House.
 * Unified 24x24 grid, sharp miter joints, geometric roof-and-blueprint grammar.
 * Zero generic icon libraries and zero emojis.
 */
const base = (size = 18) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  "aria-hidden": true as const,
});

export function BrandHouseMark({ className = "", size = 24 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M2 12L12 3L17 7.5V4H20V10.2L22 12" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="miter" />
      <path d="M5 11.5V21H10V15H14V21H19V11.5" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" />
      <rect x="10.5" y="15.5" width="3" height="5.5" fill="var(--brand-red)" />
    </svg>
  );
}

export function IconCabinet({ className = "", size = 18 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="4" y="3" width="16" height="18" stroke="currentColor" strokeWidth="1.9" />
      <line x1="4" y1="9" x2="20" y2="9" stroke="currentColor" strokeWidth="1.7" />
      <line x1="4" y1="15" x2="20" y2="15" stroke="currentColor" strokeWidth="1.7" />
      <rect x="9" y="5.5" width="6" height="1.6" fill="var(--brand-red)" />
      <rect x="9" y="11.5" width="6" height="1.6" fill="currentColor" />
      <rect x="9" y="17.5" width="6" height="1.6" fill="currentColor" />
    </svg>
  );
}

export function IconWardrobe({ className = "", size = 18 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="4" y="3" width="16" height="18" stroke="currentColor" strokeWidth="1.9" />
      <line x1="12" y1="3" x2="12" y2="18" stroke="currentColor" strokeWidth="1.7" />
      <line x1="4" y1="18" x2="20" y2="18" stroke="currentColor" strokeWidth="1.7" />
      <rect x="9.2" y="9.5" width="1.6" height="3.2" fill="var(--brand-red)" />
      <rect x="13.2" y="9.5" width="1.6" height="3.2" fill="var(--brand-red)" />
    </svg>
  );
}

export function IconDelegate({ className = "", size = 18 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="4" width="18" height="16" stroke="currentColor" strokeWidth="1.9" />
      <polyline points="8,9 12,12 8,15" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" />
      <line x1="13.5" y1="15" x2="17.5" y2="15" stroke="var(--brand-red)" strokeWidth="2" />
    </svg>
  );
}

export function IconAgents({ className = "", size = 18 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="6" y="4" width="6" height="6" stroke="currentColor" strokeWidth="1.9" />
      <path d="M3 20V14H15V20" stroke="currentColor" strokeWidth="1.9" />
      <rect x="15" y="6" width="5" height="5" stroke="var(--brand-red)" strokeWidth="1.8" />
      <path d="M15 15H21V20" stroke="var(--brand-red)" strokeWidth="1.8" />
    </svg>
  );
}

export function IconPlug({ className = "", size = 18 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="8" width="7" height="8" stroke="currentColor" strokeWidth="1.9" />
      <rect x="14" y="8" width="7" height="8" stroke="var(--brand-red)" strokeWidth="1.9" />
      <line x1="10" y1="12" x2="14" y2="12" stroke="currentColor" strokeWidth="2" />
      <line x1="6.5" y1="4" x2="6.5" y2="8" stroke="currentColor" strokeWidth="1.9" />
      <line x1="17.5" y1="16" x2="17.5" y2="20" stroke="var(--brand-red)" strokeWidth="1.9" />
    </svg>
  );
}

export function IconShield({ className = "", size = 18 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <polygon points="12,3 20,6 20,13.5 12,21 4,13.5 4,6" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="miter" />
      <polyline points="8.5,12 11,14.5 15.8,9.5" stroke="var(--brand-red)" strokeWidth="2.1" strokeLinejoin="miter" />
    </svg>
  );
}

export function IconChain({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="4" width="6" height="6" stroke="currentColor" strokeWidth="1.9" />
      <rect x="15" y="14" width="6" height="6" stroke="currentColor" strokeWidth="1.9" />
      <path d="M9 7H14V17H15" stroke="var(--brand-red)" strokeWidth="1.9" />
    </svg>
  );
}

export function IconPlus({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" strokeWidth="2.2" />
      <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

export function IconTrash({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <line x1="4" y1="6" x2="20" y2="6" stroke="currentColor" strokeWidth="2" />
      <rect x="9" y="3" width="6" height="3" stroke="currentColor" strokeWidth="1.8" />
      <rect x="6" y="6" width="12" height="14" stroke="currentColor" strokeWidth="1.9" />
      <line x1="10" y1="10" x2="10" y2="16" stroke="currentColor" strokeWidth="1.8" />
      <line x1="14" y1="10" x2="14" y2="16" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function IconCopy({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="8" y="8" width="12" height="12" stroke="currentColor" strokeWidth="1.9" />
      <path d="M16 8V4H4V16H8" stroke="currentColor" strokeWidth="1.9" />
    </svg>
  );
}

export function IconUpload({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 16V20H20V16" stroke="currentColor" strokeWidth="1.9" />
      <line x1="12" y1="15" x2="12" y2="5" stroke="currentColor" strokeWidth="2" />
      <polyline points="7.5,9.5 12,5 16.5,9.5" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" />
    </svg>
  );
}

export function IconDownload({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 16V20H20V16" stroke="currentColor" strokeWidth="1.9" />
      <line x1="12" y1="4" x2="12" y2="14" stroke="currentColor" strokeWidth="2" />
      <polyline points="7.5,9.5 12,14 16.5,9.5" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" />
    </svg>
  );
}

export function IconLink({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="9" width="8" height="6" stroke="currentColor" strokeWidth="1.9" />
      <rect x="13" y="9" width="8" height="6" stroke="currentColor" strokeWidth="1.9" />
      <line x1="9" y1="12" x2="15" y2="12" stroke="var(--brand-red)" strokeWidth="2" />
    </svg>
  );
}

export function IconPin({ pinned = false, className = "", size = 15 }: IconProps & { pinned?: boolean }) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="7" y="4" width="10" height="7" fill={pinned ? "var(--brand-red)" : "none"} stroke="currentColor" strokeWidth="1.9" />
      <line x1="12" y1="11" x2="12" y2="20" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function IconClose({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <line x1="5" y1="5" x2="19" y2="19" stroke="currentColor" strokeWidth="2.2" />
      <line x1="19" y1="5" x2="5" y2="19" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

export function IconCheck({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <polyline points="4,12 9.5,17.5 20,6.5" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="miter" />
    </svg>
  );
}

export function IconPause({ paused = false, className = "", size = 15 }: IconProps & { paused?: boolean }) {
  return paused ? (
    <svg {...base(size)} className={className}>
      <polygon points="7,5 19,12 7,19" fill="currentColor" />
    </svg>
  ) : (
    <svg {...base(size)} className={className}>
      <rect x="6" y="5" width="4" height="14" fill="currentColor" />
      <rect x="14" y="5" width="4" height="14" fill="currentColor" />
    </svg>
  );
}

export function IconAlert({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <polygon points="12,3 22,20 2,20" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" />
      <line x1="12" y1="9" x2="12" y2="14" stroke="var(--brand-red)" strokeWidth="2.2" />
      <rect x="11" y="16" width="2" height="2" fill="var(--brand-red)" />
    </svg>
  );
}

export function IconLogout({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M10 4H4V20H10" stroke="currentColor" strokeWidth="1.9" />
      <line x1="9" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="2" />
      <polyline points="15.5,7.5 20,12 15.5,16.5" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" />
    </svg>
  );
}

export function IconWizard({ className = "", size = 16 }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="4" y="4" width="6" height="6" stroke="currentColor" strokeWidth="1.9" />
      <rect x="14" y="4" width="6" height="6" stroke="var(--brand-red)" strokeWidth="1.9" />
      <rect x="4" y="14" width="6" height="6" stroke="currentColor" strokeWidth="1.9" />
      <rect x="14" y="14" width="6" height="6" stroke="currentColor" strokeWidth="1.9" />
    </svg>
  );
}