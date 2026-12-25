import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, LockKeyhole, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { deriveDirectorAgentId } from '../../lib/directorWorkloadKeyStore';
import { useStore } from '../../store/useStore';
import { DirectorPublishHandoffPanel } from './DirectorPublishHandoffPanel';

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
    { engine_id: 'knowledge_base', capability: 'knowledge.retrieve_brand_material' },
    { engine_id: 'content_drafting', capability: 'content.draft_text' },
  ],
};

const SPECIALISTS: Specialist[] = [
  { engine_id: 'knowledge_base', capability: 'knowledge.retrieve_brand_material' },
  { engine_id: 'content_drafting', capability: 'content.draft_text' },
];

async function deriveEd25519JwkThumbprint(publicJwk: { kty: 'OKP'; crv: 'Ed25519'; x: string }): Promise<string> {
  const canonical = JSON.stringify({ crv: publicJwk.crv, kty: publicJwk.kty, x: publicJwk.x });
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  const bytes = new Uint8Array(digest);
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function deriveEngineeringWorkerAgentId(workspaceId: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(workspaceId));
  const prefix = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 20);
  return 'kdo-engineering-worker-' + prefix;
}

function normalizePolicy(value: any): AdmissionPolicy {
  if (!value || typeof value !== 'object') return DEFAULT_POLICY;
  const storedSpecialists = Array.isArray(value.allowed_specialists)
    ? value.allowed_specialists.filter((item: any) => item && typeof item.engine_id === 'string' && typeof item.capability === 'string')
    : [];
  const allowedSpecialists = storedSpecialists.filter(
    (item: Specialist) => !(item.engine_id === 'content_intelligence' && item.capability === 'research.analyze'),
  );
  const hadLegacyResearch = storedSpecialists.some(
    (item: Specialist) => item.engine_id === 'content_intelligence' && item.capability === 'research.analyze',
  );
  if (
    hadLegacyResearch
    && !allowedSpecialists.some(
      (item: Specialist) => item.engine_id === 'knowledge_base' && item.capability === 'knowledge.retrieve_brand_material',
    )
  ) {
    allowedSpecialists.push({
      engine_id: 'knowledge_base',
      capability: 'knowledge.retrieve_brand_material',
    });
  }
  return {
    schema_version: 'kdo.director.mission-admission-policy.v1',
    enabled: value.enabled === true,
    auto_admit_actions: Array.isArray(value.auto_admit_actions) ? value.auto_admit_actions.filter((item: unknown): item is string => typeof item === 'string') : [],
    approval_modes: value.approval_modes && typeof value.approval_modes === 'object' ? value.approval_modes : {},
    max_estimated_tokens: Number.isInteger(value.max_estimated_tokens) ? value.max_estimated_tokens : DEFAULT_POLICY.max_estimated_tokens,
    max_tasks: Number.isInteger(value.max_tasks) ? value.max_tasks : DEFAULT_POLICY.max_tasks,
    allowed_specialists: allowedSpecialists,
  };
}

