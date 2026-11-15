import { Badge } from '../../components/ui/Badge';
import { Github } from 'lucide-react';

export function GitHubHeader() {
  return (
    <header className="elite-page-heading">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono"><Github className="w-5 h-5 text-cyan-400" /> GITHUB CONNECTOR &amp; CI/CD</h1>
        <p className="text-xs text-slate-400 font-mono mt-1">Repository inventory, workflow evidence and governed security operations for connected repositories.</p>
        <p className="mt-2 max-w-3xl text-[10px] leading-5 text-slate-500">Repository mutations, webhook setup and manual sync remain unavailable until their own governed connector commands are exposed. Security scanning is available through the existing Guardian command.</p>
      </div>
      <Badge variant="warning">WEBHOOK STATE · UNKNOWN</Badge>
    </header>
  );
}
