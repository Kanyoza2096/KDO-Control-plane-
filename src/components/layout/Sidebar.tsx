import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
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
  Code2,
  Cpu,
  CreditCard,
  FileKey2,
  FlaskConical,
  LifeBuoy,
  FileCheck,
  FileCheck2,
  GitMerge,
  Heart,
  KeyRound,
  Layers,
  LayoutDashboard,
  Network,
  Radio,
  Search,
  X as ClearSearch,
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
import { getVisiblePages, PAGE_BY_ID, LEVEL_LABELS, type PageLevel, type PageDef } from '../../pages/registry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { normalizeHealth } from '../../lib/observability';
import { useOperatorWorkspaceStore, type OwnerWorkspaceMode } from '../../store/useOperatorWorkspaceStore';
import { getPageContractAlignment } from '../../lib/pageContractAlignment';

const PAGE_ICONS: Record<string, ReactNode> = {
  dashboard: <LayoutDashboard />,
  'command-intake': <Command />,
  'organism-intelligence': <Network />,
  'system-command-center': <Command />,
  'system-situation': <Activity />,
  'reliability-operations': <AlertOctagon />,
  'approval-workbench': <FileCheck />,
  'ai-control-plane': <Brain />,
  'workforce-operations': <Bot />,
  'connector-fabric': <Boxes />,
  'reconciliation-desk': <GitMerge />,
  execution: <Terminal />,
  'software-engineering': <Code2 />,
  'system-testing-engine': <FlaskConical />,
  capabilities: <Command />,
  brain: <Brain />,
  dataflow: <Network />,
  switch: <Zap />,
  council: <Users />,
  director: <Radio />,
  'skill-ecosystem': <Layers />,
  workforce: <Bot />,
  metaengine: <Cpu />,
  condition: <Activity />,
  aiengine: <Sparkles />,
  aichat: <Network />,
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
  'knowledge-evidence-review': <FileCheck2 />,
  settings: <SettingsIcon />,
  integrations: <Boxes />,
  predictions: <Activity />,
  apimanager: <KeyRound />,
  tenants: <Building2 />,
  users: <User />,
  'customer-organization': <Building2 />,
  'customer-billing': <CreditCard />,
  'customer-support': <LifeBuoy />,
  'customer-team': <Users />,
  'customer-privacy': <FileKey2 />,
  'customer-activity': <Activity />,
  'customer-workflow-preview': <FlaskConical />,
};

const LEVEL_ORDER: PageLevel[] = ['command', 'intelligence', 'organism', 'operations', 'governance'];

const SECTION_META: Record<string, { code: string; tone: string }> = {
  command: { code: '01', tone: 'text-cyan-300' },
  intelligence: { code: '02', tone: 'text-cyan-200' },
  organism: { code: '03', tone: 'text-emerald-300' },
  operations: { code: '04', tone: 'text-amber-300' },
  governance: { code: '05', tone: 'text-slate-300' },
};

function ContractDot({ pageId }: { pageId: string }) {
  const contract = getPageContractAlignment(pageId);
  return (
    <span
      className="kdo-nav-contract-dot"
      data-contract={contract.status}
      title={`Contract: ${contract.status}${contract.status === 'unbound' ? ' — no aligned backend route recorded' : ''}`}
      aria-label={`Contract ${contract.status}`}
    />
  );
}

function NeuralSyncIndicator({ online }: { online: boolean }) {
  return (
    <span className="kdo-health-orb" data-state={online ? 'live' : 'down'} aria-hidden="true">
      <span />
    </span>
  );
}