export function WorkspaceAdmissionPolicyPanel() {
  const workspaceId = useStore((state) => state.workspaceId);
  const operatorRole = useStore((state) => state.operatorRole);
  const role = String(operatorRole ?? '').toLowerCase();
  const canEdit = ['owner', 'admin', 'superuser'].includes(role);
  const canRegisterEngineeringIdentity = ['owner', 'admin'].includes(role);
  const [policy, setPolicy] = useState<AdmissionPolicy>(DEFAULT_POLICY);
  const [revision, setRevision] = useState(0);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reason, setReason] = useState("Authorize scheduled brand-content missions to retrieve topics and source material only from this workspace's KDO Knowledge Base and create text drafts; publishing remains separately governed.");
  const [identityProvisioning, setIdentityProvisioning] = useState(false);
  const [identityError, setIdentityError] = useState<string | null>(null);
  const [identityMessage, setIdentityMessage] = useState<string | null>(null);
  const [identityReason, setIdentityReason] = useState('Provision the workspace-bound Director identity for governed mission reads and plan staging.');
  const [engineeringIdentityProvisioning, setEngineeringIdentityProvisioning] = useState(false);
  const [engineeringIdentityError, setEngineeringIdentityError] = useState<string | null>(null);
  const [engineeringIdentityMessage, setEngineeringIdentityMessage] = useState<string | null>(null);
  const [engineeringIdentityReason, setEngineeringIdentityReason] = useState('Register the dedicated isolated Engineering Worker as a proposed workspace identity; grant no permissions or execution authority.');
  const [engineeringActivationBusy, setEngineeringActivationBusy] = useState(false);
  const [engineeringActivationError, setEngineeringActivationError] = useState<string | null>(null);
  const [engineeringActivationMessage, setEngineeringActivationMessage] = useState<string | null>(null);
  const [engineeringPublicJwk, setEngineeringPublicJwk] = useState('');
  const [engineeringActivationReason, setEngineeringActivationReason] = useState('Authorize only the registered worker build capability with its own Ed25519 workload key.');

  const [renewalProbeBusy, setRenewalProbeBusy] = useState(false);
  const [renewalProbeError, setRenewalProbeError] = useState<string | null>(null);
  const [renewalProbeResult, setRenewalProbeResult] = useState<Record<string, unknown> | null>(null);
  const [keyEnrollment, setKeyEnrollment] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [keyMessage, setKeyMessage] = useState<string | null>(null);
  const [keyReason, setKeyReason] = useState('Enroll the KDO runtime-held Director key and verify DPoP possession plus the Vault-backed signer.');
  const [swarmAuthorityBusy, setSwarmAuthorityBusy] = useState(false);
  const [swarmAuthorityError, setSwarmAuthorityError] = useState<string | null>(null);
  const [swarmAuthorityMessage, setSwarmAuthorityMessage] = useState<string | null>(null);
  const [swarmAuthorityReason, setSwarmAuthorityReason] = useState('Grant the existing workspace Director identity only bounded Swarm assessment and worker-wave authority; publishing and unrestricted execution remain denied.');
  const [verificationAuthorityBusy, setVerificationAuthorityBusy] = useState(false);
  const [verificationAuthorityError, setVerificationAuthorityError] = useState<string | null>(null);
  const [verificationAuthorityMessage, setVerificationAuthorityMessage] = useState<string | null>(null);
  const [verificationAuthorityReason, setVerificationAuthorityReason] = useState('Grant the existing workspace Director identity only verification:request and verification:read for the native verifier; no task approval, execution or publishing authority.');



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
        setError('Scheduled brand content requires both the workspace Knowledge Base retrieval and Content Drafting text capabilities.');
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

  const provisionEngineeringWorkerIdentity = async () => {
    const workerId = 'kdo-engineering-worker-primary-01';
    if (!canRegisterEngineeringIdentity || !workspaceId || engineeringIdentityProvisioning || engineeringIdentityReason.trim().length < 8) return;
    setEngineeringIdentityProvisioning(true);
    setEngineeringIdentityError(null);
    setEngineeringIdentityMessage(null);
    try {
      const result: any = await api.provisionEngineeringWorkerIdentity({
        worker_id: workerId,
        reason: engineeringIdentityReason.trim(),
      });
      const data = result?.data ?? result;
      if (
        data?.workspace_id !== workspaceId
        || data?.worker_id !== workerId
        || data?.status !== 'proposed'
        || typeof data?.agent_id !== 'string'
        || !Array.isArray(data?.declared_capabilities)
        || data.declared_capabilities.length !== 0
        || data?.permission_grants_created !== 0
        || data?.workload_keys_created !== 0
        || data?.workload_sessions_created !== 0
        || data?.execution_authority !== false
        || data?.publishing_authority !== false
        || data?.director_authority !== false
      ) {
        throw new Error('The backend response did not confirm a proposed, workspace-bound identity with zero grants, keys, sessions or authority.');
      }
      setEngineeringIdentityMessage(`Proposed identity registered. Agent ID: ${data.agent_id}. Worker ID: ${data.worker_id}. No permissions, workload key, session, execution, publishing or Director authority was created. The worker remains disabled.`);
    } catch (err) {
      const status = (err as any)?.status;
      const detail = err instanceof Error ? err.message : 'Engineering Worker identity registration failed.';
      setEngineeringIdentityError(status === 409
        ? 'An Engineering Worker identity already exists for this workspace. Nothing was replaced; inspect the Agent Registry before proceeding.'
        : detail);
    } finally {
      setEngineeringIdentityProvisioning(false);
    }
  };

  const activateEngineeringWorkerIdentity = async () => {
    const workerId = 'kdo-engineering-worker-primary-01';
    if (!canRegisterEngineeringIdentity || !workspaceId || engineeringActivationBusy || engineeringActivationReason.trim().length < 8) return;
    setEngineeringActivationBusy(true);
    setEngineeringActivationError(null);
    setEngineeringActivationMessage(null);
    try {
      let publicJwk: any;
      try {
        publicJwk = JSON.parse(engineeringPublicJwk);
      } catch {
        throw new Error('Paste the public Ed25519 JWK JSON generated from the worker-held private key.');
      }
      if (
        !publicJwk || typeof publicJwk !== 'object'
        || publicJwk.kty !== 'OKP' || publicJwk.crv !== 'Ed25519'
        || typeof publicJwk.x !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(publicJwk.x)
        || Object.keys(publicJwk).some((key) => !['kty', 'crv', 'x'].includes(key))
      ) {
        throw new Error('The public key must contain only kty=OKP, crv=Ed25519 and a 43-character base64url x value.');
      }
      const agentId = await deriveEngineeringWorkerAgentId(workspaceId);
      const result: any = await api.activateEngineeringWorkerIdentity(agentId, {
        worker_id: workerId,
        public_jwk: publicJwk,
        session_ttl_seconds: 28800,
        reason: engineeringActivationReason.trim(),
      });
      const data = result?.data ?? result;
      if (
        data?.workspace_id !== workspaceId
        || data?.agent_id !== agentId
        || data?.worker_id !== workerId
        || data?.status !== 'active'
        || !Array.isArray(data?.granted_scopes)
        || data.granted_scopes.length !== 1
        || data.granted_scopes[0] !== 'engineering:execute_build'
        || typeof data?.key_id !== 'string'
        || data?.key_thumbprint !== await deriveEd25519JwkThumbprint(publicJwk)
        || typeof data?.session_id !== 'string'
        || data?.publishing_authority !== false
        || data?.director_authority !== false
      ) {
        throw new Error('The backend did not confirm the exact build-only identity, key and session contract.');
      }
      setEngineeringActivationMessage(
        `Machine identity activated: ${agentId}. The only workload scope is engineering:execute_build. Publishing and Director authority remain false. The worker process remains disabled until its separate runtime configuration is completed and explicitly enabled.`,
      );
    } catch (err) {
      const status = (err as any)?.status;
      const detail = err instanceof Error ? err.message : 'Engineering Worker activation failed.';
      setEngineeringActivationError(status === 409
        ? 'The identity is no longer in the expected proposed state or a key/grant conflict exists. No replacement was performed; inspect the Agent Registry.'
        : detail);
    } finally {
      setEngineeringActivationBusy(false);
    }
  };

  const grantDirectorSwarmAuthority = async () => {
    if (!canRegisterEngineeringIdentity || !workspaceId || swarmAuthorityBusy || swarmAuthorityReason.trim().length < 8) return;
    setSwarmAuthorityBusy(true);
    setSwarmAuthorityError(null);
    setSwarmAuthorityMessage(null);
    try {
      const result: any = await api.grantDirectorSwarmAuthority({ reason: swarmAuthorityReason.trim() });
      const data = result?.data ?? result;
      const expectedAgentId = await deriveDirectorAgentId(workspaceId);
      if (data?.workspace_id !== workspaceId || data?.agent_id !== expectedAgentId
        || !['active', 'already_enabled'].includes(data?.status)
        || !Array.isArray(data?.granted_scopes) || data.granted_scopes.length !== 3
        || !['director:read', 'director:dispatch', 'director:swarm'].every((scope) => data.granted_scopes.includes(scope))
        || data?.publishing_authority !== false || data?.unrestricted_execution_authority !== false) {
        throw new Error('The backend did not confirm the exact three-scope Director grant and bounded authority contract.');
      }
      setSwarmAuthorityMessage('Audited Swarm authority is active for the existing Director identity. Only director:read, director:dispatch and director:swarm are granted; publishing and unrestricted execution remain denied. The existing browser key and session were not replaced.');
    } catch (err) {
      setSwarmAuthorityError(err instanceof Error ? err.message : 'Director Swarm authority upgrade failed.');
    } finally {
      setSwarmAuthorityBusy(false);
    }
  };

  const grantDirectorVerificationAuthority = async () => {
    if (!canRegisterEngineeringIdentity || !workspaceId || verificationAuthorityBusy || verificationAuthorityReason.trim().length < 8) return;
    setVerificationAuthorityBusy(true);
    setVerificationAuthorityError(null);
    setVerificationAuthorityMessage(null);
    try {
      const result: any = await api.grantDirectorVerificationAuthority({ reason: verificationAuthorityReason.trim() });
      const data = result?.data ?? result;
      const expectedAgentId = await deriveDirectorAgentId(workspaceId);
      const expectedScopes = [
        'director:read',
        'director:dispatch',
        'director:swarm',
        'director:publish_handoff',
        'verification:request',
        'verification:read',
      ];
      if (
        data?.workspace_id !== workspaceId
        || data?.agent_id !== expectedAgentId
        || data?.status !== 'active'
        || data?.authority_added !== true
        || data?.verification_request_read_only !== true
        || data?.execution_authority !== false
        || data?.publishing_authority !== false
        || data?.mission_admission_authority !== false
        || !Array.isArray(data?.new_scopes)
        || data.new_scopes.length !== 2
        || !['verification:request', 'verification:read'].every((scope) => data.new_scopes.includes(scope))
        || !Array.isArray(data?.granted_scopes)
        || data.granted_scopes.length !== expectedScopes.length
        || !expectedScopes.every((scope) => data.granted_scopes.includes(scope))
      ) {
        throw new Error('The backend did not confirm only the two expected verifier scopes with execution, publishing and mission-admission authority denied.');
      }
      setVerificationAuthorityMessage('The backend confirmed an audited grant of verification:request and verification:read to the existing workspace Director identity. No task approval, execution, mission-admission or publishing authority was added.');
    } catch (err) {
      const status = (err as any)?.status;
      const detail = err instanceof Error ? err.message : 'Director verification authority grant failed.';
      setVerificationAuthorityError(status === 409
        ? 'The Director identity is not at the expected least-privilege revision or this grant was already applied. No permissions were changed; inspect the Agent Registry.'
        : detail);
    } finally {
      setVerificationAuthorityBusy(false);
    }
  };

  const runDirectorSessionRenewalProbe = async () => {
    if (!canEdit || !workspaceId || renewalProbeBusy) return;
    setRenewalProbeBusy(true);
    setRenewalProbeError(null);
    setRenewalProbeResult(null);
    try {
      const result: any = await api.probeDirectorWorkloadSessionRenewal();
      const data = result?.data ?? result;
      if (data?.workspace_id !== workspaceId) {
        throw new Error('The probe response did not confirm the active workspace scope.');
      }
      if (data?.dispatch_triggered !== false || data?.authority_added !== false) {
        throw new Error('The probe response did not confirm the no-dispatch and no-authority-change safeguards.');
      }
      const safeFields = [
        'status', 'attempted', 'succeeded', 'reason', 'workspace_id', 'agent_id',
        'environment', 'old_expires_at', 'new_expires_at', 'old_expiry',
        'new_expiry', 'session_fingerprint', 'reused', 'audit_event',
        'audit_confirmed', 'audit_basis', 'duration_ms',
        'dispatch_triggered', 'authority_added',
      ];
      const safeResult: Record<string, unknown> = {};
      for (const field of safeFields) {
        const value = data?.[field];
        if (['string', 'number', 'boolean'].includes(typeof value)) safeResult[field] = value;
      }
      setRenewalProbeResult(safeResult);
    } catch (err) {
      setRenewalProbeError(err instanceof Error ? err.message : 'Director session renewal probe failed.');
    } finally {
      setRenewalProbeBusy(false);
    }
  };

  const enrollDirectorWorkloadKey = async () => {
    if (!canRegisterEngineeringIdentity || !workspaceId || keyEnrollment || keyReason.trim().length < 8) return;
    setKeyEnrollment(true);
    setKeyError(null);
    setKeyMessage(null);
    try {
      const expectedAgentId = await deriveDirectorAgentId(workspaceId);
      const result: any = await api.enrollDirectorRuntimeWorkloadKey({
        reason: keyReason.trim(),
      });
      const data = result?.data ?? result;
      if (
        data?.status !== 'active'
        || data?.workspace_id !== workspaceId
        || data?.agent_id !== expectedAgentId
        || typeof data?.key_thumbprint !== 'string'
        || !data.key_thumbprint
        || typeof data?.session_id !== 'string'
        || !data.session_id
        || data?.runtime_key_custody !== 'backend_secret'
        || data?.dpop_possession_verified !== true
        || data?.vault_signer_verified !== true
        || data?.token_discarded !== true
        || data?.execution_authority !== false
        || data?.publishing_authority !== false
        || !Array.isArray(data?.granted_scopes)
        || !['director:read', 'director:dispatch'].every((scope) => data.granted_scopes.includes(scope))
        || data.granted_scopes.some((scope: string) => !['director:read', 'director:dispatch', 'director:swarm'].includes(scope))
      ) {
        throw new Error('The backend did not confirm runtime-held key custody, exact workspace binding, DPoP proof, Vault signer verification and least-privilege scopes.');
      }
      setKeyMessage(
        `Runtime-held Director key verified. Key thumbprint: ${data.key_thumbprint}. DPoP possession and Vault signer checks passed. Granted scopes: ${data.granted_scopes.join(', ')}. The private key and access token remained inside KDO; execution and publishing authority were not added.`,
      );
    } catch (err) {
      const status = (err as any)?.status;
      const detail = err instanceof Error ? err.message : 'Director runtime key enrollment or verification failed.';
      setKeyError(status === 409
        ? 'The runtime key conflicts with an existing registry binding. No existing key was revoked or replaced; inspect the Director key registry.'
        : detail);
    } finally {
      setKeyEnrollment(false);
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
        <label htmlFor="auto-admit-scheduled-content" className="flex cursor-pointer items-start gap-3">
          <input id="auto-admit-scheduled-content" type="checkbox" checked={policy.enabled && policy.auto_admit_actions.includes('scheduled_content_research')} onChange={(event) => setAutoAdmission(event.target.checked)} disabled={!canEdit} className="mt-0.5 h-4 w-4 accent-cyan-400"/>
          <span><span className="block text-xs font-semibold text-slate-100">Automatically admit scheduled brand-content missions</span><span className="mt-1 block text-[10px] leading-relaxed text-slate-400">Only the scheduled brand-content mission type. Topics and source material come from the workspace-scoped KDO Knowledge Base; no internet research is used. Publishing and other external actions are not auto-admitted.</span></span>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-black/15 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-100/80">Allowed specialist capabilities</div>
          <p className="mt-1 text-[9px] text-slate-500">Exact engine/capability pairs; no wildcard grants.</p>
          <div className="mt-3 space-y-3">
            {SPECIALISTS.map((item) => {
              const key = item.engine_id + ':' + item.capability;
              return <label key={key} htmlFor={`specialist-${key}`} className="flex cursor-pointer items-start gap-2">
                <input id={`specialist-${key}`} type="checkbox" checked={allowed.has(key)} onChange={(event) => toggleSpecialist(item, event.target.checked)} disabled={!canEdit} className="mt-0.5 h-4 w-4 accent-cyan-400"/>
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
          <div><div className="text-[10px] text-slate-300">Scheduled brand-content admission</div><div className="mt-1 rounded-lg border border-white/5 bg-slate-950 px-3 py-2 text-[10px] text-emerald-200">{policy.enabled && policy.auto_admit_actions.includes('scheduled_content_research') ? 'No additional admission approval · policy-limited' : 'Single approval required'}</div></div>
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

    <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-500/[.025] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">Director session health</div>
          <div className="mt-1 text-xs font-semibold text-slate-100">Run a safe session-renewal probe</div>
          <p className="mt-1 max-w-3xl text-[10px] leading-relaxed text-slate-400">Uses the authenticated operator session to invoke the backend's signed Director renewal check. If renewal is due, it performs one renewal attempt. It does not admit missions, start the scheduler, dispatch workers, trigger the Swarm or add authority.</p>
        </div>
        <span className="rounded-full border border-emerald-400/20 px-2 py-1 text-[9px] text-emerald-200">NO MISSION DISPATCH</span>
      </div>
      {renewalProbeError && <div role="alert" className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[10px] text-rose-200">{renewalProbeError}</div>}
      {renewalProbeResult && <div role="status" className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-emerald-100">
          <CheckCircle2 className="h-3.5 w-3.5"/>
          Director probe completed · {String(renewalProbeResult.status ?? 'result received')}
        </div>
        <dl className="mt-2 grid grid-cols-1 gap-2 text-[9px] sm:grid-cols-2">
          {([
            ['Renewal attempted', renewalProbeResult.attempted],
            ['Renewal succeeded', renewalProbeResult.succeeded],
            ['Previous expiry', renewalProbeResult.old_expires_at ?? renewalProbeResult.old_expiry],
            ['New expiry', renewalProbeResult.new_expires_at ?? renewalProbeResult.new_expiry],
            ['Audit confirmed', renewalProbeResult.audit_confirmed],
            ['Audit event', renewalProbeResult.audit_event],
            ['Session fingerprint', renewalProbeResult.session_fingerprint],
            ['Duration (ms)', renewalProbeResult.duration_ms],
          ] as Array<[string, unknown]>).filter(([, value]) => value !== undefined && value !== null).map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-slate-500">{label}</dt><dd className="mt-0.5 break-words font-mono text-slate-200">{String(value)}</dd></div>)}
        </dl>
        <div className="mt-2 text-[9px] text-emerald-100/80">Dispatch triggered: false · Authority added: false</div>
        {typeof renewalProbeResult.reason === 'string' && <p className="mt-1 text-[9px] leading-relaxed text-slate-400">{renewalProbeResult.reason}</p>}
      </div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[9px] text-slate-500">Workspace · {workspaceId || 'Not selected'} · signed backend renewal path</span>
        <button type="button" onClick={() => void runDirectorSessionRenewalProbe()} disabled={!canEdit || !workspaceId || renewalProbeBusy} className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-300/25 bg-emerald-400/10 px-4 py-2 text-[10px] font-semibold text-emerald-100 hover:bg-emerald-400/15 disabled:cursor-not-allowed disabled:opacity-40">{renewalProbeBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <RefreshCw className="h-3.5 w-3.5"/>}{renewalProbeBusy ? 'Checking Director session…' : 'Run renewal probe'}</button>
      </div>
      {!canEdit && <div className="mt-2 text-[9px] text-amber-200">A verified workspace owner/admin session is required. The backend revalidates the signed human identity.</div>}
    </div>

    <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-500/[.025] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/80">Engineering Worker identity</div>
          <div className="mt-1 text-xs font-semibold text-slate-100">Register the dedicated worker as a proposed identity</div>
          <p className="mt-1 max-w-3xl text-[10px] leading-relaxed text-slate-400">Creates a workspace-bound Agent Registry identity in PROPOSED status for <code>kdo-engineering-worker-primary-01</code>. This action creates no capability grants, workload keys or sessions. It does not enable the worker or authorize Daytona execution, publishing or Director actions.</p>
        </div>
        <span className="rounded-full border border-amber-400/20 px-2 py-1 text-[9px] text-amber-200">PROPOSED · NO AUTHORITY</span>
      </div>
      <label className="mt-3 block text-[10px] text-slate-300">Identity registration audit reason
        <input value={engineeringIdentityReason} onChange={(event) => setEngineeringIdentityReason(event.target.value)} minLength={8} maxLength={500} disabled={!canRegisterEngineeringIdentity || engineeringIdentityProvisioning} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-amber-400/40 disabled:opacity-50"/>
      </label>
      {engineeringIdentityError && <div role="alert" className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[10px] text-rose-200">{engineeringIdentityError}</div>}
      {engineeringIdentityMessage && <div role="status" className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[10px] leading-relaxed text-emerald-100">{engineeringIdentityMessage}</div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[9px] text-slate-500">Workspace scope · {workspaceId || 'Not selected'} · worker process remains disabled</span>
        <button type="button" onClick={() => void provisionEngineeringWorkerIdentity()} disabled={!canRegisterEngineeringIdentity || !workspaceId || engineeringIdentityProvisioning || engineeringIdentityReason.trim().length < 8} className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300/25 bg-amber-400/10 px-4 py-2 text-[10px] font-semibold text-amber-100 hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-40">{engineeringIdentityProvisioning ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <ShieldCheck className="h-3.5 w-3.5"/>}{engineeringIdentityProvisioning ? 'Registering proposed identity…' : 'Register Engineering Worker identity'}</button>
      </div>
      {!canRegisterEngineeringIdentity && <div className="mt-2 text-[9px] text-amber-200">A verified workspace owner/admin session is required. The backend revalidates the signed human identity.</div>}
    </div>

    <div className="mt-4 rounded-xl border border-orange-400/20 bg-orange-500/[.025] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-orange-200/80">Engineering Worker workload authorization</div>
          <div className="mt-1 text-xs font-semibold text-slate-100">Activate the proposed identity with one build-only grant</div>
          <p className="mt-1 max-w-3xl text-[10px] leading-relaxed text-slate-400">This is a separate owner/admin action. It atomically activates the proposed Agent Registry identity, grants only <code>engineering:execute_build</code>, and enrolls the worker's public Ed25519 key plus an 8-hour session. It does not impersonate a human or grant publishing, Director, deployment or general API authority.</p>
        </div>
        <span className="rounded-full border border-orange-400/20 px-2 py-1 text-[9px] text-orange-200">EXPLICIT AUTHORIZATION</span>
      </div>
      <label className="mt-3 block text-[10px] text-slate-300">Worker public Ed25519 JWK
        <textarea value={engineeringPublicJwk} onChange={(event) => setEngineeringPublicJwk(event.target.value)} rows={3} spellCheck={false} disabled={!canRegisterEngineeringIdentity || engineeringActivationBusy} placeholder='{"kty":"OKP","crv":"Ed25519","x":"..."}' className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 font-mono text-[10px] text-white outline-none focus:border-orange-400/40 disabled:opacity-50"/>
      </label>
      <p className="mt-1 text-[9px] leading-relaxed text-amber-100">Paste only the public JWK derived from the private key held as a secret by the dedicated worker service. Never paste the private key or a Render secret here. The backend stores only the public key.</p>
      <label className="mt-3 block text-[10px] text-slate-300">Activation audit reason
        <input value={engineeringActivationReason} onChange={(event) => setEngineeringActivationReason(event.target.value)} minLength={8} maxLength={500} disabled={!canRegisterEngineeringIdentity || engineeringActivationBusy} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-orange-400/40 disabled:opacity-50"/>
      </label>
      {engineeringActivationError && <div role="alert" className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[10px] text-rose-200">{engineeringActivationError}</div>}
      {engineeringActivationMessage && <div role="status" className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[10px] leading-relaxed text-emerald-100">{engineeringActivationMessage}</div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[9px] text-slate-500">Workspace · {workspaceId || 'Not selected'} · scope · engineering:execute_build only</span>
        <button type="button" onClick={() => void activateEngineeringWorkerIdentity()} disabled={!canRegisterEngineeringIdentity || !workspaceId || engineeringActivationBusy || engineeringPublicJwk.trim().length < 10 || engineeringActivationReason.trim().length < 8} className="inline-flex items-center justify-center gap-2 rounded-lg border border-orange-300/25 bg-orange-400/10 px-4 py-2 text-[10px] font-semibold text-orange-100 hover:bg-orange-400/15 disabled:cursor-not-allowed disabled:opacity-40">{engineeringActivationBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <ShieldCheck className="h-3.5 w-3.5"/>}{engineeringActivationBusy ? 'Activating identity…' : 'Activate build-only identity'}</button>
      </div>
      {!canRegisterEngineeringIdentity && <div className="mt-2 text-[9px] text-amber-200">A verified workspace owner/admin session is required.</div>}
    </div>

    <div className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-500/[.025] p-3">
      <div className="mt-4 rounded-xl border border-violet-400/20 bg-violet-500/[.025] p-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-100/80">Director Swarm authority</div>
      <div className="mt-1 text-xs font-semibold text-slate-100">Upgrade the existing Director identity for bounded Swarm coordination</div>
      <p className="mt-1 text-[10px] leading-relaxed text-slate-400">Owner/admin-only and audit-recorded. Adds only <code>director:swarm</code> to the existing Director identity, limited by backend route policy to Swarm assessment and worker-wave orchestration. It does not create or replace a key/session, enable publishing, or grant unrestricted execution.</p>
      <label className="mt-3 block text-[10px] text-slate-300">Swarm authority audit reason
        <input value={swarmAuthorityReason} onChange={(event) => setSwarmAuthorityReason(event.target.value)} minLength={8} maxLength={500} disabled={!canRegisterEngineeringIdentity || swarmAuthorityBusy} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-violet-400/40 disabled:opacity-50"/>
      </label>
      {swarmAuthorityError && <div role="alert" className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[10px] text-rose-200">{swarmAuthorityError}</div>}
      {swarmAuthorityMessage && <div role="status" className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[10px] leading-relaxed text-emerald-100">{swarmAuthorityMessage}</div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[9px] text-slate-500">Existing Director identity · exact additional scope · no key/session replacement</span>
        <button type="button" onClick={() => void grantDirectorSwarmAuthority()} disabled={!canRegisterEngineeringIdentity || !workspaceId || swarmAuthorityBusy || swarmAuthorityReason.trim().length < 8} className="inline-flex items-center justify-center gap-2 rounded-lg border border-violet-300/25 bg-violet-400/10 px-4 py-2 text-[10px] font-semibold text-violet-100 hover:bg-violet-400/15 disabled:cursor-not-allowed disabled:opacity-40">{swarmAuthorityBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <ShieldCheck className="h-3.5 w-3.5"/>}{swarmAuthorityBusy ? 'Granting audited scope…' : 'Grant bounded Swarm authority'}</button>
      </div>
      {!canRegisterEngineeringIdentity && <div className="mt-2 text-[9px] text-amber-200">A verified workspace owner/admin session is required.</div>}
    </div>

    <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-100/80">Director runtime key · Vault signer verification</div>
      <div className="mt-1 text-xs font-semibold text-slate-100">Enroll and verify the KDO runtime-held Ed25519 key</div>
      <p className="mt-1 text-[10px] leading-relaxed text-slate-400">KDO derives the public JWK from the Ed25519 private key held only in the backend service secret, enrols it against the existing workspace Director identity, then signs a one-time DPoP proof inside the backend. It issues and verifies a short-lived token using the Vault-backed signer, discards the token, and returns only verification evidence. No private key or access token is sent to this browser.</p>
      <div className="mt-2 rounded-lg border border-amber-400/15 bg-amber-400/[.035] p-2 text-[9px] leading-relaxed text-amber-100">The private key must remain a valid 32-byte Ed25519 seed encoded as unpadded base64url in the KDO backend secret KDO_DIRECTOR_AGENT_PROOF_KEY_B64. Never paste it into this panel, browser storage or chat. This operation does not revoke or replace any existing browser-held key.</div>
      <label className="mt-3 block text-[10px] text-slate-300">Runtime key enrollment audit reason
        <input value={keyReason} onChange={(event) => setKeyReason(event.target.value)} minLength={8} maxLength={500} disabled={!canRegisterEngineeringIdentity || keyEnrollment} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400/40 disabled:opacity-50"/>
      </label>
      {keyError && <div role="alert" className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[10px] leading-relaxed text-rose-200">{keyError}</div>}
      {keyMessage && <div role="status" className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[10px] leading-relaxed text-emerald-100">{keyMessage}</div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[9px] text-slate-500">Backend-held private key · workspace-bound · no publishing or execution authority</span>
        <button type="button" onClick={() => void enrollDirectorWorkloadKey()} disabled={!canRegisterEngineeringIdentity || !workspaceId || keyEnrollment || keyReason.trim().length < 8} className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-400/10 px-4 py-2 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-40">{keyEnrollment ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <ShieldCheck className="h-3.5 w-3.5"/>}{keyEnrollment ? 'Enrolling and verifying…' : 'Enroll runtime key & verify signer'}</button>
      </div>
      {!canRegisterEngineeringIdentity && <div className="mt-2 text-[9px] text-amber-200">A verified workspace owner/admin session is required.</div>}
    </div>

    <div className="mt-4 rounded-xl border border-sky-400/20 bg-sky-500/[.025] p-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-100/80">Director native-verification authority</div>
      <div className="mt-1 text-xs font-semibold text-slate-100">Grant the Director its narrow verifier request/read scopes</div>
      <p className="mt-1 text-[10px] leading-relaxed text-slate-400">Owner/admin-only and audit-recorded. Adds exactly <code>verification:request</code> and <code>verification:read</code> to the existing workspace Director identity. This lets Director request and retrieve independent verifier evidence; it does not approve tasks, dispatch workers, grant execution or permit publishing.</p>
      <label className="mt-3 block text-[10px] text-slate-300">Verification authority audit reason
        <input value={verificationAuthorityReason} onChange={(event) => setVerificationAuthorityReason(event.target.value)} minLength={8} maxLength={500} disabled={!canRegisterEngineeringIdentity || verificationAuthorityBusy} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-sky-400/40 disabled:opacity-50"/>
      </label>
      {verificationAuthorityError && <div role="alert" className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[10px] text-rose-200">{verificationAuthorityError}</div>}
      {verificationAuthorityMessage && <div role="status" className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[10px] leading-relaxed text-emerald-100">{verificationAuthorityMessage}</div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[9px] text-slate-500">Existing Director identity · two verification scopes only · no key/session replacement</span>
        <button type="button" onClick={() => void grantDirectorVerificationAuthority()} disabled={!canRegisterEngineeringIdentity || !workspaceId || verificationAuthorityBusy || verificationAuthorityReason.trim().length < 8} className="inline-flex items-center justify-center gap-2 rounded-lg border border-sky-300/25 bg-sky-400/10 px-4 py-2 text-[10px] font-semibold text-sky-100 hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-40">{verificationAuthorityBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <ShieldCheck className="h-3.5 w-3.5"/>}{verificationAuthorityBusy ? 'Granting audited scopes…' : 'Grant Director Verification Authority'}</button>
      </div>
      {!canRegisterEngineeringIdentity && <div className="mt-2 text-[9px] text-amber-200">A verified workspace owner/admin session is required.</div>}
    </div>

    <DirectorPublishHandoffPanel />
  </section>;
}
