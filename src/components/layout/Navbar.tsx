import { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { PAGE_BY_ID, resolvePageId } from '../../pages/registry';
import { useWebSocket } from '../../hooks/useWebSocket';
import { requestAuthoritativeSessionRefresh } from '../../lib/sessionAuthoritySync';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';
import { MissionClock, TelemetryWaveform } from '../ui/CommandPrimitives';
import { Command, Menu, BriefcaseBusiness, LogOut, Search, ShieldCheck, ChevronRight, Server, Sun, Moon, Keyboard } from 'lucide-react';

export function Navbar() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try { return window.localStorage.getItem('kdo-ui-theme') === 'light' ? 'light' : 'dark'; }
    catch { return 'dark'; }
  });
  useEffect(() => {
    document.documentElement.dataset.kdoTheme = theme;
    try { window.localStorage.setItem('kdo-ui-theme', theme); } catch { /* Theme remains usable for this session. */ }
  }, [theme]);
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen);
  const setIsAuthenticated = useStore((s) => s.setIsAuthenticated);
  const setCredentialSession = useStore((s) => s.setCredentialSession);
  const setMissionCenterOpen = useOperatorWorkspaceStore((s) => s.setMissionCenterOpen);
  const setShortcutsOpen = useOperatorWorkspaceStore((s) => s.setShortcutsOpen);
  const currentPage = useStore((s) => s.currentPage);
  const mobileNavOpen = useStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useStore((s) => s.setMobileNavOpen);
  const workspaceId = useStore((s) => s.workspaceId);
  const role = useStore((s) => s.operatorRole);
  const { isConnected, isPaused, togglePause } = useWebSocket();
  // Only an explicitly configured deployment label is authoritative. Vite's build mode
  // is deliberately not used because a production build may be deployed to staging.
  const configuredEnvironment = String(import.meta.env.VITE_KDO_ENVIRONMENT || '').trim().toLowerCase();
  const environmentTone = ['development', 'staging', 'production'].includes(configuredEnvironment)
    ? configuredEnvironment
    : 'unconfigured';
  const environmentLabel = environmentTone !== 'unconfigured'
    ? environmentTone.toUpperCase()
    : 'ENV UNCONFIGURED';

  const pageId = resolvePageId(currentPage);
  const pageTitle = PAGE_BY_ID[pageId]?.label || 'Mission Overview';
  const section = PAGE_BY_ID[pageId]?.level || 'command';

  return (
    <header className="kdo-topbar">
      <div className="kdo-topbar-left">
        <button type="button" onClick={() => setMobileNavOpen(!mobileNavOpen)} className="kdo-icon-button kdo-mobile-menu-button" aria-label="Toggle navigation" aria-controls="kdo-primary-navigation" aria-expanded={mobileNavOpen}>
          <Menu />
        </button>
        <div className="kdo-topbar-brand kdo-mobile-brand">
          <div className="kdo-brand-mark small"><span /><i /><b /></div>
          <strong>KDO</strong>
        </div>
        <div className="kdo-breadcrumb kdo-desktop-breadcrumb">
          <span>SYSTEM COMMAND CENTER</span><ChevronRight /><b>{section.toUpperCase()}</b><ChevronRight /><strong>{pageTitle}</strong>
        </div>
        <div className="kdo-mobile-page"><span>{section.toUpperCase()}</span><strong>{pageTitle}</strong></div>
      </div>

      <div className="kdo-topbar-center">
        <button type="button" className="kdo-command-trigger" onClick={() => setCommandPaletteOpen(true)}>
          <Search /><span>Search commands, evidence, workers…</span><kbd>⌘ K</kbd>
        </button>
      </div>

      <div className="kdo-topbar-right">
        <MissionClock className="hidden xl:inline-flex" />
        <button type="button" className="kdo-icon-button hidden sm:inline-flex" onClick={() => setShortcutsOpen(true)} aria-label="Keyboard shortcuts" title="Keyboard shortcut matrix (?)"><Keyboard aria-hidden="true" /></button>
        <button type="button" className="kdo-icon-button kdo-theme-toggle" onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>{theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}</button>
        <div className={`kdo-environment-chip ${environmentTone}`} aria-label={`Deployment environment: ${environmentLabel}`} title={configuredEnvironment ? `Configured environment: ${environmentLabel}` : 'Set VITE_KDO_ENVIRONMENT to identify this deployment explicitly'}>
          <Server aria-hidden="true" /><span>{environmentLabel}</span>
        </div>
        <div className="kdo-connection-pill" data-live={isConnected} role="status" aria-label={isConnected ? 'Realtime transport connected; this indicator does not verify backend health' : 'Realtime transport disconnected'} title={isConnected ? 'Realtime transport connected. This does not by itself verify backend health or command readiness.' : 'Realtime transport is disconnected. Backend state may be unknown.'}>
          <TelemetryWaveform live={isConnected} />
          <span>{isConnected ? 'TRANSPORT' : 'DISCONNECTED'}</span>
        </div>
        <button type="button" onClick={() => setMissionCenterOpen(true)} className="kdo-top-action kdo-desktop-action" aria-label="Open mission center"><BriefcaseBusiness /><span>Mission</span></button>
        <button type="button" onClick={() => setCommandPaletteOpen(true)} className="kdo-top-action kdo-desktop-action"><Command /><span>Commands</span></button>
        <div className="kdo-authority-chip kdo-desktop-detail"><ShieldCheck /><span>{role || 'OPERATOR'}</span><b>SESSION ACTIVE</b></div>
        <div className="kdo-workspace-chip kdo-desktop-detail" title={workspaceId ? `Workspace: ${workspaceId}` : 'No workspace selected'}><span>WORKSPACE</span><strong>{workspaceId ? workspaceId.slice(0, 12) : '—'}</strong></div>
        <button type="button" onClick={togglePause} className="kdo-icon-button kdo-mobile-realtime" aria-label={isPaused ? 'Resume realtime' : 'Pause realtime'} aria-pressed={isPaused} title={isPaused ? 'Resume realtime transport' : 'Pause realtime transport'}>
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${isConnected ? 'bg-cyan-400 motion-safe:animate-ping' : 'bg-slate-500'}`} />
        </button>
        <button type="button" onClick={async () => { try { await api.revokeSession(); } catch {} requestAuthoritativeSessionRefresh('logout'); setCredentialSession({ status: 'disconnected', scopes: [] }); setIsAuthenticated(false); }} className="kdo-icon-button" aria-label="Sign out"><LogOut /></button>
      </div>
    </header>
  );
}
