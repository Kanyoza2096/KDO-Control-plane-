export interface CompetitorItem {
  id: string;
  name: string;
  shareOfVoice: number | null;
  followerGrowth: string;
  postFrequency: string;
  threatLevel: 'low' | 'medium' | 'high' | null;
}

export interface ContentGap {
  id: string;
  topic: string;
  competitorWeakness: string;
  ourOpportunity: string;
  potentialTraffic: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  description: string;
  impactScore: number | null;
  timeSensitivity: 'immediate' | 'this_week' | 'long_term' | null;
}
