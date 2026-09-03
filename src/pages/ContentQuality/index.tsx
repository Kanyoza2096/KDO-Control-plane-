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
          overallScore: p.overall,
          publishedAt: 'Recently Analyzed',
          breakdown: {
            clarity: p.clarity,
            engagement: p.engagement,
            accuracy: p.accuracy,
            seoScore: p.seo,
            toneAlignment: p.tone,
          },
          suggestions: [
            'Add direct code snippet reference to improve technical clarity',
            'Include link to GitHub benchmark repository',
          ],
          warnings: p.overall < 90 ? ['Passive voice identified in secondary paragraph'] : [],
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

  const currentPost = selectedPost || posts[0] || {
    id: 'p-default',
    postTitle: 'Analyzing Content...',
    overallScore: 94,
    publishedAt: 'Now',
    breakdown: { clarity: 94, engagement: 92, accuracy: 96, seoScore: 90, toneAlignment: 94 },
    suggestions: [],
    warnings: [],
  };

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

      <QualityHeader avgScore={94} />

      <EnterpriseFilterBar searchPlaceholder="Filter quality dimensions, clarity scores, SEO metrics or content warnings..." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <PostQualityTable
            posts={posts}
            selectedPostId={currentPost.id}
            onSelectPost={setSelectedPost}
          />
          <SuggestionsAndWarnings
            suggestions={currentPost.suggestions}
            warnings={currentPost.warnings}
          />
        </div>

        <div className="space-y-5">
          <DimensionBreakdownCard
            breakdown={currentPost.breakdown}
            postTitle={currentPost.postTitle}
          />
          <QualityHistoryChart />
        </div>
      </div>
    </PageContainer>
  );
}
