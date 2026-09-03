import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Brain,
  Users,
  Radio,
  Cpu,
  Activity,
  Network,
  GitMerge,
  Terminal,
  ShieldCheck,
  FileCheck,
  Settings as SettingsIcon,
  Bot,
  Zap,
  ChevronDown,
  ChevronRight,
  Layers,
  AlertOctagon,
  Sparkles,
  Heart,
  Boxes,
  Beaker,
  KeyRound,
  Building2,
  User,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { formatUptime } from '../../utils/formatters';
import { useStore } from '../../store/useStore';
import {
  getVisiblePages,
  LEVEL_LABELS,
  type PageLevel,
  type PageDef,
} from '../../pages/registry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { normalizeHealth } from '../../lib/observability';

/** Icon map for registry page ids */
const PAGE_ICONS: Record<string, ReactNode> = {
  dashboard: <LayoutDashboard className="w-4 h-4" />,
  brain: <Brain className="w-4 h-4" />,
  council: <Users className="w-4 h-4" />,
  director: <Radio className="w-4 h-4" />,
  metaengine: <Cpu className="w-4 h-4" />,
  condition: <Activity className="w-4 h-4" />,
  aiengine: <Sparkles className="w-4 h-4" />,
  aichat: <Bot className="w-4 h-4" />,
  architecture: <Network className="w-4 h-4" />,
  circulation: <Heart className="w-4 h-4" />,
  pulse: <Activity className="w-4 h-4" />,
  workflows: <GitMerge className="w-4 h-4" />,
  incident: <AlertOctagon className="w-4 h-4" />,
  guardian: <ShieldCheck className="w-4 h-4" />,
  livelogs: <Terminal className="w-4 h-4" />,
  autonomous: <Zap className="w-4 h-4" />,
  security: <ShieldCheck className="w-4 h-4" />,
  audit: <FileCheck className="w-4 h-4" />,
  settings: <SettingsIcon className="w-4 h-4" />,
  integrations: <Boxes className="w-4 h-4" />,
  predictions: <Beaker className="w-4 h-4" />,
  apimanager: <KeyRound className="w-4 h-4" />,
  tenants: <Building2 className="w-4 h-4" />,
  users: <User className="w-4 h-4" />,
};

const LEVEL_ORDER: PageLevel[] = [
  'command',
  'intelligence',
  'organism',
  'operations',
  'governance',
];

function NeuralSyncIndicator({
  color = 'cyan',
}: {
  color?: 'cyan' | 'emerald' | 'purple' | 'rose' | 'amber';
}) {
  const colorMap = {
    cyan: { dot: 'bg-cyan-400', aura: 'bg-cyan-400/20' },
    emerald: { dot: 'bg-emerald-400', aura: 'bg-emerald-400/20' },
    purple: { dot: 'bg-purple-400', aura: 'bg-purple-400/20' },
    rose: { dot: 'bg-rose-400', aura: 'bg-rose-400/20' },
    amber: { dot: 'bg-amber-400', aura: 'bg-amber-400/20' },
  };
  const c = colorMap[color];
  return (
    <div className="relative flex items-center justify-center w-3 h-3 shrink-0">
      <div className={cn('absolute inset-0 rounded-full animate-ping opacity-25', c.aura)} />
      <div className={cn('w-1.5 h-1.5 rounded-full', c.dot)} />
    </div>
  );
}

