import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, CheckCircle2, Command, GitBranch, Search, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import integrationMap from '../../contracts/phase10-unified-integration-map.v1.json';
import workflowTrace from '../../contracts/phase11-workflow-traceability.v1.json';
import operationAudit from '../../contracts/phase12-operation-contract-audit.v1.json';
import repairAudit from '../../contracts/phase13-verified-workflow-repair.v1.json';
import phase14Coverage from '../../contracts/phase14-operational-workflow-coverage.v1.json';
import { WorkflowPriorityQueue } from './WorkflowPriorityQueue';
import { MigrationManager } from './MigrationManager';

type View = 'routes' | 'commands' | 'pages' | 'workflows' | 'operations' | 'domains' | 'priority' | 'migrations';
type RouteItem = (typeof integrationMap.frontendRoutes)[number];
type CommandItem = (typeof integrationMap.commands)[number];
type PageItem = (typeof integrationMap.pageInventory)[number];
type WorkflowItem = (typeof workflowTrace.workflows)[number];
type OperationRoute = (typeof operationAudit.routes)[number];
type OperationCommand = (typeof operationAudit.commands)[number];

function Stat({ label, value, detail }: { label: string; value: string | number; detail: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"><div className="text-[10px] font-mono uppercase tracking-[.18em] text-slate-500">{label}</div><div className="mt-2 text-2xl font-semibold text-white">{value}</div><div className="mt-1 text-xs text-slate-500">{detail}</div></div>;
}

function StatusPill({ matched }: { matched: boolean }) {
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-mono uppercase tracking-wide ${matched ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/20 bg-amber-400/10 text-amber-200'}`}>{matched ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}{matched ? 'manifest match' : 'review required'}</span>;
}

export function PlatformIntegrationPage() {
  const [view, setView] = useState<View>('routes');
  const [query, setQuery] = useState('');
  const [routeFilter, setRouteFilter] = useState<'all' | 'matched' | 'review'>('all');
  const [riskFilter, setRiskFilter] = useState('all');

  const routes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (integrationMap.frontendRoutes as RouteItem[]).filter((r) => {
      const matchQuery = !q || `${r.method} ${r.frontendPath} ${r.source} ${r.status}`.toLowerCase().includes(q);
      const matchStatus = routeFilter === 'all' || (routeFilter === 'matched' ? r.pythonManifestMatch : !r.pythonManifestMatch);
      return matchQuery && matchStatus;
    });
  }, [query, routeFilter]);

  const commands = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (integrationMap.commands as CommandItem[]).filter((c) => {
      const matchQuery = !q || `${c.id} ${c.description} ${c.actionType ?? ''} ${c.pythonPath ?? ''} ${c.minRole}`.toLowerCase().includes(q);
      return matchQuery && (riskFilter === 'all' || c.risk.toLowerCase() === riskFilter);
    });
  }, [query, riskFilter]);

  const pages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (integrationMap.pageInventory as PageItem[]).filter((p) => !q || `${p.id} ${p.label} ${p.plane} ${p.tier}`.toLowerCase().includes(q));
  }, [query]);

  const workflows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (workflowTrace.workflows as WorkflowItem[]).filter((w) => !q || `${w.pageId} ${w.module} ${w.resolvedModule ?? ''} ${w.evidenceStatus} ${w.apiClientImportedFunctions.join(' ')} ${w.explicitEndpointLiterals.join(' ')} ${w.governedCommandIdsReferenced.join(' ')}`.toLowerCase().includes(q));
  }, [query]);

  const operationRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (operationAudit.routes as OperationRoute[]).filter((r) => !q || `${r.method} ${r.path} ${r.module} ${r.handler} ${r.status}`.toLowerCase().includes(q));
  }, [query]);

  const operationCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (operationAudit.commands as OperationCommand[]).filter((c) => !q || `${c.id} ${c.description} ${c.risk} ${c.pythonPath ?? ''} ${c.actionType ?? ''} ${c.status}`.toLowerCase().includes(q));
  }, [query]);

  const domains = (phase14Coverage.domains as Array<{name:string;pageCount:number;commandCount:number;highRiskCommands:number;pagesWithoutDirectNetworkEvidence:number;commands:Array<{id:string;description:string;risk:string;minRole:string;scopes:string[];verificationMode:string;pythonPath?:string;actionType?:string}>;pages:Array<{pageId:string;module:string;evidenceStatus:string;networkEvidence:boolean;interactiveEvidence:boolean;commands:string[]}>}>).filter((d) => !query.trim() || `${d.name} ${d.commands.map(c => `${c.id} ${c.description}`).join(' ')} ${d.pages.map(p => `${p.pageId} ${p.module}`).join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()));
  const tabs: { id: View; label: string }[] = [{ id: 'routes', label: 'Frontend routes' }, { id: 'commands', label: 'Governed commands' }, { id: 'pages', label: 'Command Center pages' }, { id: 'workflows', label: 'Workflow evidence' }, { id: 'operations', label: 'Handler evidence' }, { id: 'domains', label: 'Operational domains' }, { id: 'priority', label: 'Priority & lifecycle' }, { id: 'migrations', label: 'Database & migrations' }];
  const totals = integrationMap.totals;
  const drift = integrationMap.routeManifestAlignment;

  return <PageContainer>
    <div className="space-y-5">
      <header className="rounded-3xl border border-cyan-400/15 bg-gradient-to-br from-cyan-400/[0.08] via-transparent to-violet-400/[0.06] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.2em] text-cyan-300"><GitBranch className="h-4 w-4" /> KDO / PLATFORM INTEGRATION / PHASE 16</div>
            <h1 className="text-2xl font-semibold text-white sm:text-3xl">Unified Integration & Workflow Map</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Cross-layer inventory of Command Center routes, KCPG's governed command contract, and Python route-manifest evidence. This is a source snapshot, not a live health indicator or a certification of successful execution.</p>
          </div>
          <span className="inline-flex items-center gap-2 self-start rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-amber-200"><AlertTriangle className="h-3.5 w-3.5" /> Static audit · not live</span>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Registered pages" value={totals.registeredPagesParsed} detail="parsed from the page registry" />
        <Stat label="Frontend routes" value={totals.frontendRouteManifestEntries} detail={`${totals.frontendRoutesMatchedToPythonManifest} exact Python-manifest matches`} />
        <Stat label="Governed commands" value={totals.commandRegistryEntries} detail="from KCPG command registry" />
        <Stat label="Gateway ↔ Python" value={`${drift.matchedUniqueRoutes}`} detail={`${drift.gatewayOnly.length} gateway-only · ${drift.pythonOnly.length} Python-only`} />
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-white"><ShieldCheck className="h-4 w-4 text-cyan-300" /> Verified workflow repair</div>
            <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-400">Phase 13 source-level regression checks for route collisions and the authoritative Rule Engine contract. This is not a live service-health signal.</p>
          </div>
          <span className={`inline-flex w-fit items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase tracking-wide ${repairAudit.status === 'PASS' ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/20 bg-amber-400/10 text-amber-200'}`}>{repairAudit.status === 'PASS' ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}{repairAudit.status} · static</span>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {Object.entries(repairAudit.checks).map(([name, passed]) => <div key={name} className="flex items-start gap-2 rounded-xl border border-white/10 bg-black/10 p-3"><span className={passed ? 'mt-0.5 text-emerald-300' : 'mt-0.5 text-amber-300'}>{passed ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}</span><span className="text-[11px] leading-4 text-slate-300">{name.replaceAll('_', ' ')}</span></div>)}
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search route, command, page, handler or action…" className="w-full rounded-xl border border-white/10 bg-black/20 py-2.5 pl-9 pr-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/40" /></div>
          <div className="flex flex-wrap gap-2">{tabs.map((tab) => <button key={tab.id} onClick={() => setView(tab.id)} className={`rounded-xl border px-3 py-2 text-xs transition ${view === tab.id ? 'border-cyan-400/30 bg-cyan-400/10 text-cyan-200' : 'border-white/10 bg-white/[0.02] text-slate-400 hover:bg-white/[0.05]'}`}>{tab.label}</button>)}</div>
        </div>
        {view === 'routes' && <div className="mt-3 flex flex-wrap gap-2">{([{ id: 'all', label: 'All routes' }, { id: 'matched', label: 'Manifest matches' }, { id: 'review', label: 'Review required' }] as const).map((option) => <button key={option.id} onClick={() => setRouteFilter(option.id)} className={`rounded-lg border px-3 py-1.5 text-[11px] ${routeFilter === option.id ? 'border-white/20 bg-white/[0.08] text-white' : 'border-white/10 text-slate-500'}`}>{option.label}</button>)}</div>}
        {view === 'commands' && <div className="mt-3 flex flex-wrap gap-2"><span className="self-center text-[10px] uppercase tracking-wider text-slate-500">Risk</span>{['all', 'low', 'medium', 'high', 'critical'].map((risk) => <button key={risk} onClick={() => setRiskFilter(risk)} className={`rounded-lg border px-3 py-1.5 text-[11px] ${riskFilter === risk ? 'border-white/20 bg-white/[0.08] text-white' : 'border-white/10 text-slate-500'}`}>{risk}</button>)}</div>}
      </section>

      {view === 'priority' && <WorkflowPriorityQueue />}
      {view === 'migrations' && <MigrationManager />}

      {view === 'routes' && <section className="overflow-hidden rounded-2xl border border-white/10">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3"><div className="flex items-center gap-2 text-sm font-medium text-white"><ArrowLeftRight className="h-4 w-4 text-cyan-300" /> Frontend → Python route manifest</div><span className="text-xs text-slate-500">{routes.length} records</span></div>
        <div className="divide-y divide-white/[0.06]">{routes.map((route, i) => <div key={`${route.method}:${route.frontendPath}:${i}`} className="grid gap-2 px-4 py-3 md:grid-cols-[72px_minmax(0,1fr)_auto] md:items-center"><span className={`w-fit rounded-md border px-2 py-1 text-[10px] font-mono ${route.method === 'GET' ? 'border-sky-400/20 bg-sky-400/[0.06] text-sky-300' : 'border-violet-400/20 bg-violet-400/[0.06] text-violet-300'}`}>{route.method}</span><div className="min-w-0"><div className="break-all font-mono text-xs text-slate-200">{route.frontendPath}</div><div className="mt-1 truncate text-[10px] text-slate-600">{route.source}</div></div><StatusPill matched={route.pythonManifestMatch} /></div>)}{routes.length === 0 && <div className="p-8 text-center text-sm text-slate-500">No routes match the current filters.</div>}</div>
      </section>}

      {view === 'commands' && <section className="overflow-hidden rounded-2xl border border-white/10">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3"><div className="flex items-center gap-2 text-sm font-medium text-white"><Command className="h-4 w-4 text-cyan-300" /> KCPG governed command registry</div><span className="text-xs text-slate-500">{commands.length} records</span></div>
        <div className="divide-y divide-white/[0.06]">{commands.map((command) => <div key={command.id} className="px-4 py-4"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-sm text-slate-100">{command.id}</span><span className={`rounded-md border px-2 py-1 text-[10px] uppercase ${command.risk === 'high' || command.risk === 'critical' ? 'border-rose-400/20 bg-rose-400/[0.06] text-rose-300' : command.risk === 'medium' ? 'border-amber-400/20 bg-amber-400/[0.06] text-amber-200' : 'border-white/10 text-slate-400'}`}>{command.risk}</span><span className="rounded-md border border-white/10 px-2 py-1 text-[10px] text-slate-400">min role: {command.minRole}</span></div><p className="mt-2 text-xs leading-5 text-slate-400">{command.description}</p><div className="mt-2 flex flex-wrap gap-2 text-[10px] text-slate-500">{command.scopes.map((scope) => <span key={scope} className="rounded bg-white/[0.04] px-2 py-1">{scope}</span>)}{command.workspaceRequired && <span className="rounded bg-white/[0.04] px-2 py-1">workspace required</span>}<span className="rounded bg-white/[0.04] px-2 py-1">verify: {command.verificationMode}</span></div>{(command.actionType || command.pythonPath) && <div className="mt-2 break-all font-mono text-[10px] text-cyan-200/70">{command.actionType ? `ActionIntent: ${command.actionType}` : `${command.method ?? 'HTTP'} ${command.pythonPath}`}</div>}</div>)}{commands.length === 0 && <div className="p-8 text-center text-sm text-slate-500">No commands match the current filters.</div>}</div>
      </section>}

      {view === 'pages' && <section className="overflow-hidden rounded-2xl border border-white/10">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3"><div className="flex items-center gap-2 text-sm font-medium text-white"><ShieldCheck className="h-4 w-4 text-cyan-300" /> Owner operating surface</div><span className="text-xs text-slate-500">{pages.length} pages</span></div>
        <div className="grid gap-px bg-white/[0.04] sm:grid-cols-2 xl:grid-cols-3">{pages.map((page) => <div key={page.id} className="min-w-0 bg-[#0c111b] p-4"><div className="font-medium text-sm text-slate-200">{page.label}</div><div className="mt-1 break-all font-mono text-[10px] text-slate-600">{page.id}</div><div className="mt-3 flex flex-wrap gap-2"><span className="rounded border border-white/10 px-2 py-1 text-[10px] uppercase text-slate-400">{page.plane}</span><span className="rounded border border-white/10 px-2 py-1 text-[10px] uppercase text-slate-500">{page.tier}</span></div></div>)}{pages.length === 0 && <div className="bg-[#0c111b] p-8 text-center text-sm text-slate-500">No pages match your search.</div>}</div>
      </section>}

      {view === 'workflows' && <section className="overflow-hidden rounded-2xl border border-white/10">
        <div className="border-b border-white/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-sm font-medium text-white">Page-to-workflow source evidence</div><p className="mt-1 text-xs text-slate-500">Static scan of page modules, API-client imports, endpoint literals, command IDs, and interactive handlers.</p></div><span className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400">{workflows.length} pages</span></div>
          <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            <Stat label="Registry modules" value={workflowTrace.totals.registryEntriesParsed} detail="registered page modules" />
            <Stat label="API evidence" value={workflowTrace.totals.withNetworkEvidence} detail="network/API evidence detected" />
            <Stat label="Interactive evidence" value={workflowTrace.totals.withInteractiveEvidence} detail="handlers or state detected" />
            <Stat label="Review prompts" value={workflowTrace.totals.noDirectNetworkEvidence} detail="no direct network evidence" />
          </div>
        </div>
        <div className="divide-y divide-white/[0.06]">{workflows.map((workflow) => <article key={workflow.pageId} className="px-4 py-4">
          <div className="flex flex-wrap items-center gap-2"><span className="font-medium text-sm text-slate-100">{workflow.pageId}</span><span className={`rounded-md border px-2 py-1 text-[10px] uppercase ${workflow.evidenceStatus === 'SOURCE_EVIDENCE_FOUND' ? 'border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-300' : 'border-amber-400/20 bg-amber-400/[0.06] text-amber-200'}`}>{workflow.evidenceStatus.replaceAll('_', ' ').toLowerCase()}</span><span className="rounded-md border border-white/10 px-2 py-1 text-[10px] text-slate-400">{workflow.interactiveEvidence ? 'interaction detected' : 'interaction not detected'}</span></div>
          <div className="mt-2 break-all font-mono text-[10px] text-slate-500">{workflow.resolvedModule ?? workflow.module}</div>
          {workflow.apiClientImportedFunctions.length > 0 && <div className="mt-2 text-xs text-slate-400"><span className="text-slate-500">API helpers: </span>{workflow.apiClientImportedFunctions.join(', ')}</div>}
          {workflow.explicitEndpointLiterals.length > 0 && <div className="mt-2 text-xs text-slate-400"><span className="text-slate-500">Endpoint literals: </span>{workflow.explicitEndpointLiterals.slice(0, 5).join(' · ')}{workflow.explicitEndpointLiterals.length > 5 ? ` · +${workflow.explicitEndpointLiterals.length - 5} more` : ''}</div>}
          {workflow.governedCommandIdsReferenced.length > 0 && <div className="mt-2 text-xs text-cyan-200/80"><span className="text-slate-500">Governed commands: </span>{workflow.governedCommandIdsReferenced.join(', ')}</div>}
          {workflow.evidenceStatus !== 'SOURCE_EVIDENCE_FOUND' && <p className="mt-2 text-xs text-amber-200/80">Review prompt only: indirect hooks or services may provide backend connectivity that a static scan cannot resolve.</p>}
        </article>)}{workflows.length === 0 && <div className="p-8 text-center text-sm text-slate-500">No workflows match the current search.</div>}</div>
      </section>}

      {view === 'domains' && <section className="space-y-4">
        <div className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.035] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-sm font-medium text-white">Operational workflow coverage</div><p className="mt-1 max-w-3xl text-xs leading-5 text-slate-400">Domain-level work queue derived from the current KCPG command registry and static page/route evidence. Use it to prioritize tracing and verification—not as a claim that each workflow is live.</p></div><span className="rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-[10px] uppercase tracking-wider text-amber-200">Static inventory</span></div>
          <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4"><Stat label="Domains" value={phase14Coverage.totals.domains} detail="triage groupings"/><Stat label="Commands" value={phase14Coverage.totals.governedCommands} detail="from KCPG registry"/><Stat label="Registered pages" value={phase14Coverage.totals.registeredPages} detail="page workflow inventory"/><Stat label="No direct network evidence" value={phase14Coverage.totals.pagesWithoutDirectNetworkEvidence} detail="review prompts, not confirmed defects"/></div>
        </div>
        <div className="grid gap-3 xl:grid-cols-2">{domains.map((domain) => <article key={domain.name} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="text-sm font-semibold text-white">{domain.name}</h2><p className="mt-1 text-xs text-slate-500">{domain.pageCount} pages · {domain.commandCount} governed commands</p></div>{domain.highRiskCommands > 0 && <span className="rounded-md border border-rose-400/20 bg-rose-400/[0.06] px-2 py-1 text-[10px] text-rose-200">{domain.highRiskCommands} high/critical</span>}</div><div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-xl border border-white/[0.07] bg-black/10 p-3"><div className="text-[10px] uppercase text-slate-500">Pages needing connectivity review</div><div className="mt-1 text-lg font-semibold text-white">{domain.pagesWithoutDirectNetworkEvidence}</div></div><div className="rounded-xl border border-white/[0.07] bg-black/10 p-3"><div className="text-[10px] uppercase text-slate-500">Command definitions</div><div className="mt-1 text-lg font-semibold text-white">{domain.commandCount}</div></div></div>{domain.commands.length > 0 && <div className="mt-3 border-t border-white/[0.07] pt-3"><div className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">Governed command shortlist</div><div className="space-y-2">{domain.commands.slice(0, 5).map((command) => <div key={command.id} className="rounded-lg border border-white/[0.06] p-2"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[11px] text-slate-200">{command.id}</span><span className={`rounded border px-1.5 py-0.5 text-[9px] uppercase ${command.risk === 'high' || command.risk === 'critical' ? 'border-rose-400/20 text-rose-200' : 'border-white/10 text-slate-500'}`}>{command.risk}</span><span className="text-[10px] text-slate-500">role: {command.minRole}</span></div><p className="mt-1 text-[11px] leading-4 text-slate-400">{command.description}</p><div className="mt-1 text-[10px] text-slate-600">verify: {command.verificationMode}{command.pythonPath ? ` · ${command.pythonPath}` : command.actionType ? ` · ${command.actionType}` : ''}</div></div>)}</div>{domain.commands.length > 5 && <p className="mt-2 text-[10px] text-slate-500">Showing 5 of {domain.commands.length} commands. Search above to narrow the list.</p>}</div>}{domain.pages.length > 0 && <div className="mt-3 border-t border-white/[0.07] pt-3"><div className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">Pages in this domain</div><div className="flex flex-wrap gap-1.5">{domain.pages.slice(0, 8).map((page) => <span key={page.pageId} title={`${page.module} · ${page.evidenceStatus}`} className={`rounded-md border px-2 py-1 text-[10px] ${page.networkEvidence ? 'border-emerald-400/15 text-emerald-200/80' : 'border-amber-400/15 text-amber-200/80'}`}>{page.pageId}</span>)}</div>{domain.pages.length > 8 && <p className="mt-2 text-[10px] text-slate-500">+{domain.pages.length - 8} more pages</p>}</div>}</article>)}{domains.length === 0 && <div className="rounded-2xl border border-white/10 p-8 text-center text-sm text-slate-500">No operational domains match your search.</div>}</div>
      </section>}

      {view === 'operations' && <section className="space-y-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-sm font-medium text-white">Python handler and governed-command evidence</div><p className="mt-1 text-xs leading-5 text-slate-500">Static AST scan of manifest-named modules and handler functions. No Python application module is imported and no business operation is executed.</p></div><span className="rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-[10px] uppercase tracking-wider text-amber-200">Static only</span></div>
          <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
            <Stat label="Python routes" value={operationAudit.totals.pythonManifestRoutes} detail="manifest entries" />
            <Stat label="Handler evidence" value={operationAudit.totals.routesWithStaticHandlerEvidence} detail="function definition found" />
            <Stat label="Review items" value={operationAudit.totals.handlerReviewItems} detail="handler/parse evidence needs review" />
            <Stat label="Command matches" value={operationAudit.totals.commandsWithStaticPythonHandlerMatch} detail="exact static route target" />
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-white/10"><div className="flex items-center justify-between border-b border-white/10 px-4 py-3"><div className="text-sm font-medium text-white">Python route handler inventory</div><span className="text-xs text-slate-500">{operationRoutes.length} records</span></div><div className="divide-y divide-white/[0.06]">{operationRoutes.map((route, i) => <article key={`${route.normalizedKey}:${route.module}:${i}`} className="grid gap-2 px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"><div className="min-w-0"><div className="break-all font-mono text-xs text-slate-200">{route.method} {route.path}</div><div className="mt-1 break-all text-[10px] text-slate-500">{route.module} · {route.handler}</div></div><span className={`w-fit rounded-md border px-2 py-1 text-[10px] uppercase ${route.status === 'HANDLER_CONFIRMED_STATIC' ? 'border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-300' : 'border-amber-400/20 bg-amber-400/[0.06] text-amber-200'}`}>{route.status.replaceAll('_', ' ').toLowerCase()}</span></article>)}{operationRoutes.length === 0 && <div className="p-8 text-center text-sm text-slate-500">No handlers match the current search.</div>}</div></div>
        <div className="overflow-hidden rounded-2xl border border-white/10"><div className="flex items-center justify-between border-b border-white/10 px-4 py-3"><div className="text-sm font-medium text-white">Command-to-backend trace</div><span className="text-xs text-slate-500">{operationCommands.length} commands</span></div><div className="divide-y divide-white/[0.06]">{operationCommands.map((command) => <article key={command.id} className="px-4 py-4"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-sm text-slate-100">{command.id}</span><span className="rounded border border-white/10 px-2 py-1 text-[10px] uppercase text-slate-400">{command.risk}</span><span className={`rounded border px-2 py-1 text-[10px] uppercase ${command.status === 'PYTHON_HANDLER_CONFIRMED_STATIC' ? 'border-emerald-400/20 text-emerald-300' : 'border-amber-400/20 text-amber-200'}`}>{command.status.replaceAll('_', ' ').toLowerCase()}</span></div><p className="mt-2 text-xs leading-5 text-slate-400">{command.description}</p><div className="mt-2 break-all font-mono text-[10px] text-slate-500">{command.method ?? 'Action Kernel'} {command.pythonPath ?? command.actionType ?? 'target not specified'}</div><div className="mt-2 flex flex-wrap gap-2 text-[10px] text-slate-500"><span className="rounded bg-white/[0.04] px-2 py-1">role: {command.minRole}</span>{command.scopes.map((scope) => <span key={scope} className="rounded bg-white/[0.04] px-2 py-1">{scope}</span>)}<span className="rounded bg-white/[0.04] px-2 py-1">verify: {command.verificationMode}</span></div></article>)}{operationCommands.length === 0 && <div className="p-8 text-center text-sm text-slate-500">No commands match the current search.</div>}</div></div>
      </section>}

      <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.035] p-4"><div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" /><div><div className="text-sm font-medium text-amber-100">Interpret this evidence conservatively</div><p className="mt-1 text-xs leading-5 text-slate-400">A route-name match or function definition does not prove deployed reachability, authorization correctness, persistence, or successful execution. Use this matrix to prioritize contract tests. Keep sensitive actions behind KCPG authorization, workspace validation, approval and result verification. Customer-app parity is not certified in this release.</p></div></div></section>
    </div>
  </PageContainer>;
}
