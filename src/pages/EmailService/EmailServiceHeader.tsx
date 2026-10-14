import { Badge } from '../../components/ui/Badge';
import { Mail, ShieldCheck } from 'lucide-react';

export function EmailServiceHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Mail className="w-5 h-5 text-cyan-400" />
          EMAIL RELAY & SMTP DISPATCH GATEWAY
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          High-throughput transactional mailers, DKIM/SPF verifications, and dispatch queues
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="emerald" size="md">
          <ShieldCheck className="w-3.5 h-3.5 mr-1 inline" /> DKIM / SPF Validated
        </Badge>
      </div>
    </div>
  );
}