export function Sidebar() {
  const mobileNavOpen = useStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useStore((s) => s.setMobileNavOpen);

  const currentPage = useStore((s) => s.currentPage);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const backendConfig = useStore((s) => s.backendConfig);
  const systemStatus = useStore((s) => s.systemStatus);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    command: true,
    intelligence: true,
    organism: true,
    operations: true,
    governance: true,
  });

  const pages = useMemo(() => getVisiblePages(), []);

  const sections = useMemo(() => {
    return LEVEL_ORDER.map((level) => ({
      id: level,
      title: LEVEL_LABELS[level].toUpperCase(),
      items: pages.filter((p) => p.level === level && p.tier !== 'experimental'),
    })).filter((s) => s.items.length > 0);
  }, [pages]);

  const healthQuery = useBackendQuery(['system-health-sidebar'], () => api.getSystemHealth(), {
    refetchInterval: 20_000,
    retry: 0,
  });

  const services = (healthQuery.data as any)?.services;
  let servicesHealthy = 0;
  let servicesTotal = 0;
  if (services && typeof services === 'object') {
    const entries = Object.entries(services);
    servicesTotal = entries.length;
    servicesHealthy = entries.filter(([, v]) => {
      if (typeof v === 'boolean') return v;
      if (v && typeof v === 'object') return Boolean((v as any).ok ?? (v as any).healthy);
      return false;
    }).length;
  }

  const health = normalizeHealth(
    systemStatus === 'operational' ? 'healthy' : systemStatus
  );
  const clusterOnline = health === 'healthy';
  const clusterDegraded = health === 'degraded' || health === 'warning' || health === 'stale';

  const toggle = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <>
      {/* Mobile backdrop */}
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] md:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <aside
        className={cn(
          // Mobile: fixed drawer; Desktop: static column
          'bg-[#0d111b]/95 backdrop-blur-md border-white/5 flex flex-col justify-between overflow-y-auto',
          'fixed md:static z-50 md:z-auto top-0 left-0 h-[100dvh] md:h-auto',
          'w-[min(86vw,18rem)] md:w-64 shrink-0',
          'p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]',
          'border-r',
          'md:min-h-[calc(100vh-61px)] md:max-h-none max-h-[100dvh]',
          'transition-transform duration-200 ease-out',
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        <div className="flex items-center justify-between mb-2 md:hidden px-1">
          <span className="text-xs font-mono font-bold text-slate-200 tracking-wider">NAVIGATION</span>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Close menu"
          >
            <ChevronRight className="w-5 h-5 rotate-180" />
          </button>
        </div>

        <div className="space-y-1 flex-1 overflow-y-auto overscroll-contain">
          {sections.map((section) => {
            const isOpen = expanded[section.id] !== false;
            return (
              <div key={section.id} className="mb-1">
                <button
                  type="button"
                  onClick={() => toggle(section.id)}
                  className="w-full flex items-center justify-between px-2 py-2 text-[10px] font-mono font-semibold tracking-wider text-slate-500 hover:text-slate-300 min-h-[40px]"
                >
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3 h-3 opacity-60" />
                    {section.title}
                  </span>
                  {isOpen ? (
                    <ChevronDown className="w-3 h-3" />
                  ) : (
                    <ChevronRight className="w-3 h-3" />
                  )}
                </button>
                {isOpen && (
                  <div className="space-y-0.5 mt-0.5">
                    {section.items.map((item: PageDef) => {
                      const isActive = currentPage === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setCurrentPage(item.id);
                            setMobileNavOpen(false);
                          }}
                          className={cn(
                            'w-full flex items-center gap-2.5 px-2.5 py-2.5 rounded-lg text-left text-xs font-mono transition-colors group min-h-[44px]',
                            isActive
                              ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20'
                              : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200 border border-transparent'
                          )}
                        >
                          <span
                            className={cn(
                              isActive ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'
                            )}
                          >
                            {PAGE_ICONS[item.id] || <Layers className="w-4 h-4" />}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 p-3 rounded-xl bg-[#1a1f2e] border border-white/5 text-xs font-mono">
          <div className="flex items-center justify-between text-slate-400 mb-1.5">
            <span>ORGANISM LINK</span>
            <span
              className={cn(
                'flex items-center gap-1.5 text-[11px]',
                clusterOnline
                  ? 'text-emerald-400'
                  : clusterDegraded
                    ? 'text-amber-400'
                    : 'text-rose-400'
              )}
            >
              <NeuralSyncIndicator
                color={clusterOnline ? 'emerald' : clusterDegraded ? 'amber' : 'rose'}
              />
              <span className="font-bold">
                {healthQuery.isLoading
                  ? '…'
                  : clusterOnline
                    ? 'HEALTHY'
                    : clusterDegraded
                      ? 'DEGRADED'
                      : health === 'unknown'
                        ? 'UNKNOWN'
                        : 'OFFLINE'}
              </span>
            </span>
          </div>
          <div className="text-[10px] text-slate-400 space-y-0.5">
            <div className="flex justify-between">
              <span>SERVICES:</span>
              <span className="text-slate-200">
                {healthQuery.isLoading
                  ? '—/—'
                  : servicesTotal > 0
                    ? `${servicesHealthy}/${servicesTotal}`
                    : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>UPTIME:</span>
              <span className="text-cyan-300 font-semibold">
                {formatUptime(
                  (healthQuery.data as any)?.uptime_seconds ?? backendConfig?.uptime_seconds
                )}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
