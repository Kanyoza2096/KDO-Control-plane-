import { StatCard } from '../../components/ui/StatCard';
import { FileText, Clock, Share2, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';
import { useStore } from '../../store/useStore';

/**
 * Pure projector — posts metrics only from GET /api/v1/posts (+ live counters).
 */
export function PostsStats() {
  const liveStats = useStore((s) => s.stats);
  const isLive = useStore((s) => s.isUsingLiveBackendData);

  const { data, isLoading, isError } = useBackendQuery(['posts', 'list'], async () => {
    const res = await api.getPosts();
    return res;
  });

  const posts: any[] = Array.isArray(data)
    ? data
    : data?.posts || data?.items || data?.data || [];

  const total = posts.length;
  const scheduled = posts.filter((p) =>
    ['scheduled', 'queued', 'pending'].includes(String(p.state || p.status || '').toLowerCase())
  ).length;
  const published = posts.filter((p) =>
    ['published', 'live', 'sent'].includes(String(p.state || p.status || '').toLowerCase())
  ).length;

  // Prefer live counter from organism when available
  const publishedToday = metricNum(liveStats.postsPublished, published);

  const waiting = isLoading || (!isLive && isError);

  return (
    <>
      <StatCard
        label="Posts (workspace)"
        value={waiting ? '—' : displayMetric(total)}
        delta={isError ? 'backend unreachable' : isLoading ? 'loading' : 'from /posts'}
        deltaType="neutral"
        icon={<FileText className="w-4 h-4 text-cyan-400" />}
        live={isLive && !isError}
      />
      <StatCard
        label={isLive ? "Published today" : "Published (list)"}
        value={waiting && publishedToday == null ? '—' : displayMetric(publishedToday)}
        delta={isLive ? 'live counter' : 'from list'}
        deltaType="neutral"
        icon={<CheckCircle2 className="w-4 h-4 text-emerald-400" />}
        live={isLive}
      />
      <StatCard
        label="Scheduled queue"
        value={waiting ? '—' : displayMetric(scheduled)}
        delta={isError ? 'backend unreachable' : scheduled > 0 ? 'pending publish' : 'no queued posts observed'}
        deltaType="neutral"
        icon={<Clock className="w-4 h-4 text-amber-400" />}
      />
      <StatCard
        label="Messages today"
        value={isLive ? displayMetric(liveStats.messagesToday) : '—'}
        delta={isLive ? 'live counter' : 'awaiting telemetry'}
        deltaType="neutral"
        icon={<Share2 className="w-4 h-4 text-purple-400" />}
        live={isLive}
      />
    </>
  );
}
