import React from "react";

/** Shared vector UI icons for PetPulse (keeps SVG markup out of page logic files). */

export function IconArrowLeft() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 10H4" />
      <path d="M9 5l-5 5 5 5" />
    </svg>
  );
}

export function IconArrowRight() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h12" />
      <path d="M11 5l5 5-5 5" />
    </svg>
  );
}

export function IconChevronDown() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 7.5l5 5 5-5" />
    </svg>
  );
}

export function IconEye({ open }) {
  return open ? (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" />
      <circle cx="10" cy="10" r="2.5" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3l14 14" />
      <path d="M8.5 8.6a2.5 2.5 0 0 0 3 3" />
      <path d="M5.6 5.8C3.5 7.2 2 10 2 10s3 5.5 8 5.5c1.5 0 2.9-.4 4.1-1.1" />
      <path d="M17.2 12.1C17.7 11.2 18 10 18 10s-3-5.5-8-5.5c-.6 0-1.2.1-1.8.2" />
    </svg>
  );
}

export function IconPaw({ size = 18 }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} fill="currentColor" aria-hidden="true">
      <circle cx="6.2" cy="7.2" r="1.7" />
      <circle cx="10" cy="5.4" r="1.7" />
      <circle cx="13.8" cy="7.2" r="1.7" />
      <path d="M10 9.4c-2.5 0-4.4 1.9-4.4 4.1 0 1.3 1 2.2 2.3 2.2.8 0 1.4-.3 2.1-.3s1.3.3 2.1.3c1.3 0 2.3-.9 2.3-2.2 0-2.2-1.9-4.1-4.4-4.1z" />
    </svg>
  );
}

export function IconClinic() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="3.5" width="13" height="13" rx="3.2" />
      <path d="M10 7v6" />
      <path d="M7 10h6" />
    </svg>
  );
}

export function IconAlert() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="10" r="8" />
      <path d="M10 6.5v4.2" />
      <circle cx="10" cy="13.8" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function IconCheck() {
  return (
    <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
    </svg>
  );
}

export function IconCheckCircle() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="10" r="8" />
      <path d="M6.8 10.2l2.2 2.2 4.4-4.8" />
    </svg>
  );
}

export function IconFlip() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10a7 7 0 0 1 12.2-4.6L17 7.2" />
      <path d="M17 3.5v3.7h-3.7" />
      <path d="M17 10a7 7 0 0 1-12.2 4.6L3 12.8" />
      <path d="M3 16.5v-3.7h3.7" />
    </svg>
  );
}

export function IconScan() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6.5V4.5A1.5 1.5 0 0 1 4.5 3h2" />
      <path d="M13.5 3h2A1.5 1.5 0 0 1 17 4.5v2" />
      <path d="M17 13.5v2a1.5 1.5 0 0 1-1.5 1.5h-2" />
      <path d="M6.5 17h-2A1.5 1.5 0 0 1 3 15.5v-2" />
      <path d="M4.5 10h11" />
    </svg>
  );
}

export function IconBell() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2.8a4.8 4.8 0 0 0-4.8 4.8v2.8l-1.3 2a.8.8 0 0 0 .7 1.2h10.8a.8.8 0 0 0 .7-1.2l-1.3-2V7.6A4.8 4.8 0 0 0 10 2.8Z" />
      <path d="M8 16.2a2.2 2.2 0 0 0 4 0" />
    </svg>
  );
}

export function IconSettings() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="7" r="3" />
      <path d="M4.2 16.5a5.8 5.8 0 0 1 11.6 0" />
    </svg>
  );
}

export function IconPlus() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
      <path d="M10 4.5v11" />
      <path d="M4.5 10h11" />
    </svg>
  );
}

export function IconTimeline() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="2.8" width="13" height="14.4" rx="2.4" />
      <path d="M7 7h6" />
      <path d="M7 10.2h6" />
      <path d="M7 13.4h3.8" />
    </svg>
  );
}

export function IconStethoscope() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 3.5v4.2a4 4 0 0 0 8 0V3.5" />
      <path d="M9.5 11.7v2a3 3 0 0 0 6 0v-1.7" />
      <circle cx="15.5" cy="10.2" r="1.6" />
    </svg>
  );
}

export function IconChart() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.2 15.5h13.6" />
      <path d="M4.2 12.2l3.6-3.4 3.2 2.2 4.8-5.2" />
      <circle cx="15.8" cy="5.8" r="1.3" fill="currentColor" />
    </svg>
  );
}

