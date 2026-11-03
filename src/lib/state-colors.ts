/**
 * Semantic state palette — separated from brand accent.
 * State colors encode HEALTH/STATUS. Brand accent encodes INTERACTION.
 * Never use a state color for a non-state purpose.
 */

export type StateTone = 'healthy' | 'degraded' | 'critical' | 'unknown' | 'live';

export interface StateVisual {
  /** Text color class */
  text: string;
  /** Border color class */
  border: string;
  /** Background tint class */
  bg: string;
  /** Dot / indicator background */
  dot: string;
  /** Human label (sentence case — never uppercase in JSX) */
  label: string;
  /** Screen-reader description */
  aria: string;
}

export const STATE: Record<StateTone, StateVisual> = {
  healthy: {
    text: 'text-emerald-300',
    border: 'border-emerald-400/30',
    bg: 'bg-emerald-500/10',
    dot: 'bg-emerald-400',
    label: 'Healthy',
    aria: 'system healthy',
  },
  degraded: {
    text: 'text-amber-300',
    border: 'border-amber-400/30',
    bg: 'bg-amber-500/10',
    dot: 'bg-amber-400',
    label: 'Degraded',
    aria: 'system degraded',
  },
  critical: {
    text: 'text-rose-300',
    border: 'border-rose-400/40',
    bg: 'bg-rose-500/10',
    dot: 'bg-rose-400',
    label: 'Critical',
    aria: 'system critical',
  },
  unknown: {
    text: 'text-slate-400',
    border: 'border-slate-500/25',
    bg: 'bg-slate-500/5',
    dot: 'bg-slate-500',
    label: 'Unknown',
    aria: 'state unknown',
  },
  live: {
    text: 'text-cyan-300',
    border: 'border-cyan-400/30',
    bg: 'bg-cyan-500/10',
    dot: 'bg-cyan-400',
    label: 'Live',
    aria: 'live feed active',
  },
};

/**
 * Normalize a free-form backend health string into a known tone.
 * Unknown strings MUST fall through to 'unknown' — never guess 'healthy'.
 */
export function toStateTone(raw: string | null | undefined): StateTone {
  if (!raw) return 'unknown';
  const v = raw.toLowerCase();
  if (v === 'healthy' || v === 'ok' || v === 'operational' || v === 'up') return 'healthy';
  if (v === 'degraded' || v === 'warning' || v === 'partial') return 'degraded';
  if (v === 'critical' || v === 'unhealthy' || v === 'down' || v === 'outage') return 'critical';
  return 'unknown';
}
