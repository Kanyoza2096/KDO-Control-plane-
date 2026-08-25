export interface LogEntry {
  ts: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  node: string;
  subsystem: string;
  msg: string;
  latency?: string;
}

export interface LogFilterOptions {
  query: string;
  level: string;
  node: string;
}
