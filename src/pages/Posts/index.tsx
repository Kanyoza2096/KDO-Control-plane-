import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { PostsHeader } from './PostsHeader';
import { PostsStats } from './PostsStats';
import { PostComposer } from './PostComposer';
import { PostList } from './PostList';
import { ChannelPerformance } from './ChannelPerformance';
import { PostItem } from './types';
import { api } from '../../lib/apiClient';
import { confirmAction } from '../../store/useConfirmStore';

export function PostsPage() {
  const { showToast } = useStore();
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const res = await api.getPosts();
      if (res && Array.isArray(res)) {
        setPosts(res);
      } else if (res?.data && Array.isArray(res.data)) {
        setPosts(res.data);
      } else {
        setPosts([]);
      }
    } catch {
      showToast('Failed to connect to Posts API, using fallback cache');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleAddPost = async (title: string, channel: 'X/Twitter' | 'LinkedIn' | 'Discord' | 'Blog') => {
    try {
      const newPostData = {
        title,
        channel,
        status: 'scheduled',
        impressions: 0,
        likes: 0,
        scheduledTime: 'In 2 hours'
      };
      const ok = await confirmAction({
        title: 'Create post',
        body: 'Submit this post to the Kanyoza backend?',
        confirmLabel: 'Create',
        minRole: 'operator',
      });
      if (!ok) return;
      await api.createPost(newPostData);
      showToast(`Post successfully queued via Kanyoza Engine to ${channel}`);
      fetchPosts();
    } catch (err: any) {
      showToast(`Error creating post: ${err.message}`);
    }
  };

  return (
    <PageContainer>
      <PostsHeader />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <PostsStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <PostList posts={posts} />
        </BentoItem>

        <BentoItem span="tall-3">
          <div className="space-y-4">
            <PostComposer onAddPost={handleAddPost} />
            <ChannelPerformance />
          </div>
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}
