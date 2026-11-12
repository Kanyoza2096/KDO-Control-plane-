import { Badge } from '../../components/ui/Badge';
import { Share2 } from 'lucide-react';
import { LiveStatusDot } from '../../components/ui/LiveStatusDot';

export function PostsHeader({ isLive = false }: { isLive?: boolean }) {
  return (
    <div className="elite-page-heading">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Share2 className="w-5 h-5 text-cyan-400" /> CONTENT & OMNI-CHANNEL POSTS <LiveStatusDot active={isLive} label="Posts backend responded successfully" />
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Governed content lifecycle · drafts, review, scheduling and publication evidence
        </p>
      </div>
      <Badge variant="secondary" size="md">CHANNEL STATE · BACKEND BOUND</Badge>
    </div>
  );
}
