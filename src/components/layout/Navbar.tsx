import { useStore } from '../../store/useStore';
import { PAGE_BY_ID, resolvePageId } from '../../pages/registry';
import { useWebSocket } from '../../hooks/useWebSocket';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { OrbitalRadarRing } from '../ui/LiveSystemIndicators';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';
import { Command, Wifi, WifiOff, Menu, BriefcaseBusiness } from 'lucide-react';

export function Navbar() {
  const setCommandPaletteOpen = useStore((s) => s.setCommandPaletteOpen);
  const setMissionCenterOpen = useOperatorWorkspaceStore((s) => s.setMissionCenterOpen);
  const currentPage = useStore((s) => s.currentPage);
  const mobileNavOpen = useStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useStore((s) => s.setMobileNavOpen);
  const { isConnected, isPaused, togglePause } = useWebSocket();

  const getPageTitle = (page: string) => {
    const id = resolvePageId(page);
    return PAGE_BY_ID[id]?.label || 'Control Plane';
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0d111b]/90 backdrop-blur-md border-b border-white/5 px-3 sm:px-4 md:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-2 min-w-0">
        {/* Mobile menu */}
        <button
          type="button"
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          className="md:hidden flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-white/10 bg-slate-900/80 text-slate-200 hover:text-white hover:bg-slate-800 shrink-0"
          aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={mobileNavOpen}
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <div className="hidden xs:block sm:block shrink-0">
            <OrbitalRadarRing size={36} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-bold tracking-wider text-sm text-white">KDO</span>
              <Badge
                variant="cyan"
                size="sm"
                liveDot
                className="hidden sm:inline-flex text-[10px] py-0.5 px-2 font-bold"
              >
                CONTROL
              </Badge>
            </div>
            <p className="text-[11px] font-mono text-slate-400 truncate max-w-[40vw] sm:max-w-none">
              {getPageTitle(currentPage)}
            </p>
          </div>
        </div>
      </div>

      {/* Desktop center strip — hidden on phone */}
      <div className="hidden lg:flex items-center gap-4 px-4 py-1.5 rounded-full bg-[#05060b]/90 border border-white/10 font-mono text-xs text-slate-300">
        <button
          type="button"
          onClick={togglePause}
          className="flex items-center gap-2 text-xs hover:text-white transition-colors cursor-pointer"
          title={isPaused ? 'Resume telemetry' : 'Pause telemetry'}
        >
          <span className="text-slate-500 font-semibold">FEED</span>
          <span className={isConnected ? 'text-emerald-400' : 'text-amber-400'}>
            {isConnected ? 'LIVE' : 'OFF'}
          </span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setMissionCenterOpen(true)}
          className="flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/30 text-xs font-mono text-slate-300 hover:text-white"
          aria-label="Open operator mission center"
        >
          <BriefcaseBusiness className="w-4 h-4 text-cyan-400" />
          <span className="hidden sm:inline">Mission</span>
        </button>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/30 text-xs font-mono text-slate-300 hover:text-white"
          aria-label="Open command palette"
        >
          <Command className="w-4 h-4 text-cyan-400" />
          <span className="hidden sm:inline">Commands</span>
          <kbd className="hidden md:inline text-[10px] px-1.5 py-0.5 rounded bg-white/10 border border-white/10 text-slate-300">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={togglePause}
          className="min-h-[44px] min-w-[44px] sm:min-w-0 flex items-center justify-center cursor-pointer"
          title={isPaused ? 'Connect telemetry' : 'Connected'}
          aria-label="Toggle telemetry"
        >
          <Badge
            variant={isConnected ? 'emerald' : 'amber'}
            size="sm"
            liveDot
            className="text-[10px] py-1 px-2 font-bold"
          >
            {isConnected ? (
              <span className="flex items-center gap-1">
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">LIVE</span>
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">OFF</span>
              </span>
            )}
          </Badge>
        </button>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => setCommandPaletteOpen(true)}
          className="text-xs min-h-[44px] px-2.5 sm:px-3 font-mono"
          aria-label="Open governed command palette"
        >
          <span className="hidden sm:inline">ACTIONS</span>
          <Command className="w-3.5 h-3.5 sm:hidden" />
        </Button>
      </div>
    </header>
  );
}
