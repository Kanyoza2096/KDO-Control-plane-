import { useMemo } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import {
  deriveTelemetryLink,
  formatAge,
  telemetryLabel,
} from '../../lib/observability';
import { getTelemetryMode } from '../../lib/featureFlags';
import { Blocks } from 'lucide-react';

/**
 * Plugins / Integrations — organs of the organism.
 * Live list from backend only; local toggle theater removed.
 */

type Organ = {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  healthy: boolean | null;
  eventsToday: number | null;
  latency: string | null;
};

function normalize(row: any, idx: number): Organ {
  const connected = Boolean(
    row.connected ?? row.enabled ?? row.active ?? row.healthy ?? row.ok ?? false
  );
  const healthy =
    typeof row.healthy === 'boolean'
      ? row.healthy
      : typeof row.ok === 'boolean'
        ? row.ok
        : null;
  return {
    id: String(row.id ?? row.name ?? row.platform ?? `org-${idx}`),
    name: String(row.name ?? row.platform ?? row.id ?? `Organ ${idx}`),
    category: String(row.category ?? row.kind ?? row.type ?? 'plugin'),
    description: String(row.description ?? row.summary ?? ''),
    connected,
    healthy,
    eventsToday:
      typeof row.eventsToday === 'number'
        ? row.eventsToday
        : typeof row.events_today === 'number'
          ? row.events_today
          : typeof row.events === 'number'
            ? row.events
            : null,
    latency:
      row.latency != null
        ? String(row.latency)
        : row.latency_ms != null
          ? `${row.latency_ms} ms`
          : null,
  };
}

export function IntegrationsPage() {
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);
  const integrationStatus = useStore((s) => s.integrationStatus);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
    forceDemo: getTelemetryMode() === 'demo',
  });

  const integQ = useBackendQuery(['integrations'], () => api.getIntegrations(), {
    refetchInterval: 20_000,
  });
  const pluginsQ = useBackendQuery(['plugins'], () => api.getPlugins(), {
    refetchInterval: 20_000,
  });

  const organs = useMemo(() => {
    const fromApi = [
      ...asList(integQ.data, ['integrations', 'items', 'data', 'services']),
      ...asList(pluginsQ.data, ['plugins', 'items', 'data']),
    ].map(normalize);

    if (fromApi.length) return fromApi;

    // Store fallback (still real observations, not seed marketing)
    if (Array.isArray(integrationStatus) && integrationStatus.length) {
      return integrationStatus.map((row: any, i: number) =>
        normalize(
          {
            id: row.id,
            name: row.platform ?? row.id,
            category: 'integration',
            healthy: row.healthy,
            connected: row.healthy,
          },
          i
        )
      );
    }
    return [] as Organ[];
  }, [integQ.data, pluginsQ.data, integrationStatus]);

  const connected = organs.filter((o) => o.connected).length;
  const loading = integQ.isLoading && pluginsQ.isLoading;
  const errored = integQ.isError && pluginsQ.isError;

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
              <Blocks className="w-5 h-5 text-cyan-400" />
              PLUGINS / ORGANS
            </h1>
            <Badge
              variant={
                link === 'live'
                  ? 'success'
                  : link === 'stale' || link === 'degraded'
                    ? 'warning'
                    : link === 'demo'
                      ? 'purple'
                      : 'default'
              }
              liveDot={link === 'live'}
            >
              {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
            </Badge>
            <Badge variant="cyan" size="sm">
              {organs.length ? `${connected} / ${organs.length} active` : '—'}
            </Badge>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Data-plane organs from backend — connect toggles are not simulated locally
          </p>
        </div>
      </div>

      {loading && (
        <div className="mt-4">
          <AwaitingTelemetry label="Loading plugins / integrations" />
        </div>
      )}
      {errored && (
        <div className="mt-4">
          <AwaitingTelemetry
            error={
              integQ.error?.message ||
              pluginsQ.error?.message ||
              'Integrations endpoints unreachable'
            }
          />
        </div>
      )}
      {!loading && !errored && organs.length === 0 && (
        <div className="mt-4">
          <AwaitingTelemetry
            label="No organs reported"
            detail="GET /integrations and /plugins returned empty"
          />
        </div>
      )}

      {organs.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
          {organs.map((item) => (
            <Card
              key={item.id}
              variant="glass"
              className="p-4 flex flex-col justify-between space-y-3 font-mono text-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5 font-semibold uppercase">
                    {item.category}
                  </span>
                  <Badge
                    variant={
                      item.healthy === false
                        ? 'error'
                        : item.connected
                          ? 'success'
                          : 'default'
                    }
                  >
                    {item.healthy === false
                      ? 'UNHEALTHY'
                      : item.connected
                        ? 'CONNECTED'
                        : 'DISCONNECTED'}
                  </Badge>
                </div>
                <h2 className="font-bold text-sm text-slate-100">{item.name}</h2>
                {item.description && (
                  <p className="text-slate-400 text-[11px] font-sans leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
              <div className="pt-2 border-t border-white/5 flex justify-between text-[11px] text-slate-400">
                <span>
                  Events:{' '}
                  <strong className="text-slate-200">
                    {item.eventsToday != null ? item.eventsToday : '—'}
                  </strong>
                </span>
                <span>
                  Latency:{' '}
                  <strong className="text-emerald-400">
                    {item.latency ?? '—'}
                  </strong>
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageContainer>
  );
}

export default IntegrationsPage;
