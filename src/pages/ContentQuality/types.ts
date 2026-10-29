export interface QualityBreakdown {
  clarity: number | null;
  engagement: number | null;
  accuracy: number | null;
  seoScore: number | null;
  toneAlignment: number | null;
}

export interface PostQualityItem {
  id: string;
  postTitle: string;
  overallScore: number | null;
  breakdown: QualityBreakdown;
  publishedAt: string | null;
  suggestions: string[];
  warnings: string[];
}
