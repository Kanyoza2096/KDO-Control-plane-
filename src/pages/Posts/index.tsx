import { useState, useEffect, useMemo, useRef } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { Card } from '../../components/ui/Card';
import { useStore } from '../../store/useStore';
import { PostsHeader } from './PostsHeader';
import { PostsStats } from './PostsStats';
import { PostComposer } from './PostComposer';
import { PostList } from './PostList';
import { ChannelPerformance } from './ChannelPerformance';
import { PostItem, normalizePost } from './types';
import { api } from '../../lib/apiClient';
import { confirmAction } from '../../store/useConfirmStore';
import { CONTROL_COMMANDS, runControlCommand, runGovernedCommand } from '../../lib/controlPlaneCommands';
import { Button } from '../../components/ui/Button';
import { Shield } from 'lucide-react';
import { ModuleTruthBar } from '../../components/system/ModuleTruthBar';

function asList(data: any, keys: string[]): any[] | null {
  if (!data) return null;
  if (Array.isArray(data)) return data;
  for (const k of keys) {
    if (Array.isArray(data[k])) return data[k];
    if (data.data && Array.isArray(data.data[k])) return data.data[k];
  }
  if (Array.isArray(data.data)) return data.data;
  return null;
}

export function PostsPage() {
  const { showToast, workspaceId } = useStore();
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [postsLive, setPostsLive] = useState(false);
  const [postsObservedAt, setPostsObservedAt] = useState<string | null>(null);
  const [unidentifiedPosts, setUnidentifiedPosts] = useState(0);
  const [brands, setBrands] = useState<any[]>([]);
  const [brandId, setBrandId] = useState('');
  const [brandsError, setBrandsError] = useState<string | null>(null);
  const workspaceEpoch = useRef(0);
  const postsRequestId = useRef(0);
  const brandsRequestId = useRef(0);

  const fetchPosts = async () => {
    const epoch = workspaceEpoch.current;
    const requestId = ++postsRequestId.current;
    const requestedWorkspace = workspaceId;
    const isCurrent = () => epoch === workspaceEpoch.current && requestId === postsRequestId.current && requestedWorkspace === useStore.getState().workspaceId;
    if (!requestedWorkspace) {
      setPosts([]); setPostsError(null); setPostsLive(false); setPostsObservedAt(null); setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setPostsError(null);
      const res = await api.getPosts();
      if (!isCurrent()) return;
      const payload = res?.data ?? res;
      const list: any[] | null = Array.isArray(payload) ? payload
        : Array.isArray(payload?.posts) ? payload.posts
        : Array.isArray(payload?.items) ? payload.items
        : null;
      if (list === null) throw new Error('Posts endpoint returned an unrecognized collection shape');
      const normalized = list.map((row: any, i: number) => normalizePost(row, i));
      const identified = normalized.filter((post) => post.id !== 'UNKNOWN');
      setUnidentifiedPosts(normalized.length - identified.length);
      setPosts(identified);
      setPostsObservedAt(new Date().toISOString());
      setPostsLive(true);
    } catch (err: any) {
      if (!isCurrent()) return;
      const message = String(err?.message || 'request failed');
      setPostsError(message);
      setPostsLive(false);
      // Keep the last successfully observed records visible. The error state
      // marks them stale; a failed refresh is not evidence that records vanished.
      showToast(`Posts refresh failed; last successful snapshot retained: ${message}`);
    } finally {
      if (isCurrent()) setLoading(false);
    }
  };

  const fetchBrands = async () => {
    const epoch = workspaceEpoch.current;
    const requestId = ++brandsRequestId.current;
    const requestedWorkspace = workspaceId;
    const isCurrent = () => epoch === workspaceEpoch.current && requestId === brandsRequestId.current && requestedWorkspace === useStore.getState().workspaceId;
    if (!requestedWorkspace) {
      setBrands([]);
      setBrandId('');
      setBrandsError(null);
      return;
    }
    try {
      const res = await api.getBrands();
      if (!isCurrent()) return;
      const list = asList(res, ['brands', 'items', 'data']);
      if (list === null) throw new Error('Brands endpoint returned an unrecognized collection shape');
      setBrands(list);
      setBrandsError(null);
      setBrandId((current) => current && list.some((b) => String(b.id || b.brand_id || '') === current)
        ? current
        : String(list[0]?.id || list[0]?.brand_id || ''));
    } catch (err: any) {
      if (!isCurrent()) return;
      // Do not silently turn a failed brand read into a selectable empty inventory.
      setBrands([]);
      setBrandId('');
      setBrandsError(String(err?.message || 'Brand inventory could not be loaded'));
    }
  };

  useEffect(() => {
    workspaceEpoch.current += 1;
    postsRequestId.current += 1;
    brandsRequestId.current += 1;
    setPosts([]);
    setPostsError(null);
    setPostsLive(false);
    setPostsObservedAt(null);
    setUnidentifiedPosts(0);
    setBrands([]);
    setBrandId('');
    setBrandsError(null);
    setLoading(Boolean(workspaceId));
    void fetchPosts();
    void fetchBrands();
  }, [workspaceId]);

  const policyNote = useMemo(
    () =>
      'Live social publish is not available from free UI buttons. Use Governed publish dry-run (KCPG command). Drafts use POST /posts with state=draft, workspace_id, and brand_id when selected.',
    [],
  );

  const handleAddPost = async (title: string, channel: 'X/Twitter' | 'LinkedIn' | 'Discord' | 'Blog') => {
    try {
      if (!workspaceId) {
        showToast('No workspace selected — open Workspaces and activate one');
        return;
      }
      const platform =
        channel === 'X/Twitter' ? 'twitter' : channel === 'LinkedIn' ? 'linkedin' : channel.toLowerCase();

      const newPostData: Record<string, unknown> = {
        caption: title,
        topic: title.slice(0, 200),
        category: platform,
        state: 'draft',
        platforms: [platform],
        workspace_id: workspaceId,
        risk_level: 'low',
        title,
        content: title,
        channel,
        status: 'draft',
      };
      if (brandId) newPostData.brand_id = brandId;

      const ok = await confirmAction({
        title: 'Create draft post',
        body: `Submit draft to backend?\nWorkspace: ${workspaceId}\nBrand: ${brandId || '(none)'}\nChannel: ${channel}`,
        confirmLabel: 'Create draft',
        minRole: 'operator',
      });
      if (!ok) return;
      const result = await runGovernedCommand('posts.create_draft', newPostData);
      if (!result.ok) throw new Error(result.message);
      showToast(`Draft created for ${channel}`);
      void fetchPosts();
    } catch (err: any) {
      showToast(`Error creating post: ${err?.message || err}`);
    }
  };

  const handleDryRun = async () => {
    const def = CONTROL_COMMANDS.find((c) => c.id === 'publish.dry_run');
    if (!def) {
      showToast('publish.dry_run command not registered in UI allowlist');
      return;
    }
    try {
      const result = await runControlCommand(def);
      showToast(result.message || (result.ok ? 'Dry-run acknowledged' : 'Dry-run failed'));
    } catch (err: any) {
      showToast(`Dry-run error: ${err?.message || 'failed'}`);
    }
  };

  return (
    <PageContainer>
      <div className="elite-posts-page">
      <PostsHeader isLive={!loading && postsLive && !postsError} />
      <ModuleTruthBar source="Content operations" detail={postsError
        ? "Posts source is unavailable. The last successful backend snapshot is retained for context and must be treated as stale."
        : "Posts and brand metadata are loaded from backend resources; publishing remains governed and the UI does not treat a draft or dry-run as a published outcome."} />
      {postsError && (
        <div role="alert" className="rounded-lg border border-amber-400/25 bg-amber-400/5 p-3 text-xs text-amber-200">
          <div className="font-semibold">Posts source unavailable · snapshot not current</div>
          <p className="mt-1 text-amber-100/80">{postsError}</p>
          <p className="mt-1 text-amber-100/60">
            {posts.length ? `Showing ${posts.length} previously observed post records${postsObservedAt ? ` · last successful read ${new Date(postsObservedAt).toLocaleString()}` : ''}. Refresh to verify current state.` : 'No successful post snapshot is available yet.'}
          </p>
        </div>
      )}
      {unidentifiedPosts > 0 && <p role="status" className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-xs text-amber-200">{unidentifiedPosts} backend post record(s) omitted because a stable post ID was missing. No synthetic post IDs were generated.</p>}

      <Card variant="glass" className="p-4 mb-2 font-mono text-xs space-y-2">
        <div className="flex items-center gap-2 text-slate-200 font-bold">
          <Shield className="w-4 h-4 text-cyan-400" />
          Publish policy
        </div>
        <p className="text-slate-500 leading-relaxed">{policyNote}</p>
        <div className="flex flex-wrap items-end gap-3 pt-1">
          <label className="block text-slate-400">
            Brand for drafts
            <select
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              className="mt-1 block min-w-[12rem] rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
            >
              <option value="">(none)</option>
              {brands.map((b) => {
                const id = String(b.id || b.brand_id || '');
                return <option key={id} value={id}>{b.name || id}</option>;
              })}
            </select>
            {brandsError && <span role="status" className="mt-1 block max-w-xs text-[10px] leading-4 text-amber-300">Brand inventory unavailable: {brandsError}. Draft creation remains available without a brand.</span>}
          </label>
          <div className="text-[10px] text-slate-600">
            Workspace: <span className="text-cyan-300">{workspaceId || '—'}</span>
            {loading ? ' · loading posts…' : ''}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button variant="secondary" onClick={() => void handleDryRun()}>
            Governed publish dry-run
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <PostsStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <PostList posts={posts} loading={loading} error={postsError} onRefresh={() => void fetchPosts()} onDeleted={() => void fetchPosts()} />
        </BentoItem>

        <BentoItem span="tall-3">
          <div className="space-y-4">
            <PostComposer onAddPost={handleAddPost} />
            <ChannelPerformance />
          </div>
        </BentoItem>
      </BentoGrid>
      </div>
    </PageContainer>
  );
}
