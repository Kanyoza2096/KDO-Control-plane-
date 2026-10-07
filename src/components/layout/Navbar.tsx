import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { PAGE_BY_ID, resolvePageId } from '../../pages/registry';
import { useWebSocket } from '../../hooks/useWebSocket';
import { requestAuthoritativeSessionRefresh } from '../../lib/sessionAuthoritySync';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';
import { Command, Wifi, WifiOff, Menu, BriefcaseBusiness, LogOut, Search, ShieldCheck, ChevronRight } from 'lucide-react';

export function Navbar() {
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen);
  const setIsAuthenticated = useStore((s) => s.setIsAuthenticated);
  const setCredentialSession = useStore((s) => s.setCredentialSession);
  const setMissionCenterOpen = useOperatorWorkspaceStore((s) => s.setMissionCenterOpen);
  const currentPage = useStore((s) => s.currentPage);
  const mobileNavOpen = useStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useStore((s) => s.setMobileNavOpen);
  const workspaceId = useStore((s) => s.workspaceId);
  const role = useStore((s) => s.credentialRole);
  const { isConnected, isPaused, togglePause } = useWebSocket();

  const pageId = resolvePageId(currentPage);
  const pageTitle = PAGE_BY_ID[pageId]?.label || 'Mission Overview';
  const section = PAGE_BY_ID[pageId]?.level || 'command';

  return (
    <header className="kdo-topbar">
      <div className="kdo-topbar-left">
        <button type="button" onClick={() => setMobileNavOpen(!mobileNavOpen)} className="kdo-icon-button kdo-mobile-menu-button" aria-label="Toggle navigation">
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
        <div className="kdo-connection-pill" data-live={isConnected}>
          {isConnected ? <Wifi /> : <WifiOff />}
          <span>{isConnected ? 'REALTIME' : 'DISCONNECTED'}</span>
          <i />
        </div>
        <button type="button" onClick={() => setMissionCenterOpen(true)} className="kdo-top-action kdo-desktop-action" aria-label="Open mission center"><BriefcaseBusiness /><span>Mission</span></button>
        <button type="button" onClick={() => setCommandPaletteOpen(true)} className="kdo-top-action kdo-desktop-action"><Command /><span>Commands</span></button>
        <div className="kdo-authority-chip kdo-desktop-detail"><ShieldCheck /><span>{role || 'OPERATOR'}</span><b>AUTHORIZED</b></div>
        <div className="kdo-workspace-chip kdo-desktop-detail"><span>WORKSPACE</span><strong>{workspaceId ? workspaceId.slice(0, 12) : '—'}</strong></div>
        <button type="button" onClick={togglePause} className="kdo-icon-button kdo-mobile-realtime" aria-label={isPaused ? 'Resume realtime' : 'Pause realtime'}>{isConnected ? <Wifi /> : <WifiOff />}</button>
        <button type="button" onClick={async () => { try { await api.revokeSession(); } catch {} requestAuthoritativeSessionRefresh('logout'); setCredentialSession({ status: 'disconnected', scopes: [] }); setIsAuthenticated(false); }} className="kdo-icon-button" aria-label="Sign out"><LogOut /></button>
      </div>
    </header>
  );
}
