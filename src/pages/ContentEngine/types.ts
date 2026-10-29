export interface TopicCandidate {
  id: string;
  topic: string;
  predictedEngagement: number | null;
  qualityScore: number | null;
  viralScore: number | null;
  category: string | null;
  suggestedByAI: boolean;
}

export interface PublishingQueueItem {
  id: string;
  title: string;
  channel: string;
  scheduledTime: string | null;
  status: 'queued' | 'publishing' | 'published' | 'unknown';
  qualityScore: number | null;
}
