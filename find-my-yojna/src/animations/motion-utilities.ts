/**
 * Find My Yojna — Motion Utilities (motion-utilities.ts)
 * Type-safe helpers for inline motion styles, stagger animations, and reduced-motion checks.
 */

import type { CSSProperties } from 'react';
import {
  MOTION_DURATIONS,
  MOTION_EASINGS,
  type MotionDurationKey,
  type MotionEasingKey,
  type MotionKeyframeName,
} from './motion-tokens';

/**
 * Checks whether the client environment requests reduced motion.
 * Safe to call in browser environments; returns false if window is undefined.
 */
export function isReducedMotionPreferred(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Returns an accessible animation duration (0ms if reduced motion is requested).
 */
export function getAccessibleDuration(durationMs: number): number {
  return isReducedMotionPreferred() ? 0 : durationMs;
}

/**
 * Generates an inline style with staggered animation-delay based on element index.
 * Useful for grid cards, list items, and Nova suggestion chips.
 *
 * @param index 0-based position in the sequence
 * @param stepMs Interval step in milliseconds (default: 60ms)
 * @param baseDelayMs Starting delay offset (default: 0ms)
 */
export function getStaggerDelay(
  index: number,
  stepMs: number = 60,
  baseDelayMs: number = 0
): CSSProperties {
  if (isReducedMotionPreferred()) {
    return {};
  }
  const delay = baseDelayMs + Math.max(0, index) * stepMs;
  return {
    animationDelay: `${delay}ms`,
  };
}

/**
 * Component library compatibility stagger delay helper
 */
export function staggerStyle(index: number, stepMs: number = 70): CSSProperties {
  if (isReducedMotionPreferred()) {
    return {};
  }
  return {
    animationDelay: `${Math.max(0, index) * Math.max(0, stepMs)}ms`,
  };
}

/**
 * Composes a CSS transition string with standard Find My Yojna motion tokens.
 */
export function composeTransition(
  properties: string | string[],
  durationKey: MotionDurationKey = 'normal',
  easingKey: MotionEasingKey = 'out'
): string {
  if (isReducedMotionPreferred()) {
    return 'none';
  }
  const duration = MOTION_DURATIONS[durationKey];
  const easing = MOTION_EASINGS[easingKey];
  const props = Array.isArray(properties) ? properties : [properties];
  
  return props.map((prop) => `${prop} ${duration}ms ${easing}`).join(', ');
}

/**
 * Returns a React CSSProperties object containing transition configuration.
 */
export function getTransitionStyle(
  properties: string | string[],
  durationKey: MotionDurationKey = 'normal',
  easingKey: MotionEasingKey = 'out'
): CSSProperties {
  return {
    transition: composeTransition(properties, durationKey, easingKey),
  };
}

/**
 * Helper to construct an inline animation shorthand safely.
 */
export function composeAnimation(
  keyframeName: MotionKeyframeName,
  durationKey: MotionDurationKey = 'normal',
  easingKey: MotionEasingKey = 'out',
  iterationCount: string = '1',
  fillMode: string = 'forwards'
): CSSProperties {
  if (isReducedMotionPreferred()) {
    return {};
  }
  const duration = MOTION_DURATIONS[durationKey];
  const easing = MOTION_EASINGS[easingKey];

  return {
    animation: `${keyframeName} ${duration}ms ${easing} ${iterationCount} ${fillMode}`,
  };
}
