import {
  LayoutDashboard,
  AlertOctagon,
  Zap,
  Settings as SettingsIcon,
  Menu,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useStore } from '../../store/useStore';

/**
 * Phone-only primary navigation.
 * Quick jumps: Mission Control · Incidents · Autonomy · Settings · More (opens drawer).
 */
const TABS = [
  { id: 'dashboard', label: 'Mission', icon: LayoutDashboard },
  { id: 'incident', label: 'Incidents', icon: AlertOctagon },
  { id: 'autonomous', label: 'Autonomy', icon: Zap },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
] as const;

export function MobileBottomNav() {
  const currentPage = useStore((s) => s.currentPage);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const setMobileNavOpen = useStore((s) => s.setMobileNavOpen);
  const mobileNavOpen = useStore((s) => s.mobileNavOpen);

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#0d111b]/95 backdrop-blur-md"
      style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))' }}
      aria-label="Primary"
    >
      <div className="grid grid-cols-5 gap-0.5 px-1 pt-1">
        {TABS.map((tab) => {
          const active = currentPage === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setCurrentPage(tab.id);
                setMobileNavOpen(false);
              }}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-h-[52px] rounded-xl text-[10px] font-mono transition-colors',
                active
                  ? 'text-cyan-300 bg-cyan-500/10'
                  : 'text-slate-500 hover:text-slate-300'
              )}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className={cn('w-5 h-5', active && 'text-cyan-400')} />
              <span className="truncate max-w-[4.5rem]">{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          className={cn(
            'flex flex-col items-center justify-center gap-0.5 min-h-[52px] rounded-xl text-[10px] font-mono transition-colors',
            mobileNavOpen
              ? 'text-cyan-300 bg-cyan-500/10'
              : 'text-slate-500 hover:text-slate-300'
          )}
          aria-label="Open full navigation"
          aria-expanded={mobileNavOpen}
        >
          <Menu className="w-5 h-5" />
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}
