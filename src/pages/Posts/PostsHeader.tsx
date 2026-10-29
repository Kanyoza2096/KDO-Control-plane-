import { Badge } from '../../components/ui/Badge';
import { Share2 } from 'lucide-react';

export function PostsHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Share2 className="w-5 h-5 text-cyan-400" />
          CONTENT & OMNI-CHANNEL POSTS
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Automated broadcast scheduling, social distribution pipelines, and audience engagement
        </p>
      </div>
      <Badge variant="cyan" size="md">
        4 Channels Synced
      </Badge>
    </div>
  );
}
