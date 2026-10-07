import { ReactNode } from 'react';
import { Card } from './Card';
import { Badge } from './Badge';
import { cn } from '../../lib/utils';

export interface EvidenceMetric {
  label: string;
  value: ReactNode;
  detail?: string;
  state?: 'observed' | 'derived' | 'unknown' | 'error';
}

export function EvidenceMetricGrid({ metrics, className }: { metrics: EvidenceMetric[]; className?: string }) {
  return (
    <div className={cn('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3', className)}>
      {metrics.map((metric) => (
        <Card key={metric.label} variant="glass" className="p-4 min-h-[108px] border-slate-800/80">
          <div className="flex items-start justify-between gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">{metric.label}</span>
            <Badge variant={metric.state === 'error' ? 'danger' : metric.state === 'unknown' ? 'secondary' : metric.state === 'derived' ? 'amber' : 'success'} size="sm">
              {metric.state === 'derived' ? 'DERIVED' : metric.state === 'unknown' ? 'UNKNOWN' : metric.state === 'error' ? 'ERROR' : 'OBSERVED'}
            </Badge>
          </div>
          <div className="mt-3 font-mono text-xl font-semibold text-slate-100 break-words">{metric.value}</div>
          {metric.detail && <div className="mt-1 font-mono text-[10px] text-slate-600">{metric.detail}</div>}
        </Card>
      ))}
    </div>
  );
}
