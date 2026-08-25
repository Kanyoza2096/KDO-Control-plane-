import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Github, RefreshCw, Plus } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface GitHubHeaderProps {
  onSync: () => void;
}

export function GitHubHeader({ onSync }: GitHubHeaderProps) {
  const { showToast } = useStore();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Github className="w-5 h-5 text-cyan-400" />
          GITHUB CONNECTOR & CI/CD PIPELINES
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Synchronized repositories, webhook triggers, CI workflow status, and automated deployment
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="cyan" size="md">
          Webhooks: ACTIVE
        </Badge>
        <Button onClick={onSync} variant="primary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />}>
          Sync Repositories
        </Button>
        <Button onClick={() => showToast('Repository connect wizard opened')} variant="secondary" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
          Add Repo
        </Button>
      </div>
    </div>
  );
}
