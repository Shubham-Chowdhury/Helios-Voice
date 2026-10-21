/**
 * Find My Yojna — Responsive & Layout Helpers (responsive.ts)
 * Viewport calculations, mobile safe-area conventions, and device capability helpers.
 */

import { BREAKPOINTS } from './breakpoints';

export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Returns mobile safe-area insets in pixels from client styles, or 0 fallbacks.
 */
export function getSafeAreaInsets(): SafeAreaInsets {
  if (typeof window === 'undefined') {
    return { top: 0, right: 0, bottom: 0, left: 0 };
  }

  const computed = window.getComputedStyle(document.documentElement);
  const parsePx = (val: string) => {
    const num = parseFloat(val);
    return Number.isFinite(num) ? num : 0;
  };

  return {
    top: parsePx(computed.getPropertyValue('--fmy-safe-area-top')),
    right: parsePx(computed.getPropertyValue('--fmy-safe-area-right')),
    bottom: parsePx(computed.getPropertyValue('--fmy-safe-area-bottom')),
    left: parsePx(computed.getPropertyValue('--fmy-safe-area-left')),
  };
}

/**
 * Checks whether the current device is primarily a touch screen.
 */
export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(hover: none) and (pointer: coarse)').matches
  );
}

/**
 * Checks if the current screen width corresponds to a mobile device (< 768px).
 */
export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < BREAKPOINTS.md;
}

/**
 * Checks if current screen width is tablet tier (768px - 1023px).
 */
export function isTabletViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= BREAKPOINTS.md && window.innerWidth < BREAKPOINTS.lg;
}

/**
 * Checks if current screen width is desktop tier (>= 1024px).
 */
export function isDesktopViewport(): boolean {
  if (typeof window === 'undefined') return true;
  return window.innerWidth >= BREAKPOINTS.lg;
}

/**
 * Helper to determine recommended grid column count for scheme/card grids.
 */
export function getRecommendedGridColumns(width: number): number {
  if (width >= BREAKPOINTS.xl) return 3;
  if (width >= BREAKPOINTS.md) return 2;
  return 1;
}
