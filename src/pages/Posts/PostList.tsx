import { useMemo, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { PostItem, statusBadgeVariant } from './types';
import { describeFieldValue } from '../../lib/activityLanguage';
import { Share2, Eye, Heart, RefreshCw, Trash2, RotateCcw } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';

interface PostListProps {
  posts: PostItem[];
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onDeleted?: () => void;
}

export function PostList({ posts, loading = false, error = null, onRefresh, onDeleted }: PostListProps) {
  const { showToast } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const filteredPosts = useMemo(() => posts.filter((post) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || [post.title, post.channel, post.id, post.status].join(' ').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || String(post.status).toLowerCase() === statusFilter;
    return matchesSearch && matchesStatus;
  }), [posts, search, statusFilter]);

  const handleDelete = async (id: string) => {
    try {
      const result = await runGovernedCommand('posts.delete', { post_id: id });
      showToast(result.message);
      if (!result.ok) throw new Error(result.message);
      onDeleted?.();
    } catch (err: any) {
      showToast(`Delete failed: ${err?.message || 'error'}`);
    }
  };

  const handleRetry = async (post: PostItem) => {
    try {
      const result = await runGovernedCommand('posts.retry', {
        post_id: post.id,
        caption: post.title,
        topic: String(post.title).slice(0, 200),
        channel: post.channel,
        brand_id: post.raw?.brand_id || undefined,
      });
      showToast(result.message);
      if (!result.ok) throw new Error(result.message);
      onRefresh?.();
    } catch (err: any) {
      showToast(`Retry failed: ${err?.message || 'error'}`);
    }
  };

  const isFailed = (status: string) =>
    ['failed', 'error', 'rejected'].includes(String(status).toLowerCase());

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Share2 className="w-4 h-4 text-cyan-400" />
          Broadcast Queue & Publication History ({posts.length})
        </h2>
        <div className="flex items-center gap-2">
          {onRefresh && (
            <Button size="sm" variant="secondary" onClick={() => onRefresh()} disabled={loading} icon={<RefreshCw className="w-3 h-3" />}>
              {loading ? 'Refreshing…' : 'Refresh'}
            </Button>
          )}
          <Badge variant={error ? 'warning' : 'cyan'} size="sm">
            {error ? 'STALE SNAPSHOT' : 'FROM BACKEND'}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_160px_auto] sm:items-center">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search post content, channel or ID…" aria-label="Search posts" className="min-h-10 rounded-xl border border-white/10 bg-slate-950/60 px-3 text-xs text-slate-200 placeholder:text-slate-500" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter posts by status" className="min-h-10 rounded-xl border border-white/10 bg-slate-950/60 px-3 text-xs text-slate-200">
          <option value="all">All statuses</option><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="published">Published</option><option value="failed">Failed</option>
        </select>
        <span className="text-[10px] text-slate-500">{filteredPosts.length} / {posts.length} shown</span>
      </div>

      {error && <p role="status" className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-[11px] text-amber-200">Refresh failed. Previously observed records remain visible and may be out of date.</p>}
      {loading && posts.length === 0 ? (
        <p className="py-8 text-center text-slate-500">Loading posts from backend…</p>
      ) : filteredPosts.length === 0 ? (
        <p className="py-8 text-center text-slate-600">{posts.length === 0 ? (error ? 'No successful post snapshot is available.' : 'No posts were returned by the backend for this workspace.') : 'No posts match the current search and status filters.'}</p>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map((post) => (
            <div key={post.id} className="p-3.5 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-white/10 transition-colors">
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5 font-semibold">{post.channel}</span>
                  <Badge variant={statusBadgeVariant(post.status)} size="sm">{describeFieldValue('status', post.status)}</Badge>
                  <details className="text-[10px] text-slate-600"><summary className="cursor-pointer">Technical post reference</summary><code className="block break-all">{post.id}</code></details>
                </div>
                <p className="font-semibold text-slate-200 text-sm break-words">{post.title}</p>
                {post.raw?.source === 'director_advisory_mission' && <div className="flex flex-wrap items-center gap-2 text-[10px] text-cyan-200/80"><span>Director-generated draft</span>{post.raw?.topic && <span>· Topic: {String(post.raw.topic)}</span>}<span>· Editorial review pending</span></div>}
                {post.raw?.source === 'director_advisory_mission' && <details className="mt-2 rounded-lg border border-cyan-500/15 bg-slate-950/45 p-2">
                  <summary className="cursor-pointer text-[10px] font-semibold text-cyan-200">Review full draft and Knowledge Base provenance</summary>
                  <p className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-slate-300">{String(post.raw?.caption || post.raw?.content || post.title)}</p>
                  <div className="mt-2 space-y-1 text-[10px] text-slate-500">
                    <div>Mission: {String(post.raw?.source_metadata?.mission_id || 'not recorded')}</div>
                    <div>Knowledge Base evidence: {Array.isArray(post.raw?.source_metadata?.knowledge_evidence) ? post.raw.source_metadata.knowledge_evidence.map((item: any) => String(item?.title || item?.ref || 'Evidence')).join(' · ') : 'not recorded'}</div>
                    <div>Approval: pending · Publishing: not authorized</div>
                  </div>
                </details>}
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5 text-cyan-400" /> {post.impressions == null ? '—' : post.impressions.toLocaleString()} views</span>
                  <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-rose-400" /> {post.likes == null ? '—' : post.likes.toLocaleString()} likes</span>
                  <span>Time: {post.scheduledTime}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {isFailed(post.status) && <Button size="sm" variant="secondary" onClick={() => void handleRetry(post)} icon={<RotateCcw className="w-3 h-3" />}>Retry as draft</Button>}
                {String(post.status).toLowerCase() === 'draft' ? (
                  <Button size="sm" variant="secondary" onClick={() => void handleDelete(post.id)} icon={<Trash2 className="w-3 h-3" />}>Delete draft</Button>
                ) : (
                  <span className="self-center text-[10px] text-slate-500">Published / queued records are retained</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
