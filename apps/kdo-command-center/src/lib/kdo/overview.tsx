'use client';

import { useKdo } from './provider';
import { isAuthorizationReady } from './session';
import type { AdapterResult } from './contracts';
import { KdoCard, KdoField, StatusPill, Unknown, formatNumber, formatTimestamp, formatUptime } from './ui';

function ResultNotice({ result }: { result: AdapterResult<unknown> | null }) {
  if (!result) return <p className="text-xs text-muted-foreground">Not requested.</p>;
  if (result.status === 'connected') return null;
  const tone = result.status === 'unauthorized' ? 'warning' : result.status === 'error' ? 'danger' : 'neutral';
  return (
    <div className="rounded border border-border/60 bg-secondary/30 p-2 text-xs text-muted-foreground">
      <StatusPill tone={tone}>{result.status.replace('_', ' ')}</StatusPill>
      <p className="mt-1.5 leading-5">{result.reason}</p>
    </div>
  );
}

function countHealthyServices(services: Record<string, unknown> | undefined): { total: number; healthy: number } | null {
  if (!services) return null;
  const entries = Object.values(services);
  let healthy = 0;
  for (const entry of entries) {
    if (entry === true) healthy += 1;
    else if (entry && typeof entry === 'object') {
      const rec = entry as Record<string, unknown>;
      if (rec.ok === true || rec.healthy === true) healthy += 1;
    }
  }
  return { total: entries.length, healthy };
}

