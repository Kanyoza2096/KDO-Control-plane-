export interface ServiceHeartbeat {
  serviceName: string;
  endpoint: string;
  latencyMs: number | null;
  status: 'responding' | 'slow' | 'unresponsive' | 'unknown';
  lastBeat: string;
  version: string;
}

export interface BeatDataPoint {
  time: string;
  bpm: number | null;
  latencyMs: number | null;
}
