import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, LockKeyhole, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';

type ApprovalMode = 'none' | 'single' | 'dual';
type Specialist = { engine_id: string; capability: string };
type AdmissionPolicy = {
  schema_version: 'kdo.director.mission-admission-policy.v1';
  enabled: boolean;
  auto_admit_actions: string[];
  approval_modes: Record<string, ApprovalMode>;
  max_estimated_tokens: number;
  max_tasks: number;
  allowed_specialists: Specialist[];
};

const DEFAULT_POLICY: AdmissionPolicy = {
  schema_version: 'kdo.director.mission-admission-policy.v1',
  enabled: true,
  auto_admit_actions: ['scheduled_content_research'],
  approval_modes: {
    scheduled_content_research: 'none',
    content_publish: 'dual',
  },
  max_estimated_tokens: 12000,
  max_tasks: 5,
  allowed_specialists: [
    { engine_id: 'content_intelligence', capability: 'research.analyze' },
    { engine_id: 'content_drafting', capability: 'content.draft_text' },
  ],
};

const SPECIALISTS: Specialist[] = [
  { engine_id: 'content_intelligence', capability: 'research.analyze' },
  { engine_id: 'content_drafting', capability: 'content.draft_text' },
];

function normalizePolicy(value: any): AdmissionPolicy {
  if (!value || typeof value !== 'object') return DEFAULT_POLICY;
  return {
    schema_version: 'kdo.director.mission-admission-policy.v1',
    enabled: value.enabled === true,
    auto_admit_actions: Array.isArray(value.auto_admit_actions) ? value.auto_admit_actions.filter((item: unknown): item is string => typeof item === 'string') : [],
    approval_modes: value.approval_modes && typeof value.approval_modes === 'object' ? value.approval_modes : {},
    max_estimated_tokens: Number.isInteger(value.max_estimated_tokens) ? value.max_estimated_tokens : DEFAULT_POLICY.max_estimated_tokens,
    max_tasks: Number.isInteger(value.max_tasks) ? value.max_tasks : DEFAULT_POLICY.max_tasks,
    allowed_specialists: Array.isArray(value.allowed_specialists) ? value.allowed_specialists.filter((item: any) => item && typeof item.engine_id === 'string' && typeof item.capability === 'string') : [],
  };
}

