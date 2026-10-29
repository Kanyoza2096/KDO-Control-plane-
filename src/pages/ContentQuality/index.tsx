import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { QualityHeader } from './QualityHeader';
import { PostQualityTable } from './PostQualityTable';
import { DimensionBreakdownCard } from './DimensionBreakdownCard';
import { SuggestionsAndWarnings } from './SuggestionsAndWarnings';
import { QualityHistoryChart } from './QualityHistoryChart';
import { PostQualityItem } from './types';
import { api } from '../../lib/apiClient';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

function finiteScore(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function ContentQualityPage() {
  const [posts, setPosts] = useState<PostQualityItem[]>([]);
  const [selectedPost, setSelectedPost] = useState<PostQualityItem | null>(null);

  const loadData = async () => {
    try {
      const qRes = await api.getQualityPosts();
      if (qRes?.posts) {
        const mapped: PostQualityItem[] = qRes.posts.map((p: any) => ({
          id: p.id,
          postTitle: p.title,
          overallScore: finiteScore(p.overall ?? p.overall_score),
          publishedAt: p.published_at ?? p.publishedAt ?? p.analyzed_at ?? p.analyzedAt ?? null,
          breakdown: {
            clarity: finiteScore(p.clarity),
            engagement: finiteScore(p.engagement),
            accuracy: finiteScore(p.accuracy),
            seoScore: finiteScore(p.seo ?? p.seo_score),
            toneAlignment: finiteScore(p.tone ?? p.tone_alignment),
          },
          suggestions: Array.isArray(p.suggestions) ? p.suggestions : [],
          warnings: Array.isArray(p.warnings) ? p.warnings : [],
        }));
        setPosts(mapped);
        if (!selectedPost && mapped.length > 0) {
          setSelectedPost(mapped[0]);
        }
      }
    } catch (err) {
      console.error('Error fetching quality analysis data:', err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const currentPost = selectedPost || posts[0] || null;
  const avgScore = posts.length
    ? (() => { const scores = posts.map((post) => post.overallScore).filter((score): score is number => score !== null); return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null; })()
    : null;

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['quality', 'live']}
        fetcher={() => api.getQualityPosts()}
        listKeys={['posts','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <QualityHeader avgScore={avgScore} />

      <EnterpriseFilterBar searchPlaceholder="Filter quality dimensions, clarity scores, SEO metrics or content warnings..." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <PostQualityTable
            posts={posts}
            selectedPostId={currentPost?.id ?? ''}
            onSelectPost={setSelectedPost}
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
            <div className="p-6 rounded-2xl border border-white/5 bg-white/[0.02] text-xs font-mono text-slate-500">Awaiting backend quality evidence.</div>
          )}
          <QualityHistoryChart />
        </div>
      </div>
    </PageContainer>
  );
}
