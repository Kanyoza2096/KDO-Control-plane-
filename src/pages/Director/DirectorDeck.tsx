import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { BrainCircuit, Compass, Cpu, Database, GitBranch, RefreshCw, Rows2, Rows3, ShieldCheck, TerminalSquare, X } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { cn } from '../../lib/utils';
import type { DirectorCore } from './useDirectorCore';
import { DirectorSituationView } from './DirectorSituationView';
import { DirectorMissionsView } from './DirectorMissionsView';
import { DirectorDecisionsView } from './DirectorDecisionsView';
import { DirectorEnginesView } from './DirectorEnginesView';
import { DirectorMemoryView } from './DirectorMemoryView';
import { DirectorGovernanceView } from './DirectorGovernanceView';
import { DirectorCommandPalette, type DirectorMode } from './DirectorCommandPalette';
import { Badge, formatDateTime, formatRelative, isSourcePending, sourceTone } from './DirectorDeckPrimitives';

const DirectorWorkspace = lazy(() => import('./DirectorWorkspace').then((module) => ({ default: module.DirectorWorkspace })));

const MODES: Array<{ id: DirectorMode; label: string; icon: typeof Compass }> = [
  { id: 'situation', label: 'Situation', icon: Compass },
  { id: 'missions', label: 'Missions', icon: GitBranch },
  { id: 'decisions', label: 'Decisions', icon: BrainCircuit },
  { id: 'engines', label: 'Engines', icon: Cpu },
  { id: 'memory', label: 'Memory', icon: Database },
  { id: 'governance', label: 'Governance', icon: ShieldCheck },
];

