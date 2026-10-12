// frontend/src/features/director/directorPosture.ts

export type Posture = 'healthy' | 'degraded' | 'critical' | 'unknown' | 'idle';

export const POSTURE_LABEL: Record<Posture, string> = {
  healthy: 'HEALTHY',
  degraded: 'DEGRADED',
  critical: 'CRITICAL',
  unknown: 'UNKNOWN',
  idle: 'IDLE',
};

export const POSTURE_DOT_CLASS: Record<Posture, string> = {
  healthy: 'bg-emerald-500',
  degraded: 'bg-amber-500',
  critical: 'bg-red-500',
  unknown: 'bg-zinc-500',
  idle: 'bg-blue-500',
};

export const POSTURE_TEXT_CLASS: Record<Posture, string> = {
  healthy: 'text-emerald-400',
  degraded: 'text-amber-400',
  critical: 'text-red-400',
  unknown: 'text-zinc-400',
  idle: 'text-blue-400',
};
