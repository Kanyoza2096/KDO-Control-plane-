import { useMemo } from 'react';
import { motion } from 'motion/react';
import { Activity, ChevronDown, Command, Maximize2, Minimize2, Monitor, Rows3, ScanLine, PanelRight } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useOperatorWorkspaceStore, type DensityMode } from '../../store/useOperatorWorkspaceStore';
import { PAGE_BY_ID, resolvePageId, type PageLevel } from '../../pages/registry';
import { getRouteTruth } from '../../lib/routeTruth';
import { cn } from '../../lib/utils';
import { createControlPlaneContext } from '../../contracts/controlPlaneConvergence';

const LEVEL_LABELS: Record<PageLevel, string> = {
  command: 'COMMAND',
  intelligence: 'INTELLIGENCE',
  organism: 'ORGANISM',
  operations: 'OPERATIONS',
  governance: 'GOVERNANCE',
};

const DENSITY_OPTIONS: Array<{ value: DensityMode; label: string; icon: typeof Rows3 }> = [
  { value: 'comfortable', label: 'Comfortable', icon: Rows3 },
  { value: 'compact', label: 'Compact', icon: ScanLine },
  { value: 'wallboard', label: 'Wallboard', icon: Monitor },
];

export function OperatorContextBar() {
  const currentPage = useStore((s) => s.currentPage);
  const workspaceId = useStore((s) => s.workspaceId);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const live = useStore((s) => s.isUsingLiveBackendData);
  const wsConnected = useStore((s) => s.wsConnected);
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen);
  const {
    density,
    focusMode,
    telemetryHudOpen,
    setDensity,
    toggleFocusMode,
    toggleTelemetryHud,
    toggleInspector,
  } = useOperatorWorkspaceStore();

  const page = PAGE_BY_ID[resolvePageId(currentPage)];
  const truth = getRouteTruth(currentPage);
  const contractLabel = truth.state === 'AUTHORITATIVE' ? 'AUTHORITATIVE'
    : truth.state === 'BACKEND_BOUND' ? 'BACKEND-BOUND'
      : truth.state === 'LEGACY_MUTATION' ? 'LEGACY MUTATION'
        : truth.state === 'LOCAL_TOOL' ? 'LOCAL TOOL'
          : truth.state === 'UNBOUND' ? 'UNBOUND' : 'UNKNOWN';
  const level = page?.level ?? 'command';
  const unifiedContext = createControlPlaneContext({ workspaceId: workspaceId ?? undefined, currentSurface: level === 'governance' ? 'governance' : level === 'operations' ? 'operations' : level === 'intelligence' ? 'workforce' : 'mission', truth: live ? 'LIVE' : 'UNKNOWN' });
  const syncLabel = useMemo(() => {
    if (!lastSyncAt) return 'NO SAMPLE';
    const age = Math.max(0, Math.floor((Date.now() - new Date(lastSyncAt).getTime()) / 1000));
    if (age < 60) return `${age}s ago`;
    return `${Math.floor(age / 60)}m ago`;
  }, [lastSyncAt]);

  return (
    <section className="operator-context-bar" aria-label="Operator workspace context">
      <div className="operator-context-primary">
        <div className="operator-breadcrumb" aria-label="Current control plane location">
          <span className="operator-breadcrumb-level">{LEVEL_LABELS[level]}</span>
          <span className="operator-breadcrumb-separator">/</span>
          <strong>{page?.label ?? 'Mission Control'}</strong>
        </div>
        <div className="operator-context-meta">
          <span className="operator-context-chip">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            {live ? 'AUTHORITATIVE FEED' : 'NO AUTHORITATIVE FEED'}
          </span>
          <span className="operator-context-chip">{wsConnected ? 'REALTIME LINKED' : 'REALTIME OFFLINE'}</span>
          <span className="operator-context-chip" title={truth.notes}>CONTRACT {contractLabel}</span>
          <span className="operator-context-chip">{workspaceId ? `WS ${workspaceId}` : 'WORKSPACE UNKNOWN'}</span>
          <span className="operator-context-chip" title={unifiedContext.schema}>CONTEXT {unifiedContext.authoritative ? 'AUTH' : 'PROJECTOR'}</span>
          <span className="operator-context-sync">SYNC {syncLabel}</span>
        </div>
      </div>

      <div className="operator-context-actions">
        <button
          type="button"
          className={cn('operator-context-hud-toggle', telemetryHudOpen && 'is-open')}
          onClick={toggleTelemetryHud}
          aria-expanded={telemetryHudOpen}
          aria-label={telemetryHudOpen ? 'Collapse telemetry HUD strips' : 'Expand telemetry HUD strips'}
          title="Toggle System Pulse & Authority Matrix strips"
        >
          <span>HUD</span>
          <ChevronDown className={cn('h-3 w-3 transition-transform', telemetryHudOpen && 'rotate-180')} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="operator-context-command"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Open operator command palette"
        >
          <Command className="h-3.5 w-3.5" aria-hidden="true" />
          <span>COMMAND</span>
          <kbd>⌘K</kbd>
        </button>

        <div className="operator-density" role="group" aria-label="Workspace density">
          {DENSITY_OPTIONS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              className={cn('operator-density-button relative', density === value && 'is-active')}
              onClick={() => setDensity(value)}
              aria-label={`${label} density`}
              aria-pressed={density === value}
              title={`${label} density`}
            >
              {density === value && (
                <motion.span
                  layoutId="kdo-density-pill"
                  className="kdo-density-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                />
              )}
              <Icon className="h-3.5 w-3.5 relative z-10" aria-hidden="true" />
            </button>
          ))}
        </div>

        <button
          type="button"
          className="operator-context-icon-button"
          onClick={toggleInspector}
          aria-label="Open operator inspector"
          title="Operator inspector · Ctrl+Shift+I"
        >
          <PanelRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          className="operator-context-icon-button"
          onClick={toggleFocusMode}
          aria-label={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
          aria-pressed={focusMode}
          title={focusMode ? 'Exit focus mode (Ctrl+\\)' : 'Focus mode (Ctrl+\\)'}
        >
          {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>
    </section>
  );
}