export function KdoOverview() {
  const {
    phase, connection, connectionReason, session, systemHealth, deepHealth, dashboard, readModel, commands,
    lastRefresh, refresh,
  } = useKdo();

  const authReady = isAuthorizationReady(session);
  const services = countHealthyServices(dashboard?.status === 'connected' ? dashboard.data.services : undefined);
  const systemServices = systemHealth?.status === 'connected' && systemHealth.data.services
    ? Object.keys(systemHealth.data.services).length
    : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-foreground">Overview</h1>
          <p className="text-xs text-muted-foreground">KDO read-only projection. Missing values are Unknown, never zero.</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill tone={connection === 'connected' ? 'connected' : connection === 'unauthorized' ? 'warning' : 'danger'}>
            {phase === 'loading' ? 'connecting' : connection.replace('_', ' ')}
          </StatusPill>
          <button
            type="button"
            onClick={refresh}
            className="rounded border border-border px-2 py-1 text-2xs text-muted-foreground hover:bg-secondary"
          >
            Refresh
          </button>
        </div>
      </div>

      <KdoCard title="KDO gateway session" tone={connection === 'connected' ? 'success' : 'warning'}>
        <KdoField label="Gateway" value={connection.replace('_', ' ')} />
        {connectionReason ? <KdoField label="Reason" value={connectionReason} /> : null}
        <KdoField label="Session status" value={session?.status ?? <Unknown />} />
        <KdoField label="Role" value={session?.role ?? <Unknown />} />
        <KdoField label="Workspace" value={session?.workspaceId ?? <Unknown label="Not bound" />} />
        <KdoField label="Scopes" value={session ? session.scopes.length : <Unknown />} />
        <KdoField label="Authorization ready" value={authReady ? 'Yes' : session ? 'No' : <Unknown />} />
        <KdoField label="Last refresh" value={formatTimestamp(lastRefresh)} />
      </KdoCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <KdoCard
          title="Live dashboard"
          source={dashboard?.status === 'connected' ? dashboard.source : undefined}
          observedAt={dashboard?.status === 'connected' ? dashboard.observedAt : undefined}
          tone={dashboard?.status === 'connected' ? 'default' : 'warning'}
        >
          <ResultNotice result={dashboard} />
          {dashboard?.status === 'connected' ? (
            <>
              <KdoField label="Status" value={dashboard.data.status ?? <Unknown />} />
              <KdoField label="Version" value={dashboard.data.version ?? <Unknown />} />
              <KdoField label="Server time" value={dashboard.data.server_time ?? <Unknown />} />
              <KdoField label="Uptime" value={formatUptime(dashboard.data.uptime_seconds)} />
              <KdoField label="API calls today" value={formatNumber(dashboard.data.api_calls_today)} />
              <KdoField label="Posts published" value={formatNumber(dashboard.data.posts_published)} />
              <KdoField label="Messages today" value={formatNumber(dashboard.data.messages_today)} />
              <KdoField label="Active users" value={formatNumber(dashboard.data.active_users)} />
              <KdoField label="CPU %" value={formatNumber(dashboard.data.metrics?.resources?.cpu_percent)} />
              <KdoField label="Memory %" value={formatNumber(dashboard.data.metrics?.resources?.memory_percent)} />
              <KdoField label="Disk %" value={formatNumber(dashboard.data.metrics?.resources?.disk_percent)} />
              <KdoField
                label="Services healthy"
                value={services ? `${services.healthy} / ${services.total}` : <Unknown />}
              />
            </>
          ) : null}
        </KdoCard>

        <KdoCard
          title="System health"
          source={systemHealth?.status === 'connected' ? systemHealth.source : undefined}
          observedAt={systemHealth?.status === 'connected' ? systemHealth.observedAt : undefined}
          tone={systemHealth?.status === 'connected' ? 'default' : 'warning'}
        >
          <ResultNotice result={systemHealth} />
          {systemHealth?.status === 'connected' ? (
            <>
              <KdoField label="Status" value={systemHealth.data.status ?? <Unknown />} />
              <KdoField label="Version" value={systemHealth.data.version ?? <Unknown />} />
              <KdoField label="Uptime" value={formatUptime(systemHealth.data.uptime_seconds)} />
              <KdoField label="Services reported" value={systemServices ?? <Unknown />} />
            </>
          ) : null}
        </KdoCard>

        <KdoCard
          title="Deep health"
          source={deepHealth?.status === 'connected' ? deepHealth.source : undefined}
          observedAt={deepHealth?.status === 'connected' ? deepHealth.observedAt : undefined}
          tone={deepHealth?.status === 'connected' ? 'default' : 'warning'}
        >
          <ResultNotice result={deepHealth} />
          {deepHealth?.status === 'connected' ? (
            <>
              <KdoField label="Status" value={deepHealth.data.status ?? <Unknown />} />
              <KdoField label="Version" value={deepHealth.data.version ?? <Unknown />} />
              <KdoField label="Uptime" value={formatUptime(deepHealth.data.uptime_seconds)} />
              <KdoField
                label="Services healthy"
                value={deepHealth.data.services_healthy !== undefined && deepHealth.data.services_total !== undefined
                  ? `${deepHealth.data.services_healthy} / ${deepHealth.data.services_total}`
                  : <Unknown />}
              />
            </>
          ) : null}
        </KdoCard>

        <KdoCard
          title="Command registry"
          source={commands?.status === 'connected' ? commands.source : undefined}
          observedAt={commands?.status === 'connected' ? commands.observedAt : undefined}
          tone={commands?.status === 'connected' ? 'default' : 'warning'}
        >
          <ResultNotice result={commands} />
          {commands?.status === 'connected' ? (
            <>
              <KdoField label="Commands reported" value={commands.data.count === null ? <Unknown /> : formatNumber(commands.data.count)} />
              <div className="mt-2">
                <div className="text-2xs font-medium text-muted-foreground">Sample ids (observed)</div>
                {commands.data.sampleIds.length > 0 ? (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {commands.data.sampleIds.map((id) => (
                      <span key={id} className="rounded bg-secondary px-1.5 py-0.5 font-mono text-2xs text-foreground/80">{id}</span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-2xs text-muted-foreground/60">No ids observed in the response.</p>
                )}
              </div>
            </>
          ) : null}
        </KdoCard>
      </div>

      <KdoCard
        title="Command-center read model"
        source={readModel?.status === 'connected' ? readModel.source : undefined}
        observedAt={readModel?.status === 'connected' ? readModel.observedAt : undefined}
        tone={readModel?.status === 'connected' ? 'default' : 'warning'}
      >
        <ResultNotice result={readModel} />
        {readModel?.status === 'connected' ? (
          <>
            <KdoField label="Top-level keys" value={readModel.data.keys.length} />
            {readModel.data.keys.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {readModel.data.keys.map((key) => (
                  <span key={key} className="rounded bg-secondary px-1.5 py-0.5 font-mono text-2xs text-foreground/80">
                    {key}
                    {readModel.data.arrayLengths[key] !== undefined ? ` (${readModel.data.arrayLengths[key]})` : ''}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-2xs text-muted-foreground/60">The read model returned no keys.</p>
            )}
          </>
        ) : null}
      </KdoCard>
    </div>
  );
}
