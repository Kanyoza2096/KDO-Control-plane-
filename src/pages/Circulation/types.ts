export interface BlockageItem {
  id: string;
  subsystem: string;
  severity: 'critical' | 'warning' | 'info';
  description: string;
  blockedAt: string;
  impactScore: number | null;
  autoHealable: boolean;
}

export interface CirculationMetric {
  time: string;
  flowScore: number;
  eventRate: number;
  dbLatency: number;
}