export function Sidebar() {
  const mobileNavOpen = useStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useStore((s) => s.setMobileNavOpen);
  const currentPage = useStore((s) => s.currentPage);
  const workspaceMode = useOperatorWorkspaceStore((s) => s.workspaceMode);
  const setWorkspaceMode = useOperatorWorkspaceStore((s) => s.setWorkspaceMode);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const backendConfig = useStore((s) => s.backendConfig);
  const systemStatus = useStore((s) => s.systemStatus);
  const [navQuery, setNavQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    command: false,
    intelligence: false,
    organism: false,
    operations: false,
    governance: false,
  });
  const [testExpanded, setTestExpanded] = useState(false);

  // Workspace mode is a navigation preference only. It never grants or removes backend authority.
  const pages = useMemo(() => {
    const all = getVisiblePages();
    if (workspaceMode === 'command') return all.filter((page) => !page.id.startsWith('customer-'));
    if (workspaceMode === 'product') {
      const productIds = new Set(['posts', 'content', 'social', 'workflows', 'workflowruns', 'customer-settings', 'customer-organization', 'customer-billing', 'customer-support', 'customer-team', 'customer-privacy', 'customer-activity', 'customer-workflow-preview']);
      return all.filter((page) => productIds.has(page.id));
    }
    return all;
  }, [workspaceMode]);
  const searching = Boolean(navQuery.trim());
  const operatorPages = useMemo(
    () => (searching || workspaceMode !== 'unified' ? pages : pages.filter((page) => !page.id.startsWith('customer-'))),
    [pages, searching, workspaceMode],
  );
  const testPages = useMemo(
    () => (searching || workspaceMode !== 'unified' ? [] : pages.filter((page) => page.id.startsWith('customer-') && page.tier !== 'experimental')),
    [pages, searching, workspaceMode],
  );
  const sections = useMemo(() => {
    const query = navQuery.trim().toLocaleLowerCase();
    return LEVEL_ORDER.map((level) => {
      const allItems = operatorPages.filter((p) => p.level === level && p.tier !== 'experimental');
      const items = query
        ? allItems.filter((page) => `${page.label} ${page.id} ${page.level}`.toLocaleLowerCase().includes(query))
        : allItems;
      return { id: level, title: LEVEL_LABELS[level].toUpperCase(), items };
    }).filter((section) => section.items.length);
  }, [operatorPages, navQuery]);

  const healthQuery = useBackendQuery(['system-health-sidebar'], () => api.getSystemHealth(), {
    refetchInterval: 20_000,
    retry: 0,
  });
  const services = (healthQuery.data as any)?.services;
  const entries = services && typeof services === 'object' && !Array.isArray(services) ? Object.entries(services) : [];
  const servicesTotal = entries.length;
  const servicesHealthy = entries.filter(([, value]) => {
    if (typeof value === 'boolean') return value;
    if (!value || typeof value !== 'object') return false;
    if ((value as any).ok === true || (value as any).healthy === true) return true;
    return ['healthy', 'ok', 'operational', 'alive', 'running', 'nominal'].includes(String((value as any).status || '').toLowerCase());
  }).length;

  const authorityEvidence = useStore.getState().authorityState as any;
  const organismEvidence = authorityEvidence?.organism;
  const health = normalizeHealth(
    organismEvidence === 'healthy' || organismEvidence === 'alive' ? 'healthy' :
    organismEvidence === 'degraded' || organismEvidence === 'stopped' ? 'degraded' :
    systemStatus === 'operational' ? 'healthy' : (healthQuery.data as any)?.status || systemStatus,
  );
  const online = health === 'healthy';
  const degraded = ['degraded', 'warning', 'stale'].includes(health);

  const navigate = (id: string) => {
    setCurrentPage(id);
    setMobileNavOpen(false);
  };

  useEffect(() => {
    // Keep the active page discoverable when its section was previously collapsed.
    // Expansion is presentation state only; it does not affect access or authority.
    const activePage = pages.find((page) => page.id === currentPage);
    if (activePage?.level) {
      setExpanded((prev) => prev[activePage.level] ? prev : { ...prev, [activePage.level]: true });
    }
    // Pages hidden from the sidebar (for example, legacy compatibility pages)
    // may still be opened intentionally by an in-app workflow. Only reset truly
    // unknown page IDs; do not override a valid registered destination.
    if (PAGE_BY_ID[currentPage]) return;
    const fallback = workspaceMode === 'product'
      ? (pages.find((page) => page.id === 'posts')?.id || pages[0]?.id)
      : 'dashboard';
    if (fallback) setCurrentPage(fallback);
  }, [currentPage, pages, setCurrentPage, workspaceMode]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen, setMobileNavOpen]);

  const visibleMatchCount = sections.reduce((count, section) => count + section.items.length, 0);

  return (
    <>
      {mobileNavOpen && (
        <button
          type="button"
          className="kdo-mobile-nav-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          tabIndex={-1}
        />
      )}
      <aside
        id="kdo-primary-navigation"
        aria-label="Primary navigation"
        data-mobile-open={mobileNavOpen ? 'true' : 'false'}
        className={cn(
          'kdo-sidebar md:static md:block w-full md:w-[17.5rem] shrink-0',
          'md:min-h-[calc(100vh-68px)] md:max-h-none transition-opacity duration-200 ease-out',
          mobileNavOpen ? 'block opacity-100' : 'hidden md:block md:opacity-100',
        )}
      >
        <div className="kdo-sidebar-inner">
          <div className="kdo-mobile-nav-head md:hidden">
            <span>CONTROL NAVIGATION</span>
            <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation"><X /></button>
          </div>

          <div className="kdo-nav-brand">
            <div className="kdo-brand-mark"><span /><i /><b /></div>
            <div>
              <strong>KDO</strong>
              <span>PERSONAL COMMAND CENTER</span>
            </div>
            <span className="kdo-brand-live">OPS</span>
          </div>

          <button type="button" className="kdo-quick-command" onClick={() => useStore.getState().setCommandPaletteOpen(true)}>
            <Command /><span>Command anything…</span><kbd>⌘K</kbd>
          </button>

          <div className="mx-3 my-3 rounded-xl border border-white/[.08] bg-white/[.02] p-2" aria-label="Operator workspace mode">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[9px] font-bold uppercase tracking-[.16em] text-slate-500">Operator workspace</span>
              <span className="text-[8px] font-mono uppercase tracking-wider text-cyan-300/70">Internal</span>
            </div>
            <div className="grid grid-cols-3 gap-1 relative" role="group" aria-label="Choose operator workspace mode">
              {([['command', 'Command'], ['product', 'Test'], ['unified', 'All']] as const).map(([mode, label]) => (
                <button key={mode} type="button" aria-pressed={workspaceMode === mode} onClick={() => setWorkspaceMode(mode as OwnerWorkspaceMode)} className={cn('relative rounded-lg border px-1 py-2 text-[9px] font-bold transition', workspaceMode === mode ? 'border-cyan-300/30 text-cyan-100' : 'border-transparent text-slate-500 hover:border-white/10 hover:text-slate-200')}>
                  {workspaceMode === mode && (
                    <motion.span
                      layoutId="kdo-workspace-mode-pill"
                      className="absolute inset-0 rounded-lg bg-cyan-300/[.09]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 px-1 text-[9px] leading-4 text-slate-600">Personal command center · test capabilities stay isolated · server permissions remain authoritative.</p>
          </div>

          <div className="kdo-nav-search">
            <Search aria-hidden="true" />
            <input
              type="search"
              value={navQuery}
              onChange={(event) => setNavQuery(event.target.value)}
              placeholder="Find a page…"
              aria-label="Search navigation pages"
              autoComplete="off"
            />
            {navQuery && <button type="button" onClick={() => setNavQuery('')} aria-label="Clear page search"><ClearSearch aria-hidden="true" /></button>}
            <kbd>{navQuery ? visibleMatchCount : pages.filter((p) => p.tier !== 'experimental').length}</kbd>
          </div>

          <div className="kdo-nav-scroll">
            {!navQuery && workspaceMode !== 'product' && (() => {
              const corePageIds = [
                'command-intake',
                'system-command-center',
                'system-situation',
                'director',
                'reliability-operations',
                'approval-workbench',
                'execution',
                'reconciliation-desk',
                'connector-fabric',
                'livelogs',
                'audit',
              ];
              const corePages = corePageIds
                .map((id) => pages.find((page) => page.id === id))
                .filter((page): page is PageDef => Boolean(page));
              return corePages.length > 0 ? (
                <section className="kdo-nav-section kdo-nav-core" aria-label="Operator core pages">
                  <div className="kdo-nav-section-head">
                    <span><b>★</b><i className="text-cyan-200">OWNER CORE</i></span>
                    <span className="text-[9px] text-slate-500">PRIORITY</span>
                  </div>
                  <div className="kdo-nav-items">
                    {corePages.map((item) => {
                      const active = currentPage === item.id;
                      return (
                        <button key={`core-${item.id}`} type="button" onClick={() => navigate(item.id)} className={cn('kdo-nav-item relative', active && 'is-active')} aria-current={active ? 'page' : undefined}>
                          {active && <motion.span layoutId="kdo-nav-core-pill" className="kdo-nav-motion-bg" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                          <span className="kdo-nav-icon relative z-10">{PAGE_ICONS[item.id] || <Layers />}</span>
                          <span className="relative z-10">{item.label}</span>
                          <ContractDot pageId={item.id} />
                          {active && <i className="kdo-nav-active-line" />}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : null;
            })()}
            {!navQuery && <button type="button" className={cn('kdo-nav-item kdo-nav-home relative', currentPage === 'dashboard' && 'is-active')} aria-current={currentPage === 'dashboard' ? 'page' : undefined} onClick={() => navigate('dashboard')}>
              <span className="kdo-nav-icon"><LayoutDashboard /></span><span>Mission Overview</span><em>↵</em>
            </button>}

            {sections.map((section) => {
              const open = Boolean(navQuery) || expanded[section.id] !== false;
              const meta = SECTION_META[section.id] || { code: '—', tone: 'text-slate-300' };
              return (
                <section key={section.id} className="kdo-nav-section">
                  <button type="button" className="kdo-nav-section-head" disabled={Boolean(navQuery)} aria-expanded={open} aria-controls={`kdo-nav-group-${section.id}`} onClick={() => setExpanded((prev) => ({ ...prev, [section.id]: !open }))}>
                    <span><b>{meta.code}</b><i className={meta.tone}>{section.title}</i><span className="kdo-nav-section-count">{section.items.length}</span></span>
                    {open ? <ChevronDown /> : <ChevronRight />}
                  </button>
                  {open && <div id={`kdo-nav-group-${section.id}`} className="kdo-nav-items">
                    {section.items.map((item: PageDef) => {
                      const active = currentPage === item.id;
                      return (
                        <button key={item.id} type="button" onClick={() => navigate(item.id)} className={cn('kdo-nav-item relative', active && 'is-active')} aria-current={active ? 'page' : undefined}>
                          {active && <motion.span layoutId="kdo-nav-section-pill" className="kdo-nav-motion-bg" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                          <span className="kdo-nav-icon relative z-10">{PAGE_ICONS[item.id] || <Layers />}</span>
                          <span className="relative z-10">{item.label}</span>
                          <ContractDot pageId={item.id} />
                          {active && <i className="kdo-nav-active-line" />}
                        </button>
                      );
                    })}
                  </div>}
                </section>
              );
            })}
            {testPages.length > 0 && (
              <section className="kdo-nav-section kdo-nav-test" aria-label="Test capabilities">
                <button
                  type="button"
                  className="kdo-nav-section-head"
                  aria-expanded={testExpanded}
                  aria-controls="kdo-nav-group-test"
                  onClick={() => setTestExpanded((open) => !open)}
                >
                  <span><b>TEST</b><i className="text-violet-300">TEST CAPABILITIES</i></span>
                  {testExpanded ? <ChevronDown /> : <ChevronRight />}
                </button>
                {testExpanded && (
                  <div id="kdo-nav-group-test" className="kdo-nav-items">
                    {testPages.map((item) => {
                      const active = currentPage === item.id;
                      return (
                        <button key={item.id} type="button" onClick={() => navigate(item.id)} className={cn('kdo-nav-item relative', active && 'is-active')} aria-current={active ? 'page' : undefined}>
                          <span className="kdo-nav-icon">{PAGE_ICONS[item.id] || <Layers />}</span>
                          <span>{item.label}</span>
                          <ContractDot pageId={item.id} />
                          {active && <i className="kdo-nav-active-line" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
            {navQuery && sections.length === 0 && <div className="kdo-nav-empty" role="status">No pages match “{navQuery}”. Try a different term.</div>}
          </div>

          <div className="kdo-sidebar-dock">
            <div className="kdo-dock-head">
              <span><NeuralSyncIndicator online={online} /> SYSTEM LINK</span>
              <b className={online ? 'live' : degraded ? 'warn' : 'down'}>{healthQuery.isLoading ? 'SYNCING' : online ? 'LIVE' : degraded ? 'DEGRADED' : 'UNKNOWN'}</b>
            </div>
            <div className="kdo-dock-grid">
              <div><span>Services</span><strong>{servicesTotal ? `${servicesHealthy}/${servicesTotal}` : '—'}</strong></div>
              <div><span>Uptime</span><strong>{formatUptime((healthQuery.data as any)?.uptime_seconds ?? backendConfig?.uptime_seconds)}</strong></div>
              <div><span>Truth</span><strong>{online ? 'LIVE' : degraded ? 'STALE' : 'UNKNOWN'}</strong></div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
