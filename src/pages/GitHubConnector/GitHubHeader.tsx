import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Github } from 'lucide-react';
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
        <Badge variant="warning" size="md">
          WEBHOOK STATE: UNKNOWN
        </Badge>
        <Button onClick={() => showToast('Repository synchronization is not exposed by the backend contract yet. No local state was changed.')} variant="secondary" size="sm">
          Sync unavailable
        </Button>
        <Button onClick={() => showToast('Repository connection is not exposed by the backend contract yet.')} variant="secondary" size="sm">
          Add unavailable
        </Button>
      </div>
    </div>
  );
}
