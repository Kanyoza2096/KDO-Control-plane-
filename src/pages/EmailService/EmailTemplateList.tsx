import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { FileText, Sparkles } from 'lucide-react';

export function EmailTemplateList() {
  const templates = [
    { name: 'CRITICAL_SECURITY_ALERT', category: 'Security Sentry', engine: 'Handlebars + MJML' },
    { name: 'ALERT_TRANSACTION_SUMMARY', category: 'FinOps Ledger', engine: 'Handlebars + MJML' },
    { name: 'OPS_DAILY_DIGEST', category: 'Observability', engine: 'React-Email TSX' },
    { name: 'INVOICE_BILLING_SUMMARY', category: 'Tenancy', engine: 'React-Email TSX' },
  ];

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-purple-400" />
          <span className="font-bold text-slate-200 uppercase tracking-wider">
            Verified Email Templates
          </span>
        </div>
        <Badge variant="purple" size="sm">
          MJML + REACT
        </Badge>
      </div>

      <div className="space-y-2">
        {templates.map((tpl, i) => (
          <div key={i} className="p-2 rounded-lg bg-slate-950/60 border border-white/5 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-cyan-300 font-bold">{tpl.name}</span>
              <div className="text-[10px] text-slate-400">{tpl.category}</div>
            </div>
            <span className="text-[10px] text-slate-500">{tpl.engine}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
