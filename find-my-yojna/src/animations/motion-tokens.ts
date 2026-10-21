/**
 * Find My Yojna — Motion Tokens (motion-tokens.ts)
 * Strongly typed animation durations, easings, keyframe names, and transition configs.
 * Mirrors CSS variables defined in tokens.css and keyframes.css.
 */

export const MOTION_DURATIONS = {
  instant: 50,
  fast: 150,
  normal: 250,
  moderate: 350,
  slow: 500,
  deliberate: 800,
  gentle: 1200,
  float: 4000,
  pulse: 2500,
} as const;

export type MotionDurationKey = keyof typeof MOTION_DURATIONS;

export const MOTION_EASINGS = {
  linear: 'linear',
  standard: 'cubic-bezier(0.2, 0, 0, 1)',
  out: 'cubic-bezier(0, 0, 0.2, 1)',
  in: 'cubic-bezier(0.4, 0, 1, 1)',
  inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  smooth: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
} as const;

export type MotionEasingKey = keyof typeof MOTION_EASINGS;

export const MOTION_KEYFRAMES = {
  float: 'fmy-float',
  floatGentle: 'fmy-float-gentle',
  gradientShift: 'fmy-gradient-shift',
  fadeIn: 'fmy-fade-in',
  fadeOut: 'fmy-fade-out',
  slideInUp: 'fmy-slide-in-up',
  slideInDown: 'fmy-slide-in-down',
  slideInLeft: 'fmy-slide-in-left',
  slideInRight: 'fmy-slide-in-right',
  scaleIn: 'fmy-scale-in',
  scaleOut: 'fmy-scale-out',
  pulseSubtle: 'fmy-pulse-subtle',
  glowBreathe: 'fmy-glow-breathe',
  shimmer: 'fmy-shimmer',
  spin: 'fmy-spin',
  spinSlow: 'fmy-spin-slow',
  progressIndeterminate: 'fmy-progress-indeterminate',
} as const;

export type MotionKeyframeName = (typeof MOTION_KEYFRAMES)[keyof typeof MOTION_KEYFRAMES];

export interface MotionConfig {
  duration: number; // in milliseconds
  easing: string;
  delay?: number;   // in milliseconds
}

export const PRESET_MOTION_CONFIGS: Record<string, MotionConfig> = {
  fadeEnter: {
    duration: MOTION_DURATIONS.normal,
    easing: MOTION_EASINGS.out,
  },
  fadeExit: {
    duration: MOTION_DURATIONS.fast,
    easing: MOTION_EASINGS.in,
  },
  cardEnter: {
    duration: MOTION_DURATIONS.moderate,
    easing: MOTION_EASINGS.out,
  },
  scalePop: {
    duration: MOTION_DURATIONS.normal,
    easing: MOTION_EASINGS.spring,
  },
  novaFloat: {
    duration: MOTION_DURATIONS.float,
    easing: MOTION_EASINGS.inOut,
  },
  novaPulse: {
    duration: MOTION_DURATIONS.pulse,
    easing: MOTION_EASINGS.inOut,
  },
} as const;

/**
 * Component Library Compatibility Tokens & Types
 */
export const motionTokens = {
  fast: 'var(--hs-motion-fast)',
  normal: 'var(--hs-motion-normal)',
  slow: 'var(--hs-motion-slow)',
  easing: 'var(--hs-ease-standard)',
} as const;

export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking';
