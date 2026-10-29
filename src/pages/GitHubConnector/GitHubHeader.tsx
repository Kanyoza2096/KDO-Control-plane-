import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Github } from 'lucide-react';

export function GitHubHeader() {
  return <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono"><Github className="w-5 h-5 text-cyan-400"/>GITHUB CONNECTOR &amp; CI/CD</h1><p className="text-xs text-slate-400 font-mono mt-0.5">Repository records and CI status reported by the connected backend.</p></div><div className="flex items-center gap-2"><Badge variant="warning">WEBHOOK STATE: UNKNOWN</Badge><Button disabled variant="secondary" size="sm">Sync contract unavailable</Button><Button disabled variant="secondary" size="sm">Connect contract unavailable</Button></div></div>;
}
