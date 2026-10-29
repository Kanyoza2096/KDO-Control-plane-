export interface TableActivity {
  tableName: string;
  readsPerSec: number | null;
  writesPerSec: number | null;
  deletesPerSec: number | null;
  lastActivity: string;
  status: 'active' | 'idle' | 'stagnated' | 'unknown';
}

export interface StagnatedSubsystem {
  id: string;
  name: string;
  idleDurationSec: number | null;
  thresholdSec: number | null;
  lastHeartbeat: string;
  status: 'warning' | 'critical' | 'unknown';
}

export interface PulseAlert {
  id: string;
  timestamp: string;
  severity: 'high' | 'medium' | 'info';
  subsystem: string;
  message: string;
}
