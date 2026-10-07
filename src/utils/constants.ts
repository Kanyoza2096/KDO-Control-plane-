export const SYSTEM_VERSION = "KDO CONTROL CENTER v2.8.4";
export const CORE_ORCHESTRATOR = "META-KERNEL-09";
export const WS_STATUS_INTERVAL_MS = 2500;

export const SEVERITY_COLORS = {
  low: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  medium: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
  high: { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30' },
  critical: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/30' },
};

export const STATUS_COLORS = {
  operational: { dot: 'bg-emerald-400', text: 'text-emerald-400', label: 'OPERATIONAL' },
  degraded: { dot: 'bg-amber-400', text: 'text-amber-400', label: 'DEGRADED' },
  critical: { dot: 'bg-rose-400', text: 'text-rose-400', label: 'CRITICAL ALERT' },
  calibrating: { dot: 'bg-cyan-400', text: 'text-cyan-400', label: 'CALIBRATING' },
};
