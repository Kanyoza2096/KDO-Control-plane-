export interface BrandHealthMetric {
  brandName: string;
  overallScore: number;
  sentimentScore: number;
  reachScore: number;
  engagementScore: number;
  trend: 'up' | 'down' | 'stable';
}

export interface EngagementBaseline {
  metric: string;
  baselineValue: string;
  currentValue: string;
  variance: string;
  status: 'above' | 'nominal' | 'below';
}

export interface ActiveExperiment {
  id: string;
  experimentName: string;
  variantA: string;
  variantB: string;
  sampleSize: number;
  conversionDelta: string;
  status: 'running' | 'completed' | 'paused';
}

export interface DecisionHistoryItem {
  id: string;
  timestamp: string;
  ruleTrigger: string;
  decision: string;
  /** null when the backend does not supply an impact score — never invent one */
  impactScore: number | null;
}
