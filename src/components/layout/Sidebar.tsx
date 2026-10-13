import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Bot,
  Brain,
  Boxes,
  Building2,
  ChevronDown,
  ChevronRight,
  Command,
  Cpu,
  FileCheck,
  GitMerge,
  Heart,
  KeyRound,
  Layers,
  LayoutDashboard,
  Network,
  Radio,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Terminal,
  User,
  Users,
  Zap,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { formatUptime } from '../../utils/formatters';
import { useStore } from '../../store/useStore';
import { getVisiblePages, LEVEL_LABELS, type PageLevel, type PageDef } from '../../pages/registry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { deriveSystemHealth, normalizeServiceHealth } from '../../lib/observability';

const PAGE_ICONS: Record<string, ReactNode> = {
  dashboard: <LayoutDashboard />,
  'system-command-center': <Command />,
  capabilities: <Command />,
  brain: <Brain />,
  council: <Users />,
  director: <Radio />,
  workforce: <Bot />,
  metaengine: <Cpu />,
  condition: <Activity />,
  aiengine: <Sparkles />,
  aichat: <Bot />,
  architecture: <Network />,
  circulation: <Heart />,
  pulse: <Activity />,
  workflows: <GitMerge />,
  incident: <AlertOctagon />,
  guardian: <ShieldCheck />,
  livelogs: <Terminal />,
  autonomous: <Zap />,
  security: <ShieldCheck />,
  audit: <FileCheck />,
  settings: <SettingsIcon />,
  integrations: <Boxes />,
  predictions: <Activity />,
  apimanager: <KeyRound />,
  tenants: <Building2 />,
  users: <User />,
};

const LEVEL_ORDER: PageLevel[] = ['command', 'intelligence', 'organism', 'operations', 'governance'];

const SECTION_META: Record<string, { code: string; tone: string }> = {
  command: { code: '01', tone: 'text-cyan-300' },
  intelligence: { code: '02', tone: 'text-violet-300' },
  organism: { code: '03', tone: 'text-emerald-300' },
  operations: { code: '04', tone: 'text-amber-300' },
  governance: { code: '05', tone: 'text-rose-300' },
};

function NeuralSyncIndicator({ state }: { state: 'live' | 'warn' | 'down' | 'stale' | 'unknown' }) {
  return (
    <span className="kdo-health-orb" data-state={state} aria-hidden="true">
      <span />
    </span>
  );
}

