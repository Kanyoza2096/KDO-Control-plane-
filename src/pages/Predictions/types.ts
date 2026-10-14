export interface PostingTimeCell {
  day: string;
  hour: string;
  score: number;
  isOptimal: boolean;
}

export interface EngagementPredictionItem {
  timeframe: string;
  predictedReach: number | null;
  confidence: number | null;
  channel: string;
}
