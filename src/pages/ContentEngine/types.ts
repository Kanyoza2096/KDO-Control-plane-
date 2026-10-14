export interface TopicCandidate {
  id: string;
  topic: string;
  predictedEngagement: string;
  qualityScore: number | null;
  viralScore: number;
  category: string;
  suggestedByAI: boolean;
}

export interface PublishingQueueItem {
  id: string;
  title: string;
  channel: string;
  scheduledTime: string;
  status: 'queued' | 'publishing' | 'published';
  qualityScore: number | null;
}