export function Sidebar() {
  const mobileNavOpen = useStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useStore((s) => s.setMobileNavOpen);
  const currentPage = useStore((s) => s.currentPage);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    command: true,
    intelligence: true,
    organism: false,
    operations: false,
    governance: false,
  });

  const pages = useMemo(() => getVisiblePages(), []);
  const sections = useMemo(
    () => LEVEL_ORDER.map((level) => ({
      id: level,
      title: LEVEL_LABELS[level].toUpperCase(),
      items: pages.filter((p) => p.level === level && p.tier !== 'experimental'),
    })).filter((s) => s.items.length),
    [pages],
  );

  const healthQuery = useBackendQuery(['system-health-sidebar'], () => api.getSystemHealth(), {
    refetchInterval: 20_000,
    retry: 0,
  });
  const healthData = healthQuery.data && typeof healthQuery.data === 'object' && !Array.isArray(healthQuery.data)
    ? healthQuery.data as Record<string, unknown> : null;
  const services = healthData?.services;
  const entries = services && typeof services === 'object' && !Array.isArray(services) ? Object.entries(services as Record<string, unknown>) : [];
  const servicesTotal = entries.length;
  const servicesHealthy = entries.filter(([, value]) => normalizeServiceHealth(value) === 'healthy').length;
  const sampleAgeMs = healthQuery.dataUpdatedAt > 0 ? Math.max(0, Date.now() - healthQuery.dataUpdatedAt) : null;
  const health = deriveSystemHealth(healthData?.status ?? healthData?.health, services, {
    sampleAgeMs,
    refreshFailed: healthQuery.isError,
  });
  const freshSample = Boolean(healthData && !healthQuery.isError && sampleAgeMs !== null && sampleAgeMs <= 45_000 && health !== 'unknown' && health !== 'stale');
  const online = health === 'healthy';
  const degraded = ['degraded', 'warning', 'stale'].includes(health);
  const critical = ['critical', 'unhealthy', 'offline'].includes(health);
  const healthLabel = healthQuery.isLoading && !healthData ? 'SYNCING'
    : online ? 'HEALTHY'
    : critical ? 'CRITICAL'
    : health === 'stale' ? 'STALE'
    : degraded ? 'DEGRADED'
    : 'UNKNOWN';
  const healthTone = online ? 'live' : critical ? 'down' : degraded ? 'warn' : health === 'stale' ? 'stale' : 'unknown';

  const navigate = (id: string) => {
    setCurrentPage(id);
    setMobileNavOpen(false);
  };

  return (
    <>
      <aside className={cn(
        'kdo-sidebar md:static md:block w-full md:w-[17.5rem] shrink-0',
        'md:min-h-[calc(100vh-68px)] md:max-h-none transition-opacity duration-200 ease-out',
        mobileNavOpen ? 'block opacity-100' : 'hidden md:block md:opacity-100',
      )}>
        <div className="kdo-sidebar-inner">
          <div className="kdo-mobile-nav-head md:hidden">
            <span>CONTROL NAVIGATION</span>
            <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation"><X /></button>
          </div>

          <div className="kdo-nav-brand">
            <div className="kdo-brand-mark"><span /><i /><b /></div>
            <div>
              <strong>KDO</strong>
              <span>SYSTEM COMMAND CENTER</span>
            </div>
            <span className="kdo-brand-live">OPS</span>
          </div>

          <button type="button" className="kdo-quick-command" onClick={() => useStore.getState().setCommandPaletteOpen(true)}>
            <Command /><span>Command anything…</span><kbd>⌘K</kbd>
          </button>

          <div className="kdo-nav-scroll">
            <button type="button" className={cn('kdo-nav-item kdo-nav-home', currentPage === 'dashboard' && 'is-active')} onClick={() => navigate('dashboard')}>
              <span className="kdo-nav-icon"><LayoutDashboard /></span><span>Mission Overview</span><em>↵</em>
            </button>

            {sections.map((section) => {
              const open = expanded[section.id] !== false;
              const meta = SECTION_META[section.id] || { code: '—', tone: 'text-slate-300' };
              return (
                <section key={section.id} className="kdo-nav-section">
                  <button type="button" className="kdo-nav-section-head" onClick={() => setExpanded((prev) => ({ ...prev, [section.id]: !open }))}>
                    <span><b>{meta.code}</b><i className={meta.tone}>{section.title}</i></span>
                    {open ? <ChevronDown /> : <ChevronRight />}
                  </button>
                  {open && <div className="kdo-nav-items">
                    {section.items.map((item: PageDef) => {
                      const active = currentPage === item.id;
                      return (
                        <button key={item.id} type="button" onClick={() => navigate(item.id)} className={cn('kdo-nav-item', active && 'is-active')}>
                          <span className="kdo-nav-icon">{PAGE_ICONS[item.id] || <Layers />}</span>
                          <span>{item.label}</span>
                          {active && <i className="kdo-nav-active-line" />}
                        </button>
                      );
                    })}
                  </div>}
                </section>
              );
            })}
          </div>

          <div className="kdo-sidebar-dock">
            <div className="kdo-dock-head">
              <span><NeuralSyncIndicator state={healthTone} /> SYSTEM HEALTH</span>
              <b className={healthTone}>{healthLabel}</b>
            </div>
            <div className="kdo-dock-grid">
              <div><span>Services</span><strong>{servicesTotal ? `${servicesHealthy}/${servicesTotal}` : 'UNKNOWN'}</strong></div>
              <div><span>Uptime</span><strong>{freshSample && typeof healthData?.uptime_seconds === 'number' ? formatUptime(healthData.uptime_seconds) : '—'}</strong></div>
              <div><span>Freshness</span><strong>{freshSample ? 'FRESH' : health === 'stale' ? 'STALE' : 'UNKNOWN'}</strong></div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
