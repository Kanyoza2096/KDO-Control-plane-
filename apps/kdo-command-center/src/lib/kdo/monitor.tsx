'use client';

import { useKdo } from './provider';
import { KdoCard, KdoField, StatusPill, formatNumber, formatTimestamp, formatUptime } from './ui';

export function KdoMonitor() {
  const { connection, systemHealth, deepHealth, readModel, lastRefresh, refresh } = useKdo();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-foreground">Monitor</h1>
          <p className="text-xs text-muted-foreground">Read-only KDO health projection.</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill tone={connection === 'connected' ? 'connected' : 'warning'}>
            {connection.replace('_', ' ')}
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

      <div className="grid gap-4 md:grid-cols-2">
        <KdoCard
          title="System health"
          source={systemHealth?.status === 'connected' ? systemHealth.source : undefined}
          observedAt={systemHealth?.status === 'connected' ? systemHealth.observedAt : undefined}
          tone={systemHealth?.status === 'connected' ? 'default' : 'warning'}
        >
          {systemHealth?.status === 'connected' ? (
            <>
              <KdoField label="Status" value={systemHealth.data.status ?? 'Unknown'} />
              <KdoField label="Version" value={systemHealth.data.version ?? 'Unknown'} />
              <KdoField label="Uptime" value={formatUptime(systemHealth.data.uptime_seconds)} />
              <KdoField label="Services reported" value={systemHealth.data.services ? Object.keys(systemHealth.data.services).length : 'Unknown'} />
            </>
          ) : (
            <p className="text-xs text-muted-foreground">{systemHealth?.status ? systemHealth.reason : 'Not requested.'}</p>
          )}
        </KdoCard>

        <KdoCard
          title="Deep health"
          source={deepHealth?.status === 'connected' ? deepHealth.source : undefined}
          observedAt={deepHealth?.status === 'connected' ? deepHealth.observedAt : undefined}
          tone={deepHealth?.status === 'connected' ? 'default' : 'warning'}
        >
          {deepHealth?.status === 'connected' ? (
            <>
              <KdoField label="Status" value={deepHealth.data.status ?? 'Unknown'} />
              <KdoField label="Version" value={deepHealth.data.version ?? 'Unknown'} />
              <KdoField label="Uptime" value={formatUptime(deepHealth.data.uptime_seconds)} />
              <KdoField
                label="Services healthy"
                value={deepHealth.data.services_healthy !== undefined && deepHealth.data.services_total !== undefined
                  ? `${deepHealth.data.services_healthy} / ${deepHealth.data.services_total}`
                  : 'Unknown'}
              />
            </>
          ) : (
            <p className="text-xs text-muted-foreground">{deepHealth?.status ? deepHealth.reason : 'Not requested.'}</p>
          )}
        </KdoCard>
      </div>

      <KdoCard
        title="Read model"
        source={readModel?.status === 'connected' ? readModel.source : undefined}
        observedAt={readModel?.status === 'connected' ? readModel.observedAt : undefined}
        tone={readModel?.status === 'connected' ? 'default' : 'warning'}
      >
        {readModel?.status === 'connected' ? (
          <>
            <KdoField label="Top-level keys" value={formatNumber(readModel.data.keys.length)} />
            <KdoField label="Last refresh" value={formatTimestamp(lastRefresh)} />
            <div className="mt-2 flex flex-wrap gap-1">
              {readModel.data.keys.map((key) => (
                <span key={key} className="rounded bg-secondary px-1.5 py-0.5 font-mono text-2xs text-foreground/80">
                  {key}
                  {readModel.data.arrayLengths[key] !== undefined ? ` (${readModel.data.arrayLengths[key]})` : ''}
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{readModel?.status ? readModel.reason : 'Not requested.'}</p>
        )}
      </KdoCard>
    </div>
  );
}