export function DirectorDeck({ core, initialMode = 'situation' }: { core: DirectorCore; initialMode?: DirectorMode }) {
  const [mode, setMode] = useState<DirectorMode>(initialMode);
  const [selectedMissionId, setSelectedMissionId] = useState('');
  const [selectedDecisionId, setSelectedDecisionId] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [operationsOpen, setOperationsOpen] = useState(false);
  const [density, setDensity] = useState<'comfortable' | 'compact'>(() => {
    try {
      return window.localStorage.getItem('kdo.director.density') === 'compact' ? 'compact' : 'comfortable';
    } catch {
      return 'comfortable';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('kdo.director.density', density);
    } catch {
      // Storage can be unavailable in a hardened browser context.
    }
  }, [density]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((current) => !current);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (paletteOpen || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const index = Number(event.key);
      if (Number.isInteger(index) && index >= 1 && index <= MODES.length) {
        event.preventDefault();
        setMode(MODES[index - 1].id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [paletteOpen]);

  useEffect(() => {
    setSelectedMissionId('');
    setSelectedDecisionId('');
  }, [core.workspaceId]);

  useEffect(() => {
    if (!operationsOpen) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOperationsOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [operationsOpen]);

  useEffect(() => {
    if (!core.missions?.length) {
      if (selectedMissionId) setSelectedMissionId('');
      return;
    }
    if (!selectedMissionId || !core.missions.some((mission) => mission.id === selectedMissionId)) {
      setSelectedMissionId(core.missions[0].id);
    }
  }, [core.missions, selectedMissionId]);

  useEffect(() => {
    if (!core.decisions?.length) {
      if (selectedDecisionId) setSelectedDecisionId('');
      return;
    }
    if (!selectedDecisionId || !core.decisions.some((decision) => decision.id === selectedDecisionId)) {
      setSelectedDecisionId(core.decisions[0].id);
    }
  }, [core.decisions, selectedDecisionId]);

  const openMission = useCallback((missionId: string) => {
    setSelectedMissionId(missionId);
    setMode('missions');
  }, []);

  const anyPending = core.sourceHealth.some(({ source }) => isSourcePending(source.state));
  const observationTone = core.degradedSources ? 'caution' : anyPending || core.refreshing ? 'loading' : 'active';
  const observationLabel = core.degradedSources
    ? `PARTIAL · ${core.degradedSources} DEGRADED`
    : anyPending || core.refreshing
      ? 'OBSERVING'
      : 'READS RESPONDED';

  const modeCounts = useMemo(() => ({
    missions: core.sources.missions.count,
    decisions: core.sources.decisions.count,
  }), [core.sources.missions.count, core.sources.decisions.count]);

  const lastRead = core.sourceHealth.reduce<number | null>((latest, { source }) => {
    if (source.readAt === null) return latest;
    return latest === null ? source.readAt : Math.max(latest, source.readAt);
  }, null);
  const sourceRailLabel = core.sourceHealth.map(({ label, source }) => `${label}: ${source.state}`).join(' · ');

  return (
    <PageContainer className="kdo-dd-page">
      <div className={cn('kdo-dd', density === 'compact' && 'is-compact')}>
        <header className="kdo-dd-topbar">
          <div className="kdo-dd-brand">
            <span className="kdo-dd-brand__mark"><BrainCircuit size={20} /></span>
            <div>
              <span className="kdo-dd-brand__eyebrow">KANYOZA DIGITAL ORGANISM</span>
              <h1 className="kdo-dd-brand__title">Director <span>executive command</span></h1>
            </div>
          </div>

          <div className="kdo-dd-topbar__meta">
            <span className={cn('kdo-dd-chip', !core.workspaceId && 'is-warning')}>
              <span>WORKSPACE</span><strong>{core.workspaceId || 'UNBOUND'}</strong>
            </span>
            <span className="kdo-dd-chip">
              <span>AUTHORITY</span><strong>{core.role}</strong>
            </span>
            <span className="kdo-dd-chip">
              <span>LAST READ</span><strong>{core.observedAt ? formatDateTime(core.observedAt) : 'TIME UNKNOWN'}</strong>
            </span>
            <Badge tone={observationTone} dot>{observationLabel}</Badge>
            <div className="kdo-dd-source-rail" role="img" aria-label={`Source observation states — ${sourceRailLabel}`}>
              <span className="kdo-dd-source-rail__label" aria-hidden="true">SOURCES</span>
              {core.sourceHealth.map(({ key, label, source }) => (
                <span
                  key={key}
                  className={cn('kdo-dd-source-rail__segment', `is-${sourceTone(source.state)}`)}
                  title={`${label}: ${source.state}`}
                />
              ))}
            </div>
          </div>

          <div className="kdo-dd-topbar__actions">
            <button type="button" className="kdo-dd-command-button" onClick={() => setPaletteOpen(true)}>
              <TerminalSquare size={14} /> <span>Commands</span> <kbd>⌘K</kbd>
            </button>
            <button type="button" className="kdo-dd-iconbutton" onClick={core.refreshAll} aria-label="Refresh Director evidence" title="Refresh Director evidence">
              <RefreshCw size={15} className={core.refreshing ? 'is-spinning' : ''} />
            </button>
            <button
              type="button"
              className="kdo-dd-iconbutton"
              onClick={() => setDensity((current) => current === 'compact' ? 'comfortable' : 'compact')}
              aria-label="Compact density"
              aria-pressed={density === 'compact'}
              title={density === 'compact' ? 'Use comfortable density' : 'Use compact density'}
            >
              {density === 'compact' ? <Rows3 size={15} /> : <Rows2 size={15} />}
            </button>
            <button type="button" className="kdo-dd-textbutton" onClick={() => setOperationsOpen(true)}>Operations</button>
          </div>
          <span className={cn('kdo-dd-refresh-line', core.refreshing && 'is-active')} aria-hidden="true" />
        </header>

        {!core.enabled && (
          <div className="kdo-dd-blocker" role="status">
            <ShieldCheck size={16} />
            <div>
              <strong>{core.credentialStatus === 'active' ? 'Workspace context required' : 'Active gateway session required'}</strong>
              <p>
                Director reads are workspace-scoped. No observation is shown until an authenticated
                session is bound to a workspace.
              </p>
            </div>
          </div>
        )}

        <nav className="kdo-dd-modes" aria-label="Director modes">
          {MODES.map(({ id, label, icon: Icon }, index) => (
            <button
              key={id}
              type="button"
              className={cn('kdo-dd-mode', mode === id && 'is-active')}
              onClick={() => setMode(id)}
              aria-current={mode === id ? 'page' : undefined}
              aria-keyshortcuts={String(index + 1)}
              title={`${label} · press ${index + 1}`}
            >
              <Icon size={15} />
              <span>{label}</span>
              {id === 'missions' && modeCounts.missions !== null && <small>{modeCounts.missions}</small>}
              {id === 'decisions' && modeCounts.decisions !== null && <small>{modeCounts.decisions}</small>}
            </button>
          ))}
        </nav>

        <main className="kdo-dd-main" aria-busy={core.refreshing}>
          <p className="kdo-dd-sr-only" aria-live="polite">Director mode: {MODES.find(({ id }) => id === mode)?.label ?? mode}</p>
          {mode === 'situation' && (
            <DirectorSituationView
              core={core}
              onOpenMission={openMission}
              onOpenMode={(next) => setMode(next)}
            />
          )}
          {mode === 'missions' && (
            <DirectorMissionsView
              core={core}
              selectedMissionId={selectedMissionId}
              onSelectMission={setSelectedMissionId}
              onOpenOperations={() => setOperationsOpen(true)}
            />
          )}
          {mode === 'decisions' && (
            <DirectorDecisionsView
              core={core}
              selectedDecisionId={selectedDecisionId}
              onSelectDecision={setSelectedDecisionId}
              onOpenGovernance={() => setMode('governance')}
            />
          )}
          {mode === 'engines' && <DirectorEnginesView core={core} />}
          {mode === 'memory' && <DirectorMemoryView />}
          {mode === 'governance' && <DirectorGovernanceView core={core} onOpenOperations={() => setOperationsOpen(true)} />}
        </main>

        <footer className="kdo-dd-footer">
          <span>Read-only observation unless a governed command is explicitly confirmed.</span>
          <span className="kdo-dd-keyhint">1–6 switch modes · ⌘K commands</span>
          <div className="kdo-dd-legend" aria-label="Status legend">
            <span><i className="is-verified" aria-hidden="true" />Verified</span>
            <span><i className="is-active" aria-hidden="true" />Observed</span>
            <span><i className="is-caution" aria-hidden="true" />Caution</span>
            <span><i className="is-danger" aria-hidden="true" />Unavailable</span>
            <span><i className="is-advisory" aria-hidden="true" />Advisory</span>
          </div>
          <span>Last read {formatRelative(lastRead)}</span>
        </footer>
      </div>

      <DirectorCommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectMode={setMode}
        onRefresh={core.refreshAll}
        onOpenOperations={() => setOperationsOpen(true)}
      />

      {operationsOpen && (
        <div className="kdo-dd-operations" role="dialog" aria-modal="true" aria-label="Detailed operations workspace">
          <div className="kdo-dd-operations__bar">
            <div>
              <span className="kdo-dd-eyebrow">DETAILED OPERATIONS · MIGRATION FALLBACK</span>
              <strong>Existing governed Director workspace · shared mission context, organism graph and Director conversation</strong>
            </div>
            <button type="button" className="kdo-dd-iconbutton" onClick={() => setOperationsOpen(false)} aria-label="Close detailed operations">
              <X size={16} />
            </button>
          </div>
          <div className="kdo-dd-operations__body">
            <Suspense fallback={<div className="kdo-dd-note">Loading detailed operations workspace…</div>}>
              <DirectorWorkspace />
            </Suspense>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
