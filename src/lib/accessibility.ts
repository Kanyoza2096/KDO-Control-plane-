export const accessibilityTokens = {
  focusRing:
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080c14]',
  touchTarget: 'min-h-10 min-w-10',
  reducedMotion: 'motion-reduce:transition-none motion-reduce:animate-none',
} as const;

export function getLiveRegionPriority(
  severity: 'info' | 'success' | 'warning' | 'critical',
): 'polite' | 'assertive' {
  return severity === 'warning' || severity === 'critical' ? 'assertive' : 'polite';
}

export function announceText(value: unknown, maxLength = 240): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}
