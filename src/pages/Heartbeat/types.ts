export interface ServiceHeartbeat {
  serviceName: string;
  endpoint: string;
  latencyMs: number;
  status: 'responding' | 'slow' | 'unresponsive';
  lastBeat: string;
  version: string;
}

export interface BeatDataPoint {
  time: string;
  bpm: number;
  latencyMs: number;
}
