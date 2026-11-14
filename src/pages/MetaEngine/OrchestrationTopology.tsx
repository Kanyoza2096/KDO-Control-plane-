import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Network, ArrowRight } from 'lucide-react';

export function OrchestrationTopology() {
  const { data, isLoading, isError } = useBackendQuery(['meta', 'dependency-graph'], () => api.getMetaDependencyGraph());
  const payload: any = data?.data ?? data ?? {};
  const nodes = asList(payload, ['nodes', 'engines', 'services', 'items']).filter((node: any) => node && (node.id != null || node.node_id != null || node.name != null || node.engine != null));
  const edges = asList(payload, ['edges', 'links', 'dependencies']);

  return (
    <Card className="min-h-[280px]" glow={nodes.length ? 'cyan' : 'none'}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Network className="w-4 h-4 text-cyan-400" />
          <div>
            <h2 className="text-sm font-bold font-mono text-white uppercase tracking-wide">Engine dependency topology</h2>
            <p className="text-[11px] text-slate-500 font-mono">GET /meta/dependency-graph · backend truth only</p>
          </div>
        </div>
        <Badge variant={isError ? (nodes.length ? 'warning' : 'danger') : nodes.length ? 'cyan' : 'secondary'} size="sm">{isLoading && !nodes.length ? '…' : isError ? (nodes.length ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : `${nodes.length} nodes · ${edges.length} links`}</Badge>
      </div>

      {isError && !nodes.length ? <AwaitingTelemetry error="Meta dependency graph is unreachable" /> : isLoading && !nodes.length ? <AwaitingTelemetry label="Loading dependency graph" /> : !nodes.length ? (
        <AwaitingTelemetry label="No dependency topology reported" detail="The backend did not expose graph rows; no decorative topology is generated." />
      ) : (
        <div>{isError && <div className="mb-2 text-[10px] text-amber-300">Refresh failed · showing the last successful dependency snapshot.</div>}<div className="space-y-2 max-h-[330px] overflow-y-auto pr-1">
          {nodes.map((node: any) => {
            const id = String(node.id ?? node.node_id ?? node.name ?? node.engine);
            const name = String(node.name ?? node.engine ?? node.id ?? node.node_id);
            const status = String(node.status ?? node.health ?? 'unknown');
            const deps = node.dependencies ?? node.depends_on ?? node.inputs;
            return (
              <div key={id} className="rounded-xl border border-white/5 bg-slate-950/50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-sm text-slate-100 truncate">{name}</span>
                  <Badge variant={/healthy|ok|online|ready/i.test(status) ? 'success' : 'secondary'} size="sm">{status}</Badge>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-mono text-slate-500">
                  {Array.isArray(deps) && deps.slice(0, 6).map((d: any, j: number) => <span key={j} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-1">{String(d?.name ?? d?.id ?? d)} <ArrowRight className="w-3 h-3" /></span>)}
                  {!Array.isArray(deps) && <span>dependencies: {String(node.dependency_count ?? node.dependencies_count ?? '—')}</span>}
                  {node.latency_ms != null && <span>latency {node.latency_ms}ms</span>}
                </div>
              </div>
            );
          })}
        </div></div>
      )}
    </Card>
  );
}
