import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { PostQualityItem } from './types';
import { FileText } from 'lucide-react';

interface PostQualityTableProps {
  posts: PostQualityItem[];
  selectedPostId: string;
  onSelectPost: (post: PostQualityItem) => void;
}

export function PostQualityTable({ posts, selectedPostId, onSelectPost }: PostQualityTableProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <FileText className="w-4 h-4 text-cyan-400" />
          Post Quality Audit Log
        </h2>
        <Badge variant="cyan" size="sm">
          {posts.length} POSTS AUDITED
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 text-[11px]">
              <th className="pb-2 font-medium">POST TITLE</th>
              <th className="pb-2 font-medium">PUBLISHED</th>
              <th className="pb-2 font-medium">OVERALL SCORE</th>
              <th className="pb-2 font-medium text-right">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {posts.map((post) => {
              const isSelected = post.id === selectedPostId;
              return (
                <tr
                  key={post.id}
                  onClick={() => onSelectPost(post)}
                  className={`hover:bg-white/[0.04] transition-colors cursor-pointer ${
                    isSelected ? 'bg-cyan-500/10 border-l-2 border-cyan-400' : ''
                  }`}
                >
                  <td className="py-2.5 font-bold text-slate-200">{post.postTitle}</td>
                  <td className="py-2.5 text-slate-400 text-[11px]">{post.publishedAt ? String(post.publishedAt) : 'UNKNOWN'}</td>
                  <td className="py-2.5">
                    <span
                      className={`font-bold ${
                        (post.overallScore ?? -1) >= 90
                          ? 'text-emerald-400'
                          : (post.overallScore ?? -1) >= 75
                          ? 'text-cyan-300'
                          : 'text-amber-400'
                      }`}
                    >
                      {post.overallScore == null ? 'UNKNOWN' : `${post.overallScore}/100`}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <Badge variant={isSelected ? 'cyan' : 'secondary'} size="sm">
                      {isSelected ? 'SELECTED' : 'INSPECT'}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
