/**
 * Find My Yojna — Responsive Breakpoints (breakpoints.ts)
 * Central screen breakpoint definitions, media query strings, and viewport helpers.
 */

export const BREAKPOINTS = {
  xs: 360,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type BreakpointKey = keyof typeof BREAKPOINTS;

/**
 * Pre-constructed min-width media queries
 */
export const MEDIA_QUERIES = {
  xs: `(min-width: ${BREAKPOINTS.xs}px)`,
  sm: `(min-width: ${BREAKPOINTS.sm}px)`,
  md: `(min-width: ${BREAKPOINTS.md}px)`,
  lg: `(min-width: ${BREAKPOINTS.lg}px)`,
  xl: `(min-width: ${BREAKPOINTS.xl}px)`,
  '2xl': `(min-width: ${BREAKPOINTS['2xl']}px)`,

  // Max-width queries (for mobile-first edge cases)
  belowSm: `(max-width: ${BREAKPOINTS.sm - 0.02}px)`,
  belowMd: `(max-width: ${BREAKPOINTS.md - 0.02}px)`,
  belowLg: `(max-width: ${BREAKPOINTS.lg - 0.02}px)`,
  belowXl: `(max-width: ${BREAKPOINTS.xl - 0.02}px)`,

  // Safe area & orientation
  portrait: '(orientation: portrait)',
  landscape: '(orientation: landscape)',
  touch: '(hover: none) and (pointer: coarse)',
  retina: '(-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi)',
} as const;

/**
 * Checks if the current client viewport matches or exceeds the specified breakpoint.
 * Returns false during SSR or in non-browser environments.
 */
export function isBreakpointUp(breakpoint: BreakpointKey): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(MEDIA_QUERIES[breakpoint]).matches;
}

/**
 * Returns the currently active breakpoint label on the client.
 */
export function getCurrentBreakpoint(): BreakpointKey {
  if (typeof window === 'undefined') {
    return 'md';
  }
  const width = window.innerWidth;
  if (width >= BREAKPOINTS['2xl']) return '2xl';
  if (width >= BREAKPOINTS.xl) return 'xl';
  if (width >= BREAKPOINTS.lg) return 'lg';
  if (width >= BREAKPOINTS.md) return 'md';
  if (width >= BREAKPOINTS.sm) return 'sm';
  return 'xs';
}
