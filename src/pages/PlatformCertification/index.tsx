import { useCallback, useEffect, useRef, useState } from 'react';
import { CircleAlert, RefreshCw, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { ResourceSection } from '../../components/control-plane/ResourceSection';
import { ResourceShell, type ResourceCertification, type ResourceHealth } from '../../components/control-plane/ResourceShell';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { buildFinalPlatformGate, type FinalPlatformGate } from '../../contracts/finalPlatformCertification';

function value(v: unknown) { return v === null || v === undefined || v === '' ? 'UNKNOWN' : String(v); }
function healthOf(v: any): ResourceHealth { const s = String(v?.state ?? v?.status ?? v?.overall ?? '').toLowerCase(); if (/healthy|live|ok|ready/.test(s)) return 'healthy'; if (/degraded|warning/.test(s)) return 'degraded'; if (/unavailable|down|error|blocked/.test(s)) return 'blocked'; return 'unknown'; }
function certOf(_gate: FinalPlatformGate): ResourceCertification { return 'unknown'; }

export function PlatformCertificationPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const [lastCompleteRead, setLastCompleteRead] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();
  const [model, setModel] = useState<any>(null);
  const [deep, setDeep] = useState<any>(null);
  const [gate, setGate] = useState<FinalPlatformGate>(() => buildFinalPlatformGate());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setLoading(false);
      setError('Select a workspace before loading platform certification evidence.');
      return;
    }

    setLoading(true);
    const [read, health] = await Promise.allSettled([api.getCommandCenterReadModel(), api.getDeepHealth()]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const valid = (value: any) => value != null && typeof value === 'object' && !Array.isArray(value) && value.ok !== false && typeof value.error !== 'string';
    const readValid = read.status === 'fulfilled' && valid(read.value);
    const healthValid = health.status === 'fulfilled' && valid(health.value);
    if (readValid) setModel(read.status === 'fulfilled' ? read.value : null);
    if (healthValid) setDeep(health.status === 'fulfilled' ? health.value : null);
    setGate(buildFinalPlatformGate());

    const errors = [!readValid ? 'command center read model' : null, !healthValid ? 'deep health' : null].filter(Boolean);
    const readAt = new Date().toISOString();
    if (errors.length === 0) {
      setLastCompleteRead(readAt);
      setLastPartialRead(undefined);
      setError(null);
    } else {
      setLastPartialRead(readAt);
      setError('Partial platform certification refresh. Unavailable sources: ' + errors.join(', ') + '. Last-known evidence is retained for this workspace when available.');
    }
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    setModel(null);
    setDeep(null);
    setError(null);
    setLastCompleteRead(undefined);
    setLastPartialRead(undefined);
    setGate(buildFinalPlatformGate());
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const health = healthOf(deep ?? model);
  const certification = certOf(gate);
  const observedAt = model?.observedAt ?? model?.observed_at ?? gate.observedAt;
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'platform', label: 'Platform' },
    { id: 'evidence', label: 'Evidence' },
    { id: 'blockers', label: 'Blockers', count: gate.blockers.length },
    { id: 'certification', label: 'Certification' },
  ];
  const [tab, setTab] = useState('overview');

  return <PageContainer><ResourceShell
    resource={{ contractStatus: 'backend-bound', kind: 'Platform Certification', id: 'platform-certification', name: 'Platform Certification', description: 'Mission-level readiness, production evidence, certification posture, and exposure blockers. Structural readiness is not production certification.', health, certification, observedAt: value(observedAt) }}
    tabs={tabs} activeTab={tab} onTabChange={setTab}
    actions={<button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-slate-200"><RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />{loading ? 'Refreshing…' : 'Refresh evidence'}</button>}
  >
    {error && <div role="status" className="mb-5 rounded-2xl border border-amber-300/20 bg-amber-300/[.04] p-4 text-xs text-amber-200">{error}{lastCompleteRead && <span className="block mt-1 text-[10px] text-amber-200/70">Last complete read: {new Date(lastCompleteRead).toLocaleString()}</span>}{lastPartialRead && <span className="block mt-1 text-[10px] text-amber-200/70">Latest partial read: {new Date(lastPartialRead).toLocaleString()}</span>}</div>}

    {tab === 'overview' && <div className="space-y-5"><ResourceSection title="Mission posture" description="One operator-facing synthesis of the converged Command Center. This surface observes certification evidence; it never grants production exposure."><BentoGrid className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 md:auto-rows-[125px]" aria-label="Platform certification overview">{[
      ['Platform posture', gate.status], ['Production autonomy', gate.productionAutonomy], ['Customer exposure', gate.customerExposure], ['Mutation authority', gate.mutationAdmitted ? 'ADMITTED' : 'DENIED'],
     ].map(([k,v]) => <BentoItem key={k} span="stat"><div className="h-full rounded-2xl border border-white/[.08] bg-white/[.02] p-4"><div className="text-[9px] font-mono uppercase tracking-[.16em] text-slate-600">{k}</div><div className="mt-2 text-sm font-semibold text-white">{v}</div></div></BentoItem>)}</BentoGrid></ResourceSection><ResourceSection title="Converged planes" description="The platform view is intentionally composed from existing domain planes rather than separate control systems."><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{['Control Plane','Execution','Connector Fabric','AI Fabric','Reliability & Operations','Security & Governance','Sector Platform'].map(x => <div key={x} className="rounded-xl border border-white/[.07] bg-white/[.015] p-4 text-sm text-slate-200"><span className="mb-2 block text-[9px] font-mono uppercase tracking-wider text-slate-500">Domain label · not health evidence</span>{x}</div>)}</div></ResourceSection></div>}

    {tab === 'platform' && <ResourceSection title="Authoritative platform state" description="The browser displays observed state only. Empty or missing upstream state remains unknown."><div className="grid gap-3 md:grid-cols-2"><div className="rounded-xl border border-white/[.07] bg-black/15 p-4"><div className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-500">Read model state</div><div className="mt-2 text-lg font-semibold text-white">{value(model?.state)}</div><div className="mt-2 text-xs text-slate-500">schema {value(model?.schema)} · workspace {value(model?.workspaceId ?? model?.workspace_id)}</div></div><div className="rounded-xl border border-white/[.07] bg-black/15 p-4"><div className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-500">Deep health</div><div className="mt-2 text-lg font-semibold text-white">{value(deep?.state ?? deep?.status ?? deep?.overall)}</div><div className="mt-2 text-xs text-slate-500">authority source {value(deep?.authoritySource ?? deep?.authority_source)}</div></div></div></ResourceSection>}

    {tab === 'evidence' && <ResourceSection title="Certification evidence" description="Structural evidence is distinct from live production proof."><div className="grid gap-3 md:grid-cols-2">{gate.evidence.map(x => <div key={x} className="flex gap-3 rounded-xl border border-white/[.07] bg-white/[.015] p-4 text-sm text-slate-300"><ShieldCheck className="h-4 w-4 shrink-0 text-slate-400" />{x}</div>)}</div>{gate.evidence.length === 0 && <div className="rounded-xl border border-amber-400/15 bg-amber-400/[.025] p-4 text-sm leading-6 text-amber-200">No authoritative certification evidence is currently loaded. The static fallback is not evidence and no convergence is asserted.</div>}<div className="mt-4 rounded-xl border border-amber-400/15 bg-amber-400/[.025] p-4 text-xs leading-6 text-slate-500">IPC-19 remains a live-environment proof boundary. The Command Center cannot turn structural convergence into production certification.</div></ResourceSection>}

    {tab === 'blockers' && <ResourceSection title="Exposure blockers" description="These blockers remain visible until authoritative evidence and lifecycle decisions exist."><div className="space-y-3">{gate.blockers.map(x => <div key={x} className="flex gap-3 rounded-xl border border-rose-400/15 bg-rose-400/[.025] p-4 text-sm leading-6 text-slate-300"><CircleAlert className="h-4 w-4 shrink-0 text-rose-300" />{x}</div>)}</div></ResourceSection>}

    {tab === 'certification' && <ResourceSection title="Final certification boundary" description="Structural readiness is evidence only. Production certification and customer exposure remain backend-authoritative lifecycle decisions."><div className="rounded-2xl border border-cyan-300/10 bg-cyan-300/[.02] p-5"><div className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-cyan-300" /><div><div className="text-sm font-semibold text-white">{gate.status === 'STRUCTURALLY_READY' ? 'STRUCTURALLY READY · PRODUCTION NOT CERTIFIED' : gate.status}</div><div className="mt-1 text-xs text-slate-500">schema {gate.schema} · observed {gate.observedAt}</div></div></div><p className="mt-4 text-sm leading-6 text-slate-400">This UI can explain readiness and blockers. It cannot certify itself, admit customer exposure, or mutate authoritative lifecycle state.</p></div></ResourceSection>}
  </ResourceShell></PageContainer>;
}
