import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bot, BrainCircuit, CircleHelp, Gauge, LockKeyhole, Network, RefreshCw, ShieldCheck, Sparkles, Workflow, Plus, X } from 'lucide-react';
import { ResourceShell, type ResourceTab } from '../../components/control-plane/ResourceShell';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';

type EvidenceState = 'healthy' | 'degraded' | 'unknown';

function firstArray(payload: any, keys: string[]): any[] {
  if (Array.isArray(payload)) return payload;
  for (const key of keys) {
    const value = payload?.[key];
    if (Array.isArray(value)) return value;
  }
  return [];
}

function stateFrom(value: any): EvidenceState {
  const s = String(value ?? '').toLowerCase();
  if (['healthy', 'ready', 'active', 'online', 'ok'].includes(s)) return 'healthy';
  if (['degraded', 'error', 'failed', 'blocked', 'offline'].includes(s)) return 'degraded';
  return 'unknown';
}

function EvidenceCard({ title, icon, value, detail }: { title: string; icon: React.ReactNode; value: string; detail: string }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
      <div className="mb-3 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-slate-500">{icon}{title}</div>
      <div className="text-lg font-semibold text-slate-100">{value}</div>
      <p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p>
    </section>
  );
}

export function AIFabricPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const showToast = useStore((state) => state.showToast);
  const requestVersion = useRef(0);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [lastPartialRead, setLastPartialRead] = useState<string>();
  const [profiles, setProfiles] = useState<any>(null);
  const [workforce, setWorkforce] = useState<any>(null);
  const [readModel, setReadModel] = useState<any>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [observedAt, setObservedAt] = useState<string>();
  const [tab, setTab] = useState('overview');
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileRole, setProfileRole] = useState('assistant');
  const [profileModel, setProfileModel] = useState('');
  const [profilePrompt, setProfilePrompt] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileOutcome, setProfileOutcome] = useState<string | null>(null);
  const [providerVerificationBusy, setProviderVerificationBusy] = useState(false);
  const [providerVerification, setProviderVerification] = useState<any>(null);
  const [providerVerificationError, setProviderVerificationError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setStatus('error');
      setLoadErrors(['workspace context']);
      return;
    }

    setStatus('loading');
    const results = await Promise.allSettled([
      api.getAIProfiles(),
      api.getWorkforceExecutionStatus(),
      api.getCommandCenterReadModel(),
    ]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const valid = (value: any) => value && typeof value === 'object' && value.ok !== false && typeof value.error !== 'string';
    const errors: string[] = [];
    if (results[0].status === 'fulfilled' && valid(results[0].value)) setProfiles(results[0].value);
    else errors.push('AI profiles');
    if (results[1].status === 'fulfilled' && valid(results[1].value)) setWorkforce(results[1].value);
    else errors.push('workforce execution');
    if (results[2].status === 'fulfilled' && valid(results[2].value)) setReadModel(results[2].value);
    else errors.push('command center read model');

    const observed = [
      results[2].status === 'fulfilled' && valid(results[2].value) ? results[2].value : null,
      results[1].status === 'fulfilled' && valid(results[1].value) ? results[1].value : null,
      results[0].status === 'fulfilled' && valid(results[0].value) ? results[0].value : null,
    ].filter(Boolean).map((value: any) => value.observedAt ?? value.observed_at ?? value.timestamp).find((value) => typeof value === 'string');
    const readAt = new Date().toISOString();
    setLoadErrors(errors);
    if (errors.length === 0) {
      setObservedAt(typeof observed === 'string' ? observed : readAt);
      setLastPartialRead(undefined);
    } else {
      setLastPartialRead(readAt);
      if (typeof observed === 'string') setObservedAt(observed);
    }
    setStatus(errors.length === results.length ? 'error' : 'ready');
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    setProfiles(null);
    setWorkforce(null);
    setReadModel(null);
    setStatus('loading');
    setObservedAt(undefined);
    setLastPartialRead(undefined);
    setLoadErrors([]);
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const profileRows = useMemo(() => firstArray(profiles, ['ai_profiles', 'profiles', 'personas', 'items', 'data']), [profiles]);
  const profilesObserved = Array.isArray(profiles) || ['ai_profiles', 'profiles', 'personas', 'items', 'data'].some((key) => Array.isArray(profiles?.[key]));
  const workforceData = readModel?.sections?.workforce?.data ?? readModel?.sources?.workforce ?? readModel?.workforce ?? {};
  const layers = Array.isArray(workforceData?.layers) ? workforceData.layers : [];
  const runtimeState = stateFrom(workforce?.status ?? workforce?.health ?? workforceData?.status);
  const canonical = workforce?.canonical === true || workforce?.execution_canonical === true;
  // FIX: readModelPayload is scoped to load(); readModel is the state value in scope here.
  const explicitCertification = workforce?.certificationStatus ?? workforce?.certification_status ?? readModel?.certificationStatus ?? readModel?.certification_status;
  const certification = String(explicitCertification ?? '').toLowerCase() === 'certified' ? 'certified' : 'unknown';

  const tabs: ResourceTab[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'models', label: 'Models', disabled: true },
    { id: 'agents', label: 'Agents', disabled: true },
    { id: 'workers', label: 'Workers' },
    { id: 'tools', label: 'Tools & MCP', disabled: true },
    { id: 'policies', label: 'Policies' },
    { id: 'runs', label: 'Runs', disabled: true },
    { id: 'evidence', label: 'Evidence' },
    { id: 'certification', label: 'Certification' },
  ];

  const createProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!workspaceId || !profileName.trim() || profileBusy) return;
    setProfileBusy(true);
    setProfileOutcome(null);
    try {
      const result = await runGovernedCommand('ai_profile.create', {
        workspace_id: workspaceId,
        name: profileName.trim(),
        role: profileRole.trim() || 'assistant',
        base_model: profileModel.trim() || undefined,
        system_prompt: profilePrompt.trim() || undefined,
      });
      if (!result.ok) throw new Error(result.message);
      setProfileOutcome(result.message);
      showToast(result.lifecycle === 'completed' && result.verification === 'verified'
        ? 'AI profile creation verified'
        : 'AI profile request acknowledged; verification pending');
      setProfileName('');
      setProfilePrompt('');
      await load();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI profile creation failed';
      setProfileOutcome(message);
      showToast('AI profile creation failed: ' + message);
    } finally {
      setProfileBusy(false);
    }
  };

  const runProviderVerification = async () => {
    if (!workspaceId || providerVerificationBusy) return;
    setProviderVerificationBusy(true);
    setProviderVerificationError(null);
    try {
      const response: any = await api.runAIProviderVerification();
      const result = response?.data ?? response;
      setProviderVerification(result);
      showToast(result?.status === 'passed'
        ? 'AI provider verification passed'
        : `AI provider verification: ${String(result?.status ?? 'unknown')}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI provider verification failed';
      setProviderVerificationError(message);
      showToast('AI provider verification failed: ' + message);
    } finally {
      setProviderVerificationBusy(false);
    }
  };

  const resourceHealth: EvidenceState = runtimeState === 'degraded' ? 'degraded' : status === 'error' ? 'unknown' : runtimeState;

  return (
    <ResourceShell
      resource={{
        contractStatus: 'backend-bound',
        kind: 'AI Fabric',
        id: 'ai-fabric',
        name: 'AI Fabric',
        description: 'Unified operator surface for models, profiles, agents, workers, tools, policies and governed AI runs. Backend evidence only; no synthetic AI state.',
        health: resourceHealth,
        certification,
        observedAt,
      }}
      tabs={tabs}
      activeTab={tab}
      onTabChange={setTab}
      actions={<div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!workspaceId} onClick={() => setProfileOpen((value) => !value)} leftIcon={<Plus className="h-3.5 w-3.5" />}>Create AI profile</Button><button type="button" onClick={() => void load()} disabled={status === 'loading'} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/[.06] px-3 text-xs font-semibold text-cyan-100"><RefreshCw className={`h-3.5 w-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />Sync evidence</button></div>}
    >
      {profileOpen && <Card className="mb-4 space-y-3 border border-cyan-400/15 bg-cyan-400/[0.025] p-4">
        <div className="flex items-center justify-between gap-2"><div><h2 className="text-sm font-semibold text-slate-100">Create workspace AI profile</h2><p className="mt-1 text-[11px] text-slate-400">Creates a profile through the governed KCPG command. This does not create an autonomous agent or grant execution authority.</p></div><button type="button" onClick={() => setProfileOpen(false)} aria-label="Close profile form" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X className="h-4 w-4" /></button></div>
        <form onSubmit={(event) => void createProfile(event)} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <label className="text-xs text-slate-400">Profile name *<input required value={profileName} onChange={(event) => setProfileName(event.target.value)} maxLength={120} placeholder="e.g. Customer support assistant" className="mt-1 min-h-10 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm text-slate-100" /></label>
          <label className="text-xs text-slate-400">Role<input value={profileRole} onChange={(event) => setProfileRole(event.target.value)} maxLength={80} className="mt-1 min-h-10 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm text-slate-100" /></label>
          <label className="text-xs text-slate-400">Base model (optional)<input value={profileModel} onChange={(event) => setProfileModel(event.target.value)} maxLength={120} placeholder="Use backend default" className="mt-1 min-h-10 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm text-slate-100" /></label>
          <label className="text-xs text-slate-400 md:col-span-2">System prompt (optional)<textarea value={profilePrompt} onChange={(event) => setProfilePrompt(event.target.value)} maxLength={12000} rows={3} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100" /></label>
          <div className="flex flex-wrap items-center gap-3 md:col-span-2"><Button type="submit" disabled={profileBusy || !workspaceId || !profileName.trim()}>{profileBusy ? 'Creating profile…' : 'Create profile'}</Button><span className="text-[10px] font-mono text-slate-500">Workspace · {workspaceId || 'NOT BOUND'}</span></div>
        </form>
        {profileOutcome && <p role="status" aria-live="polite" className="rounded-lg border border-white/10 bg-black/20 p-3 text-xs text-slate-300">{profileOutcome}</p>}
      </Card>}
      {loadErrors.length > 0 && <div role="status" className="mb-4 rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">Partial AI Fabric refresh. Unavailable sources: {loadErrors.join(', ')}. Last-known workspace evidence is retained and may be stale.{lastPartialRead && <span className="block mt-1 text-[10px] text-amber-200/70">Latest partial read: {new Date(lastPartialRead).toLocaleString()}</span>}</div>}
      {tab === 'overview' && (
        <div className="space-y-4">
          <BentoGrid className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 md:auto-rows-[145px]" aria-label="AI Fabric evidence overview">
            <BentoItem span="stat"><EvidenceCard title="Profiles" icon={<Bot className="h-3.5 w-3.5 text-cyan-300" />} value={profilesObserved ? String(profileRows.length) : 'UNKNOWN'} detail={profilesObserved ? 'Authoritative profile rows returned by the current backend contract.' : 'No profile roster was returned; this is not interpreted as zero profiles.'} /></BentoItem>
            <BentoItem span="stat"><EvidenceCard title="Workforce runtime" icon={<Workflow className="h-3.5 w-3.5 text-violet-300" />} value={canonical ? 'CANONICAL' : 'UNKNOWN'} detail="Execution authority remains outside the AI Fabric UI." /></BentoItem>
            <BentoItem span="stat"><EvidenceCard title="Runtime layers" icon={<Network className="h-3.5 w-3.5 text-emerald-300" />} value={layers.length ? String(layers.length) : 'UNKNOWN'} detail="Only layers returned by the workspace-scoped read model are displayed." /></BentoItem>
            <BentoItem span="stat"><EvidenceCard title="Authority" icon={<LockKeyhole className="h-3.5 w-3.5 text-amber-300" />} value="ACTION KERNEL" detail="AI proposals do not become execution authority." /></BentoItem>
          </BentoGrid>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <div className="mb-4 flex items-center gap-2 text-xs font-mono uppercase tracking-[.18em] text-slate-300"><BrainCircuit className="h-4 w-4 text-cyan-300" />Canonical AI control path</div>
              <div className="space-y-2">
                {['Model / provider', 'Profile / agent identity', 'Policy + budget', 'Objective / plan', 'Action Intent', 'Governance + authorization', 'Action Kernel', 'Provider receipt', 'Verification + evidence'].map((step, index) => (
                  <div key={step} className="flex items-center gap-3 rounded-xl border border-white/8 bg-black/15 px-3 py-2 text-xs text-slate-300"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-cyan-400/10 font-mono text-[10px] text-cyan-300">{String(index + 1).padStart(2, '0')}</span>{step}</div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <div className="mb-4 flex items-center gap-2 text-xs font-mono uppercase tracking-[.18em] text-slate-300"><ShieldCheck className="h-4 w-4 text-emerald-300" />AI safety boundary</div>
              <div className="space-y-3 text-sm text-slate-400">
                <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.04] p-3">AI may propose analysis, plans and ActionIntents. It does not directly call infrastructure providers.</div>
                <div className="rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-3">Authorization is evaluated from trusted identity, session, role and capabilities—not from an AI-requested permission.</div>
                <div className="rounded-xl border border-amber-400/15 bg-amber-400/[0.04] p-3">Unknown model, worker, tool or policy evidence remains UNKNOWN and cannot be promoted by the UI.</div>
              </div>
            </section>
          </div>

          <section className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[.025] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100"><ShieldCheck className="h-4 w-4 text-cyan-300" />Live AI provider verification</h2>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">Runs two synthetic prompts against the configured routine and Director reasoning routes. This does not read Gmail, create missions or ActionIntents, publish content, or grant execution authority.</p>
              </div>
              <Button size="sm" disabled={!workspaceId || providerVerificationBusy} onClick={() => void runProviderVerification()}>
                {providerVerificationBusy ? 'Verifying…' : 'Verify AI providers'}
              </Button>
            </div>
            {providerVerificationError && <p role="alert" className="mt-3 rounded-lg border border-rose-400/20 bg-rose-400/[.04] p-3 text-xs text-rose-200">{providerVerificationError}</p>}
            {providerVerification && (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-mono uppercase tracking-wider text-slate-300">Result: {String(providerVerification.status ?? 'unknown')}</span>
                  <span className="text-slate-500">Authority: {String(providerVerification.execution_authority ?? 'unknown')}</span>
                  <span className="text-slate-500">Side effects: {String(providerVerification.side_effects ?? 'unknown')}</span>
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {(['routine_email_classification', 'director_synthesis'] as const).map((key) => {
                    const check = providerVerification.checks?.[key];
                    if (!check) return null;
                    return (
                      <div key={key} className="rounded-xl border border-white/10 bg-black/20 p-3">
                        <div className="text-xs font-semibold text-slate-200">{key === 'director_synthesis' ? 'Director reasoning' : 'Routine classification'}</div>
                        <div className="mt-1 text-[10px] font-mono uppercase text-slate-400">{String(check.status ?? 'unknown')}</div>
                        <div className="mt-2 text-xs text-slate-300">{check.actual ? `${String(check.actual.provider ?? 'unknown')} · ${String(check.actual.model ?? 'unknown')}` : 'No successful provider response'}</div>
                        <div className="mt-1 text-[10px] text-slate-500">Expected: {String(check.expected?.model ?? 'unknown')}</div>
                        {Array.isArray(check.attempted_routes) && check.attempted_routes.length > 0 && <div className="mt-2 break-words text-[10px] leading-4 text-slate-500">Attempted: {check.attempted_routes.join(' → ')}</div>}
                        {check.error_code && <div className="mt-2 text-[10px] text-amber-300">Reason: {String(check.error_code)}</div>}
                        {typeof check.latency_ms === 'number' && <div className="mt-1 text-[10px] text-slate-500">Latency: {Math.round(check.latency_ms)} ms</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-mono uppercase tracking-[.18em] text-slate-400"><Sparkles className="h-4 w-4 text-violet-300" />Current backend evidence</div>
            {profileRows.length ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">{profileRows.slice(0, 12).map((row: any, index: number) => <div key={`${row.id ?? row.name ?? 'profile'}-${index}`} className="rounded-xl border border-white/8 bg-black/15 p-3"><div className="truncate text-sm font-medium text-slate-200">{String(row.name ?? row.id ?? `Profile ${index + 1}`)}</div><div className="mt-1 text-[10px] font-mono uppercase text-slate-500">{String(row.status ?? row.role ?? 'observed')}</div></div>)}</div>
            ) : (
              <div className="flex items-start gap-3 rounded-xl border border-white/8 bg-black/15 p-4 text-xs leading-5 text-slate-500"><CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />The current operator contracts do not expose a complete AI roster. KDO intentionally reports UNKNOWN rather than inventing agents, models, tools or runs.</div>
            )}
          </section>
        </div>
      )}

      {tab === 'workers' && <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><h2 className="flex items-center gap-2 text-sm font-semibold text-slate-200"><Workflow className="h-4 w-4 text-cyan-300" />Workers</h2><p className="mt-2 text-sm leading-6 text-slate-400">Worker runtime evidence is projected from the existing workforce read model. Worker execution remains governed by the existing Action Kernel and durable execution path.</p><div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">{layers.length ? layers.map((layer: any, i: number) => <div key={i} className="rounded-xl border border-white/8 bg-black/15 p-3 text-xs"><div className="text-slate-200">{String(layer.name ?? layer.layer ?? `Runtime layer ${i + 1}`)}</div><div className="mt-1 text-slate-500">{String(layer.status ?? 'UNKNOWN')}</div></div>) : <div className="text-xs text-slate-500">No worker-layer detail exposed by the current read contract.</div>}</div></section>}
      {tab === 'policies' && <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><h2 className="flex items-center gap-2 text-sm font-semibold text-slate-200"><ShieldCheck className="h-4 w-4 text-emerald-300" />AI policy boundary</h2><p className="mt-2 text-sm leading-6 text-slate-400">Policies, budgets and capabilities are governance inputs. This page does not infer policy state from model output and exposes no direct provider mutation.</p></section>}
      {tab === 'evidence' && <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><h2 className="flex items-center gap-2 text-sm font-semibold text-slate-200"><Gauge className="h-4 w-4 text-amber-300" />Evidence</h2><p className="mt-2 text-sm leading-6 text-slate-400">Observed at: {observedAt ?? 'UNKNOWN'} · Profiles endpoint: {profiles ? 'BOUND' : 'UNAVAILABLE'} · Workforce endpoint: {workforce ? 'BOUND' : 'UNAVAILABLE'} · Read model: {readModel ? 'BOUND' : 'UNAVAILABLE'}.</p></section>}
      {tab === 'certification' && <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"><h2 className="flex items-center gap-2 text-sm font-semibold text-slate-200"><ShieldCheck className="h-4 w-4 text-cyan-300" />Certification</h2><p className="mt-2 text-sm leading-6 text-slate-400">This surface does not grant certification. It displays only backend-proven runtime evidence. Provider/model/worker certification must be established by the authoritative governance and certification services.</p></section>}
      {['models', 'agents', 'tools', 'runs'].includes(tab) && <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.04] p-5 text-sm text-slate-400">This resource tab is reserved for an authoritative backend read contract. It is intentionally not populated with simulated data.</section>}
    </ResourceShell>
  );
}

export default AIFabricPage;
