import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Repo } from './types';
import { GitCommit, GitPullRequest, ArrowUpRight, Star, GitFork } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface RepoListProps {
  repos: Repo[];
}

export function RepoList({ repos }: RepoListProps) {
  const { showToast } = useStore();

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
          Connected Repositories ({repos.length})
        </h2>
        <Badge variant="cyan" size="sm">
          AUTO-SYNC: ON
        </Badge>
      </div>

      <div className="space-y-3">
        {repos.map((repo, i) => (
          <div
            key={i}
            className="p-3.5 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-white/10 transition-colors"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-100">{repo.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5">
                  {repo.branch}
                </span>
              </div>
              <div className="text-slate-400 text-[11px] flex items-center gap-2">
                <GitCommit className="w-3.5 h-3.5 text-slate-500" />
                <span>{repo.lastCommit}</span>
              </div>
              <div className="flex items-center gap-4 text-[10px] text-slate-500 pt-1">
                <span className="flex items-center gap-1"><Star className="w-3 h-3 text-amber-400" /> {repo.stars} stars</span>
                <span className="flex items-center gap-1"><GitFork className="w-3 h-3 text-slate-400" /> {repo.forks} forks</span>
                <span className="flex items-center gap-1"><GitPullRequest className="w-3 h-3 text-cyan-400" /> {repo.openPRs} PRs</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Badge variant="success">CI PASSED</Badge>
              <Button size="sm" variant="secondary" onClick={() => showToast(`Opened CI run for ${repo.name}`)} icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                Actions
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