export function IconShield() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2.6l6 2.3v4.8c0 3.7-2.5 6.4-6 7.7-3.5-1.3-6-4-6-7.7V4.9l6-2.3Z" />
      <path d="M10 7.2v5.2" />
      <path d="M7.4 9.8h5.2" />
    </svg>
  );
}

export function IconCapsule() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11.8 4.2a3.6 3.6 0 0 1 5.1 5.1l-6.6 6.6a3.6 3.6 0 0 1-5.1-5.1l6.6-6.6Z" />
      <path d="M8.5 7.5l5 5" />
    </svg>
  );
}

export function IconActivity() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 10.5h3.2l2-5.2 3.4 9.4 2.2-4.2h4.2" />
    </svg>
  );
}

export function IconShare() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="7.5" cy="7.2" r="2.7" />
      <path d="M3 16a4.5 4.5 0 0 1 9 0" />
      <circle cx="14.2" cy="8.2" r="2.1" />
      <path d="M13.5 16a3.4 3.4 0 0 1 3.7-2.5" />
    </svg>
  );
}

export function IconEdit() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13.6 3.8l2.6 2.6-9 9-3.4.8.8-3.4 9-9Z" />
    </svg>
  );
}

export function IconTrash() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.8 5.8h12.4" />
      <path d="M7.5 5.8V4.2a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.6" />
      <path d="M5.6 5.8l.8 10.2a1.4 1.4 0 0 0 1.4 1.2h4.4a1.4 1.4 0 0 0 1.4-1.2l.8-10.2" />
    </svg>
  );
}

export function IconDocument() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 2.8h6.2l3.8 3.8v10.6a1.4 1.4 0 0 1-1.4 1.4H5.5a1.4 1.4 0 0 1-1.4-1.4V4.2a1.4 1.4 0 0 1 1.4-1.4Z" />
      <path d="M11.5 2.8V7h4" />
      <path d="M7.2 10.8h5.6" />
      <path d="M7.2 13.8h3.8" />
    </svg>
  );
}

export function IconDownload() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 3.5v9" />
      <path d="M6 8.8l4 4 4-4" />
      <path d="M4 16.2h12" />
    </svg>
  );
}

export function IconOpen() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11.5 3.5h5v5" />
      <path d="M16.5 3.5L9.5 10.5" />
      <path d="M14.5 11.5v3.6a1.4 1.4 0 0 1-1.4 1.4H4.9a1.4 1.4 0 0 1-1.4-1.4V6.9a1.4 1.4 0 0 1 1.4-1.4h3.6" />
    </svg>
  );
}

export function IconChat() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.2 3.8h11.6a1.4 1.4 0 0 1 1.4 1.4v7.2a1.4 1.4 0 0 1-1.4 1.4H9l-3.8 3v-3H4.2a1.4 1.4 0 0 1-1.4-1.4V5.2a1.4 1.4 0 0 1 1.4-1.4Z" />
      <path d="M6.5 7.8h7" />
      <path d="M6.5 10.6h4.5" />
    </svg>
  );
}

export function IconSend() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 3L8.6 11.4" />
      <path d="M17 3l-5.2 14-3.2-5.6L3 8.2 17 3Z" />
    </svg>
  );
}

export function IconClock() {
  return (
    <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 5.8V10l2.8 1.8" />
    </svg>
  );
}

export function IconRepeat() {
  return (
    <svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 3.8l2.2 2.2-2.2 2.2" />
      <path d="M3.5 9.2V8a2 2 0 0 1 2-2h11.2" />
      <path d="M5.5 16.2L3.3 14l2.2-2.2" />
      <path d="M16.5 10.8V12a2 2 0 0 1-2 2H3.3" />
    </svg>
  );
}

export function IconLock() {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="9" width="12" height="8.2" rx="2.4" />
      <path d="M6.8 9V6.6a3.2 3.2 0 0 1 6.4 0V9" />
      <circle cx="10" cy="13" r="1" fill="currentColor" />
    </svg>
  );
}

export function IconSearch() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9.2" cy="9.2" r="5.6" />
      <path d="M13.5 13.5l3.3 3.3" />
    </svg>
  );
}

export function Sparkline({ values, className = "pp-spark" }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const coords = values.map((v, i) => [
    (i / (values.length - 1)) * 100,
    27 - ((v - min) / (max - min || 1)) * 21,
  ]);
  const pts = coords.map(([x, y]) => `${x},${y}`).join(" ");
  const [lastX, lastY] = coords[coords.length - 1];
  return (
    <svg className={className} viewBox="0 0 104 32" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
      <circle cx={lastX} cy={lastY} r="3" fill="currentColor" />
    </svg>
  );
}