export function WorkspaceAdmissionPolicyPanel() {
  const workspaceId = useStore((state) => state.workspaceId);
  const operatorRole = useStore((state) => state.operatorRole);
  const role = String(operatorRole ?? '').toLowerCase();
  const canEdit = ['owner', 'admin', 'superuser'].includes(role);
  const [policy, setPolicy] = useState<AdmissionPolicy>(DEFAULT_POLICY);
  const [revision, setRevision] = useState(0);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reason, setReason] = useState('Authorize bounded scheduled research and text drafting for this workspace; publishing remains separately governed.');
  const [identityProvisioning, setIdentityProvisioning] = useState(false);
  const [identityError, setIdentityError] = useState<string | null>(null);
  const [identityMessage, setIdentityMessage] = useState<string | null>(null);
  const [identityReason, setIdentityReason] = useState('Provision the workspace-bound Director identity for governed mission reads and plan staging.');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result: any = await api.getDirectorWorkspaceAdmissionPolicy();
      const data = result?.data ?? result;
      if (!data || typeof data !== 'object' || data.workspace_id !== workspaceId) {
        throw new Error('The backend did not confirm the active workspace policy scope.');
      }
      setConfigured(data.configured === true);
      setRevision(Number.isInteger(data.revision) ? data.revision : 0);
      setPolicy(data.configured === true ? normalizePolicy(data.policy) : DEFAULT_POLICY);
      setMessage(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workspace admission policy could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => { void load(); }, [load]);

  const allowed = useMemo(() => new Set(policy.allowed_specialists.map((item) => item.engine_id + ':' + item.capability)), [policy.allowed_specialists]);
  const toggleSpecialist = (specialist: Specialist, checked: boolean) => {
    setPolicy((current) => ({
      ...current,
      allowed_specialists: checked
        ? [...current.allowed_specialists.filter((item) => !(item.engine_id === specialist.engine_id && item.capability === specialist.capability)), specialist]
        : current.allowed_specialists.filter((item) => !(item.engine_id === specialist.engine_id && item.capability === specialist.capability)),
    }));
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!canEdit || !workspaceId || saving) return;
    if (reason.trim().length < 8) {
      setError('Provide an audit reason of at least 8 characters.');
      return;
    }
    if (!Number.isInteger(policy.max_estimated_tokens) || policy.max_estimated_tokens < 100 || policy.max_estimated_tokens > 12000) {
      setError('Maximum estimated tokens must be a whole number between 100 and 12,000.');
      return;
    }
    if (!Number.isInteger(policy.max_tasks) || policy.max_tasks < 1 || policy.max_tasks > 6) {
      setError('Maximum tasks must be a whole number between 1 and 6.');
      return;
    }
    if (policy.enabled && policy.auto_admit_actions.includes('scheduled_content_research')) {
      const requiredPairs = SPECIALISTS.map((item) => item.engine_id + ':' + item.capability);
      if (!requiredPairs.every((pair) => allowed.has(pair))) {
        setError('The scheduled research pilot requires both the Content Intelligence research and Content Drafting text capabilities.');
        return;
      }
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const result: any = await api.saveDirectorWorkspaceAdmissionPolicy({
        policy,
        expected_revision: revision,
        reason: reason.trim(),
      });
      const data = result?.data ?? result;
      if (data?.saved !== true) throw new Error('The backend did not confirm a durable policy save.');
      setRevision(Number.isInteger(data.revision) ? data.revision : revision + 1);
      setConfigured(true);
      await load();
      setMessage('Policy saved with a durable revision and audit record. Mission admission still does not grant execution or publishing authority.');
    } catch (err) {
      const status = (err as any)?.status;
      const detail = err instanceof Error ? err.message : 'Workspace admission policy could not be saved.';
      setError(status === 409 ? 'The policy changed in another session. Reload the current revision before saving again.' : detail);
    } finally {
      setSaving(false);
    }
  };

  const provisionDirectorIdentity = async () => {
    if (!canEdit || !workspaceId || identityProvisioning || identityReason.trim().length < 8) return;
    setIdentityProvisioning(true);
    setIdentityError(null);
    setIdentityMessage(null);
    try {
      const result: any = await api.provisionDirectorWorkloadIdentity({ reason: identityReason.trim() });
      const data = result?.data ?? result;
      if (
        data?.workspace_id !== workspaceId
        || data?.status !== 'active'
        || typeof data?.agent_id !== 'string'
        || data?.key_enrolled !== false
        || data?.session_created !== false
        || data?.swarm_scope_granted !== false
        || data?.execution_authority !== false
        || data?.publishing_authority !== false
        || !Array.isArray(data?.granted_scopes)
        || data.granted_scopes.length !== 2
        || !['director:read', 'director:dispatch'].every((scope) => data.granted_scopes.includes(scope))
      ) {
        throw new Error('The backend response did not confirm the expected workspace-bound, no-execution identity contract.');
      }
      setIdentityMessage(`Director identity ${data.agent_id} is active for this workspace. No key or session is enrolled; no Swarm, execution or publishing authority was granted.`);
    } catch (err) {
      const status = (err as any)?.status;
      const detail = err instanceof Error ? err.message : 'Director identity provisioning failed.';
      setIdentityError(status === 409 ? 'A Director identity already exists or the request conflicts. No existing identity was replaced.' : detail);
    } finally {
      setIdentityProvisioning(false);
    }
  };

  const setAutoAdmission = (enabled: boolean) => setPolicy((current) => ({
    ...current,
    enabled,
    auto_admit_actions: enabled ? ['scheduled_content_research'] : [],
    approval_modes: {
      ...current.approval_modes,
      scheduled_content_research: enabled ? 'none' : 'single',
      content_publish: 'dual',
    },
  }));

  return <section className="rounded-2xl border border-cyan-400/20 bg-slate-950/65 p-4 sm:p-5" aria-label="Workspace mission admission policy">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-[9px] font-bold uppercase tracking-[.18em] text-cyan-200/70"><ShieldCheck className="h-3.5 w-3.5"/> Workspace governance · revisioned policy</div>
        <h3 className="mt-1 text-sm font-semibold text-white">Scheduled mission admission policy</h3>
        <p className="mt-1 max-w-3xl text-[10px] leading-relaxed text-slate-400">Configure which low-risk scheduled missions may be admitted automatically and which specialist capabilities they may use. Admission is not task approval, worker dispatch, Action Kernel authorization or permission to publish.</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className={'rounded-full border px-2 py-1 text-[9px] ' + (configured ? 'border-emerald-400/25 bg-emerald-400/5 text-emerald-200' : 'border-amber-400/25 bg-amber-400/5 text-amber-100')}>{configured ? 'POLICY CONFIGURED' : 'DRAFT · NOT SAVED'}</span>
        <button type="button" onClick={() => void load()} disabled={loading || saving} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[9px] text-slate-300 hover:bg-white/5 disabled:opacity-50"><RefreshCw className={'h-3 w-3 ' + (loading ? 'animate-spin' : '')}/>Refresh</button>
      </div>
    </div>

    <div className="mt-3 flex flex-wrap gap-2 text-[9px] text-slate-500">
      <span>Workspace · <span className="font-mono text-slate-300">{workspaceId || 'Not selected'}</span></span>
      <span>Policy revision · <span className="font-mono text-slate-300">{revision}</span></span>
      <span>Execution authority · <span className="text-amber-200">Not granted</span></span>
      <span>External action authority · <span className="text-amber-200">Not granted</span></span>
    </div>

    {loading ? <div className="mt-4 flex items-center gap-2 text-xs text-slate-400"><Loader2 className="h-4 w-4 animate-spin"/>Loading authoritative workspace policy…</div> : <form onSubmit={(event) => void save(event)} className="mt-4 space-y-4">
      <div className="rounded-xl border border-white/10 bg-black/15 p-3">
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={policy.enabled && policy.auto_admit_actions.includes('scheduled_content_research')} onChange={(event) => setAutoAdmission(event.target.checked)} disabled={!canEdit} className="mt-0.5 h-4 w-4 accent-cyan-400"/>
          <span><span className="block text-xs font-semibold text-slate-100">Automatically admit scheduled research and drafting missions</span><span className="mt-1 block text-[10px] leading-relaxed text-slate-400">Only the <code>scheduled_content_research</code> mission type. It does not auto-admit publishing or other external actions.</span></span>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-black/15 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-100/80">Allowed specialist capabilities</div>
          <p className="mt-1 text-[9px] text-slate-500">Exact engine/capability pairs; no wildcard grants.</p>
          <div className="mt-3 space-y-3">
            {SPECIALISTS.map((item) => {
              const key = item.engine_id + ':' + item.capability;
              return <label key={key} className="flex cursor-pointer items-start gap-2">
                <input type="checkbox" checked={allowed.has(key)} onChange={(event) => toggleSpecialist(item, event.target.checked)} disabled={!canEdit} className="mt-0.5 h-4 w-4 accent-cyan-400"/>
                <span><span className="block text-[10px] font-medium text-slate-200">{item.engine_id}</span><code className="text-[9px] text-slate-500">{item.capability}</code></span>
              </label>;
            })}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/15 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-100/80">Resource bounds</div>
          <label className="mt-3 block text-[10px] text-slate-300">Maximum estimated tokens <span className="text-slate-500">(100–12,000)</span><input type="number" min={100} max={12000} step={100} value={policy.max_estimated_tokens} onChange={(event) => setPolicy((current) => ({ ...current, max_estimated_tokens: Number(event.target.value) }))} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400/40 disabled:opacity-50"/></label>
          <label className="mt-3 block text-[10px] text-slate-300">Maximum tasks per mission <span className="text-slate-500">(1–6)</span><input type="number" min={1} max={6} step={1} value={policy.max_tasks} onChange={(event) => setPolicy((current) => ({ ...current, max_tasks: Number(event.target.value) }))} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400/40 disabled:opacity-50"/></label>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-black/15 p-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-100/80">Approval modes</div>
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><div className="text-[10px] text-slate-300">Scheduled research admission</div><div className="mt-1 rounded-lg border border-white/5 bg-slate-950 px-3 py-2 text-[10px] text-emerald-200">{policy.enabled && policy.auto_admit_actions.includes('scheduled_content_research') ? 'No additional admission approval · policy-limited' : 'Single approval required'}</div></div>
          <label className="block text-[10px] text-slate-300">Content publishing approval mode
            <select value={policy.approval_modes.content_publish === 'single' ? 'single' : 'dual'} onChange={(event) => setPolicy((current) => ({ ...current, approval_modes: { ...current.approval_modes, content_publish: event.target.value as 'single' | 'dual' } }))} disabled={!canEdit} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-[10px] text-amber-100 outline-none focus:border-cyan-400/40 disabled:opacity-50">
              <option value="dual">Dual approval</option>
              <option value="single">Single approval</option>
            </select>
            <span className="mt-1 block text-[9px] text-slate-500">Publishing can never be set to automatic admission here.</span>
          </label>
        </div>
        <p className="mt-2 text-[9px] leading-relaxed text-slate-500">Publishing remains outside automatic admission. Guardian policy and Action Kernel authorization are still required for every external publish action.</p>
      </div>

      <label className="block text-[10px] text-slate-300">Audit reason<input value={reason} onChange={(event) => setReason(event.target.value)} minLength={8} maxLength={500} required disabled={!canEdit} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400/40 disabled:opacity-50"/></label>

      {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[10px] text-rose-200"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0"/>{error}</div>}
      {message && <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[10px] leading-relaxed text-emerald-100"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0"/>{message}</div>}

      {!canEdit && <div className="flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[.04] p-3 text-[10px] leading-relaxed text-amber-100"><LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0"/>Editing requires an authenticated workspace owner/admin session. The backend revalidates the human identity and role when saving.</div>}

      <div className="flex flex-col gap-2 border-t border-white/5 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-[9px] text-slate-500">Optimistic concurrency · expected revision {revision} · server-side audit</span>
        <button type="submit" disabled={!canEdit || !workspaceId || saving || loading || reason.trim().length < 8 || !policy.allowed_specialists.length} className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-400/10 px-4 py-2 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-40">{saving ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <Save className="h-3.5 w-3.5"/>}{saving ? 'Saving policy…' : 'Save workspace policy'}</button>
      </div>
    </form>}

    <div className="mt-4 rounded-xl border border-violet-400/20 bg-violet-500/[.035] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/80">Director workload identity</div>
          <div className="mt-1 text-xs font-semibold text-slate-100">Provision the workspace-bound Director principal</div>
          <p className="mt-1 max-w-3xl text-[10px] leading-relaxed text-slate-400">Owner/admin-only and audit-recorded. This creates only the Director identity with <code>director:read</code> and <code>director:dispatch</code> grants. It does not enroll a key or session, grant Swarm access, approve tasks, execute work or publish content.</p>
        </div>
        <span className="rounded-full border border-amber-400/20 px-2 py-1 text-[9px] text-amber-200">NO EXECUTION AUTHORITY</span>
      </div>
      <label className="mt-3 block text-[10px] text-slate-300">Identity provisioning audit reason
        <input value={identityReason} onChange={(event) => setIdentityReason(event.target.value)} minLength={8} maxLength={500} disabled={!canEdit || identityProvisioning} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-violet-400/40 disabled:opacity-50"/>
      </label>
      {identityError && <div role="alert" className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[10px] text-rose-200">{identityError}</div>}
      {identityMessage && <div role="status" className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[10px] leading-relaxed text-emerald-100">{identityMessage}</div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[9px] text-slate-500">Workspace scope · {workspaceId || 'Not selected'} · environment · server-configured</span>
        <button type="button" onClick={() => void provisionDirectorIdentity()} disabled={!canEdit || !workspaceId || identityProvisioning || identityReason.trim().length < 8} className="inline-flex items-center justify-center gap-2 rounded-lg border border-violet-300/25 bg-violet-400/10 px-4 py-2 text-[10px] font-semibold text-violet-100 hover:bg-violet-400/15 disabled:cursor-not-allowed disabled:opacity-40">{identityProvisioning ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <ShieldCheck className="h-3.5 w-3.5"/>}{identityProvisioning ? 'Provisioning identity…' : 'Provision Director identity'}</button>
      </div>
      {!canEdit && <div className="mt-2 text-[9px] text-amber-200">A verified workspace owner/admin session is required. The backend revalidates the signed human identity.</div>}
    </div>
  </section>;
}
