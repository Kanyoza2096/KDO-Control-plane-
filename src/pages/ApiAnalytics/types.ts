export interface EndpointMetric {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  requests: string;
  p95: string;
  p99: string;
  errorRate: string;
  status: 'nominal' | 'elevated' | 'degraded';
}
