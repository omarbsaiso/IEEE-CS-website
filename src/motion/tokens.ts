export const MOTION_EASING = {
  expoOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  quintOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
  smoothInOut: 'cubic-bezier(0.76, 0, 0.24, 1)',
} as const;

export const MOTION_DURATION = {
  microMs: 180,
  headlineWordMs: 680,
  sectionRevealMs: 580,
  cardRevealMs: 540,
  ruleDrawMs: 700,
  counterMs: 750,
} as const;

export const MOTION_STAGGER = {
  headlineWordMs: 42,
  cardMs: 75,
  listRowMs: 48,
  stripItemMs: 65,
} as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
