import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, Layers3, Search, ShieldCheck, Database, Code2, Network, GitBranch } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PAGE_REGISTRY, LEVEL_LABELS, type PageLevel } from '../registry';
import { useStore } from '../../store/useStore';
import backendCapabilityInventory from '../../data/backendCapabilityInventory.json';
import capabilityWorkflowMap from '../../data/capabilityWorkflowMap.json';

type Filter = 'all' | 'critical' | 'secondary' | 'experimental';
type InventoryView = 'backend' | 'frontend' | 'pages' | 'workflows';

const LEVEL_ORDER: PageLevel[] = ['command', 'intelligence', 'organism', 'operations', 'governance'];

function Status({ children, tone = 'amber' }: { children: string; tone?: 'amber' | 'cyan' | 'slate' }) {
  const toneClass = tone === 'cyan'
    ? 'border-cyan-300/20 bg-cyan-300/[.06] text-cyan-200'
    : tone === 'slate'
      ? 'border-white/10 bg-white/[.03] text-slate-300'
      : 'border-amber-300/20 bg-amber-300/[.05] text-amber-200';
  return <span className={`inline-flex items-center rounded-full border px-2 py-1 text-[9px] font-mono uppercase tracking-wider ${toneClass}`}>{children}</span>;
}

export function ApplicationCoveragePage() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [level, setLevel] = useState<'all' | PageLevel>('all');
  const [inventoryView, setInventoryView] = useState<InventoryView>('backend');
  const [inventoryQuery, setInventoryQuery] = useState('');
  const [inventoryLimit, setInventoryLimit] = useState(50);
  const setCurrentPage = useStore((state) => state.setCurrentPage);

  const visiblePages = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return PAGE_REGISTRY.filter((page) => {
      const matchesQuery = !normalized || `${page.id} ${page.label} ${page.level} ${page.tier} ${page.contractStatus}`.toLowerCase().includes(normalized);
      const matchesTier = filter === 'all' || page.tier === filter;
      const matchesLevel = level === 'all' || page.level === level;
      return matchesQuery && matchesTier && matchesLevel;
    }).sort((a, b) => a.label.localeCompare(b.label));
  }, [query, filter, level]);

  const counts = useMemo(() => ({
    total: PAGE_REGISTRY.length,
    critical: PAGE_REGISTRY.filter((page) => page.tier === 'critical').length,
    secondary: PAGE_REGISTRY.filter((page) => page.tier === 'secondary').length,
    experimental: PAGE_REGISTRY.filter((page) => page.tier === 'experimental').length,
    legacy: PAGE_REGISTRY.filter((page) => page.legacy).length,
  }), []);

  const contractCounts = useMemo(() => PAGE_REGISTRY.reduce<Record<string, number>>((result, page) => {
    result[page.contractStatus] = (result[page.contractStatus] ?? 0) + 1;
    return result;
  }, {}), []);

  const normalizedInventoryQuery = inventoryQuery.trim().toLowerCase();
  const filteredBackendRoutes = useMemo(() => backendCapabilityInventory.routes.filter((route) =>
    !normalizedInventoryQuery || `${route.method} ${route.path} ${route.module} ${route.handler}`.toLowerCase().includes(normalizedInventoryQuery)
  ), [normalizedInventoryQuery]);
  const filteredFrontendRequests = useMemo(() => backendCapabilityInventory.frontendRequests.filter((request) =>
    !normalizedInventoryQuery || `${request.method} ${request.pathTemplate} ${request.source}`.toLowerCase().includes(normalizedInventoryQuery)
  ), [normalizedInventoryQuery]);
  const filteredPageUsage = useMemo(() => backendCapabilityInventory.pageUsage.filter((page) =>
    !normalizedInventoryQuery || `${page.page} ${page.source} ${page.apiMethods.join(' ')}`.toLowerCase().includes(normalizedInventoryQuery)
  ), [normalizedInventoryQuery]);
  const filteredWorkflowRows = useMemo(() => capabilityWorkflowMap.workflowRows.filter((row) =>
    !normalizedInventoryQuery || `${row.page} ${row.source} ${row.apiMethod} ${row.status} ${row.requests.map((request) => `${request.method} ${request.pathTemplate} ${request.backendCandidates.map((candidate) => `${candidate.path} ${candidate.handler}`).join(' ')}`).join(' ')}`.toLowerCase().includes(normalizedInventoryQuery)
  ), [normalizedInventoryQuery]);

  return (
    <PageContainer>
      <div className="space-y-5">
        <header className="rounded-3xl border border-cyan-300/15 bg-gradient-to-br from-cyan-300/[.07] via-transparent to-violet-300/[.04] p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-cyan-200"><Layers3 className="h-4 w-4" /> KDO / UNIFIED APPLICATION / COVERAGE</div>
          <div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold text-white sm:text-3xl">Unified Application Coverage</h1><Status tone="cyan">Source inventory</Status></div>
          <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-400">An owner-facing inventory of the Command Center's registered application surfaces. Use it to inspect and open existing capabilities while the customer-feature manifest and end-to-end parity evidence are assembled.</p>
        </header>

        <section className="rounded-2xl border border-amber-300/20 bg-amber-300/[.04] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-200"><AlertTriangle className="h-4 w-4" /> Customer parity is not yet verified</div>
          <p className="mt-2 text-sm leading-6 text-slate-300">The available source identifies the owner/operator page registry, but does not include an authoritative customer-application route or feature manifest. Therefore this page does not label any surface as customer-complete, does not infer missing customer features, and does not treat a backend contract label as proof of a working end-to-end workflow.</p>
          <div className="mt-3 flex flex-wrap gap-2"><Status>Customer mapping: unassessed</Status><Status>Workflow tests: not certified</Status><Status>Live backend: not checked here</Status></div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Metric label="Registered surfaces" value={counts.total} detail="canonical registry entries" />
          <Metric label="Critical" value={counts.critical} detail="declared tier" />
          <Metric label="Secondary" value={counts.secondary} detail="declared tier" />
          <Metric label="Experimental" value={counts.experimental} detail="declared tier" />
          <Metric label="Legacy aliases" value={counts.legacy} detail="registered, marked legacy" />
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4">
          <div className="grid gap-3 lg:grid-cols-[1fr_190px_190px]">
            <label className="relative block"><span className="sr-only">Search registered surfaces</span><Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search page, ID, plane or contract status…" className="h-10 w-full rounded-xl border border-white/10 bg-black/20 pl-9 pr-3 text-sm text-slate-200 outline-none focus:border-cyan-300/30" /></label>
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Tier<select value={filter} onChange={(event) => setFilter(event.target.value as Filter)} className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-[#111827] px-3 text-xs text-slate-200"><option value="all">All tiers</option><option value="critical">Critical</option><option value="secondary">Secondary</option><option value="experimental">Experimental</option></select></label>
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Architectural plane<select value={level} onChange={(event) => setLevel(event.target.value as 'all' | PageLevel)} className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-[#111827] px-3 text-xs text-slate-200"><option value="all">All planes</option>{LEVEL_ORDER.map((item) => <option key={item} value={item}>{LEVEL_LABELS[item]}</option>)}</select></label>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">{Object.entries(contractCounts).map(([status, count]) => <Status key={status} tone="slate">{`${status}: ${count}`}</Status>)}</div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[.02]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3"><div><h2 className="text-sm font-semibold text-white">Registered Command Center surfaces</h2><p className="mt-1 text-xs text-slate-500">Showing {visiblePages.length} of {counts.total} registered entries. Open a page to inspect its existing implementation.</p></div><Status tone="slate">Registry-derived</Status></div>
          <div className="divide-y divide-white/[.06]">
            {visiblePages.map((page) => (
              <article key={page.id} className="grid gap-3 px-4 py-4 md:grid-cols-[minmax(0,1.5fr)_minmax(100px,.6fr)_minmax(130px,.8fr)_auto] md:items-center">
                <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-medium text-white">{page.label}</h3>{page.legacy && <Status tone="slate">Legacy</Status>}</div><p className="mt-1 break-all font-mono text-[10px] text-slate-500">{page.id}</p></div>
                <div><div className="text-[9px] uppercase tracking-wider text-slate-600">Plane / tier</div><div className="mt-1 text-xs text-slate-300">{LEVEL_LABELS[page.level]} · {page.tier}</div></div>
                <div><div className="text-[9px] uppercase tracking-wider text-slate-600">Declared contract</div><div className="mt-1 text-xs text-slate-300">{page.contractStatus}</div><div className="mt-1 text-[10px] text-amber-200/80">Customer parity unassessed</div></div>
                <button type="button" onClick={() => setCurrentPage(page.id)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/[.05] px-3 py-2 text-xs text-cyan-100 hover:bg-cyan-300/[.1]">Open surface <ArrowUpRight className="h-3.5 w-3.5" /></button>
              </article>
            ))}
            {visiblePages.length === 0 && <div className="p-8 text-center text-sm text-slate-500">No registered surfaces match the current filters.</div>}
          </div>
        </section>

        <section className="rounded-2xl border border-cyan-300/15 bg-black/10 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-200"><Database className="h-4 w-4" /> SOURCE-DERIVED CAPABILITY CATALOG</div>
              <h2 className="mt-2 text-lg font-semibold text-white">Backend routes and frontend API references</h2>
              <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-400">Inspect route declarations from the Python source, request templates from the shared API client, and page-level API method references. These are static source signals—not proof of gateway reachability, permissions, or a working workflow.</p>
            </div>
            <Status tone="cyan">Static evidence only</Status>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <button type="button" onClick={() => { setInventoryView('backend'); setInventoryLimit(50); }} className={`rounded-xl border p-3 text-left ${inventoryView === 'backend' ? 'border-cyan-300/30 bg-cyan-300/[.07]' : 'border-white/10 bg-white/[.02]'}`}><div className="flex items-center gap-2 text-xs text-slate-200"><Database className="h-4 w-4 text-cyan-200" /> Backend route declarations</div><div className="mt-2 text-2xl font-semibold text-white">{backendCapabilityInventory.backendRouteCount}</div><div className="mt-1 text-[10px] text-slate-500">across {backendCapabilityInventory.backendModuleCount} modules</div></button>
            <button type="button" onClick={() => { setInventoryView('frontend'); setInventoryLimit(50); }} className={`rounded-xl border p-3 text-left ${inventoryView === 'frontend' ? 'border-cyan-300/30 bg-cyan-300/[.07]' : 'border-white/10 bg-white/[.02]'}`}><div className="flex items-center gap-2 text-xs text-slate-200"><Code2 className="h-4 w-4 text-cyan-200" /> Frontend request templates</div><div className="mt-2 text-2xl font-semibold text-white">{backendCapabilityInventory.frontendRequestTemplateCount}</div><div className="mt-1 text-[10px] text-slate-500">unique source templates</div></button>
            <button type="button" onClick={() => { setInventoryView('pages'); setInventoryLimit(50); }} className={`rounded-xl border p-3 text-left ${inventoryView === 'pages' ? 'border-cyan-300/30 bg-cyan-300/[.07]' : 'border-white/10 bg-white/[.02]'}`}><div className="flex items-center gap-2 text-xs text-slate-200"><Network className="h-4 w-4 text-cyan-200" /> Pages with API references</div><div className="mt-2 text-2xl font-semibold text-white">{backendCapabilityInventory.pagesWithApiClientReferences}</div><div className="mt-1 text-[10px] text-slate-500">source files with api.method calls</div></button>
            <button type="button" onClick={() => { setInventoryView('workflows'); setInventoryLimit(50); }} className={`rounded-xl border p-3 text-left ${inventoryView === 'workflows' ? 'border-cyan-300/30 bg-cyan-300/[.07]' : 'border-white/10 bg-white/[.02]'}`}><div className="flex items-center gap-2 text-xs text-slate-200"><GitBranch className="h-4 w-4 text-cyan-200" /> Page-to-API mapping</div><div className="mt-2 text-2xl font-semibold text-white">{capabilityWorkflowMap.pageApiMethodReferenceCount}</div><div className="mt-1 text-[10px] text-slate-500">static cross-reference rows</div></button>
          </div>
          <label className="relative mt-4 block"><span className="sr-only">Search capability inventory</span><Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" /><input value={inventoryQuery} onChange={(event) => { setInventoryQuery(event.target.value); setInventoryLimit(50); }} placeholder={inventoryView === 'backend' ? 'Search method, route path, source module or handler…' : inventoryView === 'frontend' ? 'Search request method or path template…' : inventoryView === 'pages' ? 'Search page source or API method…' : 'Search page, API method, path or backend candidate…'} className="h-10 w-full rounded-xl border border-white/10 bg-black/20 pl-9 pr-3 text-sm text-slate-200 outline-none focus:border-cyan-300/30" /></label>
          <div className="mt-3 overflow-x-auto rounded-xl border border-white/[.08]">
            {inventoryView === 'backend' && <>
              <div className="border-b border-white/[.08] px-3 py-2 text-[10px] text-slate-500">Showing {Math.min(inventoryLimit, filteredBackendRoutes.length)} of {filteredBackendRoutes.length} matching source declarations. Route prefixes and registration are not inferred.</div>
              <table className="w-full min-w-[700px] text-left text-xs"><thead className="bg-white/[.03] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-3 py-2">Method</th><th className="px-3 py-2">Declared path</th><th className="px-3 py-2">Handler</th><th className="px-3 py-2">Source</th><th className="px-3 py-2">Line</th></tr></thead><tbody className="divide-y divide-white/[.05]">{filteredBackendRoutes.slice(0, inventoryLimit).map((route, index) => <tr key={`${route.module}:${route.line}:${route.method}:${index}`}><td className="whitespace-nowrap px-3 py-2 font-mono text-cyan-100">{route.method}</td><td className="max-w-[300px] break-all px-3 py-2 font-mono text-slate-200">{route.path || '(empty path)'}</td><td className="px-3 py-2 text-slate-300">{route.handler}</td><td className="max-w-[260px] break-all px-3 py-2 text-[10px] text-slate-500">{route.module}</td><td className="px-3 py-2 tabular-nums text-slate-500">{route.line}</td></tr>)}</tbody></table>
              {filteredBackendRoutes.length === 0 && <div className="p-6 text-center text-xs text-slate-500">No backend route declarations match.</div>}
            </>}
            {inventoryView === 'frontend' && <>
              <div className="border-b border-white/[.08] px-3 py-2 text-[10px] text-slate-500">Showing {Math.min(inventoryLimit, filteredFrontendRequests.length)} of {filteredFrontendRequests.length} matching shared-client request templates.</div>
              <table className="w-full min-w-[520px] text-left text-xs"><thead className="bg-white/[.03] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-3 py-2">Method signal</th><th className="px-3 py-2">Request path template</th><th className="px-3 py-2">Source line</th></tr></thead><tbody className="divide-y divide-white/[.05]">{filteredFrontendRequests.slice(0, inventoryLimit).map((request, index) => <tr key={`${request.line}:${request.pathTemplate}:${index}`}><td className="whitespace-nowrap px-3 py-2 font-mono text-cyan-100">{request.method}</td><td className="max-w-[560px] break-all px-3 py-2 font-mono text-slate-200">{request.pathTemplate}</td><td className="px-3 py-2 text-slate-500">apiClient.ts:{request.line}</td></tr>)}</tbody></table>
              {filteredFrontendRequests.length === 0 && <div className="p-6 text-center text-xs text-slate-500">No frontend request templates match.</div>}
            </>}
            {inventoryView === 'pages' && <>
              <div className="border-b border-white/[.08] px-3 py-2 text-[10px] text-slate-500">Showing {Math.min(inventoryLimit, filteredPageUsage.length)} of {filteredPageUsage.length} page source files with explicit API client references.</div>
              <table className="w-full min-w-[520px] text-left text-xs"><thead className="bg-white/[.03] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-3 py-2">Page folder</th><th className="px-3 py-2">Referenced API methods</th><th className="px-3 py-2">Count</th><th className="px-3 py-2">Source file</th></tr></thead><tbody className="divide-y divide-white/[.05]">{filteredPageUsage.slice(0, inventoryLimit).map((page, index) => <tr key={`${page.source}:${index}`}><td className="whitespace-nowrap px-3 py-2 text-slate-200">{page.page}</td><td className="max-w-[500px] break-words px-3 py-2 font-mono text-[10px] text-slate-300">{page.apiMethods.join(', ')}</td><td className="px-3 py-2 tabular-nums text-cyan-100">{page.methodCount}</td><td className="max-w-[320px] break-all px-3 py-2 text-[10px] text-slate-500">{page.source}</td></tr>)}</tbody></table>
              {filteredPageUsage.length === 0 && <div className="p-6 text-center text-xs text-slate-500">No page API references match.</div>}
            </>}
            {inventoryView === 'workflows' && <>
              <div className="border-b border-white/[.08] px-3 py-2 text-[10px] leading-5 text-slate-500">Showing {Math.min(inventoryLimit, filteredWorkflowRows.length)} of {filteredWorkflowRows.length} page-to-API references. Exact path matches are static candidates, not proof of router registration or successful requests. {capabilityWorkflowMap.pageSourcesWithoutExplicitApiMethodReference.length} page source files had no explicit api.method reference in this scan.</div>
              <table className="w-full min-w-[900px] text-left text-xs"><thead className="bg-white/[.03] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-3 py-2">Page</th><th className="px-3 py-2">API client method</th><th className="px-3 py-2">Request path(s)</th><th className="px-3 py-2">Static backend evidence</th><th className="px-3 py-2">Source</th></tr></thead><tbody className="divide-y divide-white/[.05]">{filteredWorkflowRows.slice(0, inventoryLimit).map((row, index) => <tr key={`${row.source}:${row.apiMethod}:${index}`}><td className="whitespace-nowrap px-3 py-2 text-slate-200">{row.page}</td><td className="px-3 py-2 font-mono text-cyan-100">{row.apiMethod}</td><td className="max-w-[380px] break-all px-3 py-2 font-mono text-[10px] text-slate-300">{row.requests.length ? row.requests.map((request) => `${request.method} ${request.pathTemplate}`).join(' · ') : 'No literal request path resolved'}</td><td className="px-3 py-2"><span className={row.status === 'has-exact-static-backend-match' ? 'text-emerald-200' : 'text-amber-200'}>{row.status}</span>{row.requests.some((request) => request.backendCandidates.length > 0) && <div className="mt-1 max-w-[300px] break-all text-[10px] text-slate-500">{row.requests.flatMap((request) => request.backendCandidates.map((candidate) => `${candidate.method} ${candidate.path} → ${candidate.handler}`)).slice(0, 3).join(' · ')}</div>}</td><td className="max-w-[260px] break-all px-3 py-2 text-[10px] text-slate-500">{row.source}{row.clientSourceLine ? ` · apiClient.ts:${row.clientSourceLine}` : ''}</td></tr>)}</tbody></table>
              {filteredWorkflowRows.length === 0 && <div className="p-6 text-center text-xs text-slate-500">No page-to-API references match.</div>}
            </>}
          </div>
          {((inventoryView === 'backend' && inventoryLimit < filteredBackendRoutes.length) || (inventoryView === 'frontend' && inventoryLimit < filteredFrontendRequests.length) || (inventoryView === 'pages' && inventoryLimit < filteredPageUsage.length) || (inventoryView === 'workflows' && inventoryLimit < filteredWorkflowRows.length)) && <button type="button" onClick={() => setInventoryLimit((limit) => limit + 50)} className="mt-3 rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/[.04]">Show 50 more</button>}
          <p className="mt-3 text-[10px] leading-5 text-amber-200/80">Evidence boundary: this cross-reference links source references and possible endpoint matches. It does not certify router registration, permissions, payload compatibility, successful mutations, runtime behavior, or customer parity.</p>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300"><ShieldCheck className="h-4 w-4 text-cyan-200" /> Completion rules</div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <Rule title="Feature exists" text="A real page or workflow is implemented in the source tree; a registry entry alone is not enough." />
            <Rule title="Backend integration works" text="The page uses the authoritative endpoint or command, handles real response data, errors, permissions and mutation outcomes." />
            <Rule title="Customer parity proven" text="A customer route/feature manifest is mapped to the owner surface and tested end to end, including denied and failure paths." />
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">Registry contract labels are metadata. They do not certify live backend behavior, customer readiness, or production access.</p>
        </section>
      </div>
    </PageContainer>
  );
}

function Metric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><div className="text-[10px] font-mono uppercase tracking-[.15em] text-slate-500">{label}</div><div className="mt-2 text-2xl font-semibold text-white">{value}</div><div className="mt-1 text-[10px] text-slate-500">{detail}</div></div>;
}

function Rule({ title, text }: { title: string; text: string }) {
  return <div className="rounded-xl border border-white/[.07] bg-black/10 p-3"><h3 className="text-xs font-semibold text-cyan-100">{title}</h3><p className="mt-2 text-xs leading-5 text-slate-400">{text}</p></div>;
}
