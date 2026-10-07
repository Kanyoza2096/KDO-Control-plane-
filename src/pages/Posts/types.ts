export type PostStatus =
  | 'draft'
  | 'scheduled'
  | 'queued'
  | 'pending'
  | 'published'
  | 'live'
  | 'sent'
  | 'failed'
  | 'error'
  | string;

export interface PostItem {
  id: string;
  title: string;
  channel: string;
  status: PostStatus;
  impressions: number;
  likes: number;
  scheduledTime: string;
  raw?: any;
}

/** Normalize heterogeneous backend post payloads into PostItem. */
export function normalizePost(raw: any, index = 0): PostItem {
  const id = String(raw?.id || raw?.post_id || raw?.uuid || `post-${index}`);
  const title = String(
    raw?.title || raw?.content || raw?.text || raw?.headline || raw?.body || '(untitled)',
  ).slice(0, 500);
  const channel = String(
    raw?.channel ||
      (Array.isArray(raw?.platforms) && raw.platforms[0]) ||
      raw?.platform ||
      'unknown',
  );
  const status = String(raw?.status || raw?.state || 'draft').toLowerCase();
  const impressions = Number(raw?.impressions || raw?.views || raw?.metrics?.impressions || 0) || 0;
  const likes = Number(raw?.likes || raw?.metrics?.likes || 0) || 0;
  const scheduledTime = String(
    raw?.scheduledTime ||
      raw?.scheduled_for ||
      raw?.scheduled_at ||
      raw?.created_at ||
      raw?.createdAt ||
      '—',
  );
  return { id, title, channel, status, impressions, likes, scheduledTime, raw };
}

export function statusBadgeVariant(
  status: string,
): 'success' | 'warning' | 'error' | 'cyan' | 'default' {
  const s = status.toLowerCase();
  if (['published', 'live', 'sent'].includes(s)) return 'success';
  if (['failed', 'error', 'rejected'].includes(s)) return 'error';
  if (['scheduled', 'queued', 'pending'].includes(s)) return 'warning';
  if (s === 'draft') return 'cyan';
  return 'default';
}
