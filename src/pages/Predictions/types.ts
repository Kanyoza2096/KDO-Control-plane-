export interface PostingTimeCell {
  day: string;
  hour: string; // e.g., '14:00'
  score: number; // 0 - 100
  isOptimal: boolean;
}

export interface EngagementPredictionItem {
  timeframe: string;
  predictedReach: number;
  confidence: number;
  channel: string;
}
