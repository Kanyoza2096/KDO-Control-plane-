export interface QualityBreakdown {
  clarity: number;
  engagement: number;
  accuracy: number;
  seoScore: number;
  toneAlignment: number;
}

export interface PostQualityItem {
  id: string;
  postTitle: string;
  overallScore: number;
  breakdown: QualityBreakdown;
  publishedAt: string;
  suggestions: string[];
  warnings: string[];
}
