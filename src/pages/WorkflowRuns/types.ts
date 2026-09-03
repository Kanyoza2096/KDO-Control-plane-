export interface RunItem {
  id: string;
  workflowName: string;
  trigger: string;
  duration: string;
  startedAt: string;
  status: 'completed' | 'running' | 'failed';
  stepsTotal: number;
  stepsPassed: number;
  author: string;
}

export interface DAGNodeMetrics {
  name: string;
  avgLatencyMs: number;
  errorRate: number;
}
