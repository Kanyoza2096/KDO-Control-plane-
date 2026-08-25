export interface TableActivity {
  tableName: string;
  readsPerSec: number;
  writesPerSec: number;
  deletesPerSec: number;
  lastActivity: string;
  status: 'active' | 'idle' | 'stagnated';
}

export interface StagnatedSubsystem {
  id: string;
  name: string;
  idleDurationSec: number;
  thresholdSec: number;
  lastHeartbeat: string;
  status: 'warning' | 'critical';
}

export interface PulseAlert {
  id: string;
  timestamp: string;
  severity: 'high' | 'medium' | 'info';
  subsystem: string;
  message: string;
}
