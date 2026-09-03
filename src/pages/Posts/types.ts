export interface PostItem {
  id: string;
  title: string;
  channel: 'X/Twitter' | 'LinkedIn' | 'Discord' | 'Blog';
  status: 'published' | 'scheduled' | 'draft';
  impressions: number;
  likes: number;
  scheduledTime: string;
}
