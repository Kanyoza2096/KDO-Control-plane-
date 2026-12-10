import { useEffect, useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { SourceReadout } from '../../components/system/SourceReadout';
import { QualityHeader } from './QualityHeader';
import { PostQualityTable } from './PostQualityTable';
import { DimensionBreakdownCard } from './DimensionBreakdownCard';
import { SuggestionsAndWarnings } from './SuggestionsAndWarnings';
import { QualityHistoryChart } from './QualityHistoryChart';
import { PostQualityItem } from './types';
import { api } from '../../lib/apiClient';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { useStore } from '../../store/useStore';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { deriveSourceState, readCollection } from '../../lib/sourceState';

function finiteScore(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function ContentQualityPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const q = useBackendQuery(
    ['quality', 'posts'],
    () => api.getQualityPosts(),
    { enabled: Boolean(workspaceId), refetchInterval: 5_000 }
  );

  const rows = useMemo(() => readCollection(q.data, ['posts', 'items', 'data']), [q.data]);
  const { posts, omitted } = useMemo(() => {
    const mapped: PostQualityItem[] = (rows ?? []).flatMap((p: any) => {
      const id = String(p?.id ?? p?.post_id ?? '').trim();
      if (!id) return [];
      return [{
        id,
        postTitle: String(p?.title ?? p?.topic ?? 'Title not supplied'),
        overallScore: finiteScore(p?.overall ?? p?.overall_score),
        publishedAt: p.published_at ?? p.publishedAt ?? p.analyzed_at ?? p.analyzedAt ?? null,
        breakdown: {
          clarity: finiteScore(p?.clarity),
          engagement: finiteScore(p?.engagement),
          accuracy: finiteScore(p?.accuracy),
          seoScore: finiteScore(p?.seo ?? p?.seo_score),
          toneAlignment: finiteScore(p?.tone ?? p?.tone_alignment),
        },
        suggestions: Array.isArray(p?.suggestions) ? p.suggestions : [],
        warnings: Array.isArray(p?.warnings) ? p.warnings : [],
      }];
    });
    return { posts: mapped, omitted: (rows?.length ?? 0) - mapped.length };
  }, [rows]);

  useEffect(() => {
    setSelectedId(null);
  }, [workspaceId]);

  const currentPost = posts.find((post) => post.id === selectedId) ?? posts[0] ?? null;
  const avgScore = posts.length
    ? (() => {
        const scores = posts.map((post) => post.overallScore).filter((score): score is number => score !== null);
        return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
      })()
    : null;

  const state = deriveSourceState({
    enabled: Boolean(workspaceId),
    isLoading: q.isLoading,
    isError: q.isError,
    hasData: q.data != null,
    count: rows?.length ?? null,
    shapeValid: q.data == null ? undefined : rows !== null,
  });
  const errorDetail = q.error?.message || 'The quality endpoint returned an unrecognized collection.';

  return (
    <PageContainer>
      <QualityHeader avgScore={avgScore} />

      <SourceReadout
        label="Content quality records"
        path="GET /quality/posts"
        state={state}
        observedAt={q.dataUpdatedAt || null}
        detail={state === 'ERROR' ? errorDetail : state === 'STALE' ? 'Refresh failed; the last successful quality snapshot is retained and may be stale.' : state === 'EMPTY' ? 'The backend returned an empty quality collection. No scores are simulated.' : undefined}
      />

      {omitted > 0 && (
        <p role="status" className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">
          {omitted} backend quality record(s) omitted because a stable post ID was missing. No synthetic IDs were generated.
        </p>
      )}
      {q.isError && posts.length > 0 && (
        <p role="status" className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">
          Refresh failed. Previously observed quality records remain visible and may be out of date.
        </p>
      )}

      <EnterpriseFilterBar searchPlaceholder="Filter quality dimensions, clarity scores, SEO metrics or content warnings..." />

      {state === 'LOADING' ? (
        <AwaitingTelemetry label="Loading content quality records" />
      ) : (state === 'ERROR' || state === 'UNAVAILABLE') && posts.length === 0 ? (
        <AwaitingTelemetry error={errorDetail} />
      ) : state === 'EMPTY' ? (
        <AwaitingTelemetry label="No quality records" detail="The backend returned an empty quality collection — not simulated" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <PostQualityTable
              posts={posts}
              selectedPostId={currentPost?.id ?? ''}
              onSelectPost={(post) => setSelectedId(post.id)}
            />
            <SuggestionsAndWarnings
              suggestions={currentPost?.suggestions ?? []}
              warnings={currentPost?.warnings ?? []}
            />
          </div>

          <div className="space-y-5">
            {currentPost ? (
              <DimensionBreakdownCard
                breakdown={currentPost.breakdown}
                postTitle={currentPost.postTitle}
              />
            ) : (
              <Card variant="glass" className="p-6 text-xs font-mono text-slate-500">
                Awaiting backend quality evidence.
              </Card>
            )}
            <QualityHistoryChart />
          </div>
        </div>
      )}
    </PageContainer>
  );
}
