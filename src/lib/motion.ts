/**
 * Motion tokens — single source of truth.
 * All durations respect prefers-reduced-motion via CSS `data-motion` attribute
 * set on <html>. See command-center.css for the enforcement rule.
 */

export const MOTION = {
  /** Micro-interactions (button press, dot pulse) */
  fast: 150,
  /** Standard transitions (value fade, badge appear) */
  base: 220,
  /** Panel reveals, drawer slides */
  slow: 400,
  /** Stagger between sibling reveals */
  stagger: 30,
  /** Breathing animation cycle — healthy state */
  breathHealthyMs: 3200,
  /** Breathing animation cycle — degraded state */
  breathDegradedMs: 1200,
} as const;

/** CSS timing function — matches Linear's "expo-out" feel */
export const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
