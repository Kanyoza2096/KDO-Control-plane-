import { Badge } from '../../components/ui/Badge';
import { Mail } from 'lucide-react';

export function EmailServiceHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Mail className="w-5 h-5 text-cyan-400" />
          EMAIL SERVICE
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Review email activity returned by the connected backend. Sending and delivery controls are shown only when supported by an authoritative API.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="outline" size="md">
          Backend status only
        </Badge>
      </div>
    </div>
  );
}
