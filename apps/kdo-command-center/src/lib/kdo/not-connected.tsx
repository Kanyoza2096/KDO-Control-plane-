'use client';

import { Button } from '@/components/ui/button';
import { useKdo } from './provider';
import { getKdoSignInUrl } from './mode';
import type { PanelCapability } from './capabilities';
import { KdoCard, KdoField, StatusPill } from './ui';

export function NotConnectedPanel({ capability }: { capability: PanelCapability }) {
  const { connection, connectionReason, refresh, phase } = useKdo();
  const disabled = capability.status === 'disabled';

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-foreground">{capability.label}</h1>
          <p className="text-xs text-muted-foreground">Upstream panel preserved in the navigation catalogue.</p>
        </div>
        <StatusPill tone={disabled ? 'danger' : 'warning'}>
          {disabled ? 'Disabled for KDO' : 'Not connected'}
        </StatusPill>
      </div>

      <KdoCard title={disabled ? 'This panel is disabled' : 'This panel is not connected to KDO'}>
        <p className="text-sm leading-6 text-muted-foreground">{capability.reason}</p>
        {connection === 'unauthorized' ? (
          <p className="mt-3 text-sm leading-6 text-amber-300">
            KCPG reported no active session. Sign in through the KDO control plane, then refresh.
          </p>
        ) : null}
        {connection === 'not_connected' && connectionReason ? (
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{connectionReason}</p>
        ) : null}
      </KdoCard>

      <KdoCard title="Integration contract">
        <KdoField label="Disposition" value={capability.disposition} />
        <KdoField label="Data source" value={capability.dataSource} />
        <KdoField label="Contract status" value={capability.contract} />
        <KdoField label="Permission requirement" value={capability.permission} />
        <KdoField label="Next integration action" value={capability.nextAction} />
      </KdoCard>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={refresh} disabled={phase === 'loading'}>
          {phase === 'loading' ? 'Refreshing…' : 'Refresh KDO connection'}
        </Button>
        <Button variant="ghost" size="sm" asChild>
          <a href={getKdoSignInUrl()}>Open KDO Control Center</a>
        </Button>
      </div>

      <p className="text-2xs leading-5 text-muted-foreground/60">
        No metrics, presence, task state, activity, cost, health, evidence, schedules, or approvals are
        fabricated here. Unknown or unconnected data is shown as unavailable, never as zero.
      </p>
    </div>
  );
}
