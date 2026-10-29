export interface BrandHealthMetric {
  brandName: string;
  overallScore: number | null;
  sentimentScore: number | null;
  reachScore: number | null;
  engagementScore: number | null;
  trend: 'up' | 'down' | 'stable' | 'unknown';
}

export interface EngagementBaseline {
  metric: string;
  baselineValue: string;
  currentValue: string;
  variance: string;
  status: 'above' | 'nominal' | 'below' | 'unknown';
}

export interface ActiveExperiment {
  id: string;
  experimentName: string;
  variantA: string;
  variantB: string;
  sampleSize: number | null;
  conversionDelta: string;
  status: 'running' | 'completed' | 'paused' | 'unknown';
}

export interface DecisionHistoryItem {
  id: string;
  timestamp: string;
  ruleTrigger: string;
  decision: string;
  /** null when the backend does not supply an impact score — never invent one */
  impactScore: number | null;
}
