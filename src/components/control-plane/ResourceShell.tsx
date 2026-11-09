import type { ReactNode } from 'react';
import { Activity, CheckCircle2, Clock3, ShieldCheck, TriangleAlert } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ResourceHealth = 'healthy' | 'degraded' | 'blocked' | 'unknown' | 'stale';
export type ResourceCertification = 'active' | 'certified' | 'bound' | 'not_bound' | 'revoked' | 'unknown';
export type ResourceContractStatus = 'authoritative' | 'backend-bound' | 'legacy-mutation' | 'unbound';

export interface ResourceSummary {
  kind: string;
  id: string;
  name: string;
  description?: string;
  health?: ResourceHealth;
  certification?: ResourceCertification;
  workspaceId?: string;
  observedAt?: string;
  contractStatus?: ResourceContractStatus;
}

export interface ResourceTab {
  id: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

interface ResourceShellProps {
  resource: ResourceSummary;
  tabs: ResourceTab[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

const healthTone: Record<ResourceHealth, string> = {
  healthy: 'border-emerald-400/20 bg-emerald-400/5 text-emerald-300',
  degraded: 'border-amber-400/20 bg-amber-400/5 text-amber-300',
  blocked: 'border-red-400/20 bg-red-400/5 text-red-300',
  stale: 'border-violet-400/20 bg-violet-400/5 text-violet-300',
  unknown: 'border-slate-400/20 bg-slate-400/5 text-slate-400',
};

const certTone: Record<ResourceCertification, string> = {
  active: 'text-emerald-300',
  certified: 'text-cyan-300',
  bound: 'text-sky-300',
  not_bound: 'text-amber-300',
  revoked: 'text-red-300',
  unknown: 'text-slate-400',
};

const contractTone: Record<ResourceContractStatus, string> = {
  authoritative: 'text-emerald-300',
  'backend-bound': 'text-cyan-300',
  'legacy-mutation': 'text-amber-300',
  unbound: 'text-rose-300',
};

function label(value: string) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ResourceShell({ resource, tabs, activeTab, onTabChange, actions, children, className }: ResourceShellProps) {
  const health = resource.health ?? 'unknown';
  const certification = resource.certification ?? 'unknown';
  const contractStatus = resource.contractStatus;
  const tab = activeTab ?? tabs[0]?.id;

  return (
    <section className={cn('kdo-resource-shell w-full min-w-0', className)} data-resource-kind={resource.kind} data-resource-id={resource.id}>
      <header className="kdo-resource-header border-b border-white/8 bg-slate-950/35">
        <div className="kdo-resource-identity mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-4 md:px-6 md:py-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                <span>{label(resource.kind)}</span><span aria-hidden>·</span><span className="truncate">{resource.id}</span>
              </div>
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-cyan-400/15 bg-cyan-400/5 text-cyan-300">
                  <Activity className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h1 className="truncate text-xl font-semibold tracking-tight text-slate-100 sm:text-2xl">{resource.name}</h1>
                  {resource.description && <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-400">{resource.description}</p>}
                </div>
              </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>

          <div className="kdo-resource-status-rail mt-4 flex flex-wrap items-center gap-2">
            <span className={cn('kdo-vx-status', healthTone[health])}>
              {health === 'healthy' ? <CheckCircle2 className="h-3.5 w-3.5" /> : health === 'blocked' ? <TriangleAlert className="h-3.5 w-3.5" /> : <Activity className="h-3.5 w-3.5" />}
              {label(health)}
            </span>
            <span className={cn('kdo-vx-status border-white/8 bg-white/[0.02]', certTone[certification])}>
              <ShieldCheck className="h-3.5 w-3.5" /> {label(certification)}
            </span>
            {resource.contractStatus && <span className={cn('kdo-vx-status border-white/8 bg-white/[0.02]', contractTone[resource.contractStatus])}>Contract: {label(resource.contractStatus)}</span>}
            {resource.workspaceId && <span className="kdo-vx-status text-slate-500">Workspace: {resource.workspaceId}</span>}
            {resource.observedAt && <span className="kdo-vx-meta inline-flex items-center gap-1.5"><Clock3 className="h-3 w-3" /> Observed {resource.observedAt}</span>}
          </div>
        </div>

        {tabs.length > 0 && (
          <nav className="kdo-resource-tabs mx-auto w-full max-w-[1600px] overflow-x-auto px-3 sm:px-4 md:px-6" aria-label={`${resource.name} views`}>
            <div className="flex min-w-max gap-1 pb-px">
              {tabs.map((item) => {
                const selected = item.id === tab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={item.disabled}
                    aria-current={selected ? 'page' : undefined}
                    onClick={() => onTabChange?.(item.id)}
                    className={cn(
                      'min-h-11 border-b-2 px-3 text-[11px] font-semibold transition-colors',
                      selected ? 'border-cyan-400 text-cyan-200' : 'border-transparent text-slate-500 hover:text-slate-300',
                      item.disabled && 'cursor-not-allowed opacity-40'
                    )}
                  >
                    {item.label}{typeof item.count === 'number' && <span className="ml-1.5 text-[10px] text-slate-600">{item.count}</span>}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <div className="kdo-resource-body mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-4 sm:py-5 md:px-6 md:py-6">
        {children}
      </div>
    </section>
  );
}
