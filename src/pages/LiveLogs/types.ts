/** Flexible log row — backend shapes vary; UI never invents fields. */
export interface LogEntry {
  id?: string;
  ts?: string;
  timestamp?: string;
  time?: string;
  level?: string;
  node?: string;
  subsystem?: string;
  source?: string;
  msg?: string;
  message?: string;
  line?: string;
  latency?: string;
  [key: string]: unknown;
}

export interface LogFilterOptions {
  query: string;
  level: string;
  node: string;
}
