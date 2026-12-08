'use client';

import { getPanelCapability } from './capabilities';
import { NotConnectedPanel } from './not-connected';
import { KdoOverview } from './overview';
import { KdoMonitor } from './monitor';

/**
 * Capability gate. Only panels backed by a verified KDO contract render KDO
 * data. Everything else renders an explicit not-connected/disabled state and
 * never mounts the upstream panel (which would call disabled local APIs).
 */
export function PanelGate({ panelId }: { panelId: string }) {
  const capability = getPanelCapability(panelId);

  if (capability.status === 'connected') {
    if (panelId === 'overview') return <KdoOverview />;
    if (panelId === 'monitor') return <KdoMonitor />;
  }

  return <NotConnectedPanel capability={capability} />;
}
