import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { KeyRound, Users, Building2, BriefcaseBusiness, RefreshCw, TriangleAlert, ShieldCheck, Clock3 } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { ResourceShell, type ResourceHealth, type ResourceCertification } from '../../components/control-plane/ResourceShell';
import { ResourceSection } from '../../components/control-plane/ResourceSection';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { asList } from '../../components/ui/AwaitingTelemetry';

type Tab = 'overview' | 'identity' | 'authorization' | 'isolation' | 'privileged' | 'evidence' | 'certification';
type Availability = { workspaces: boolean; tenants: boolean; users: boolean; keys: boolean; alerts: boolean };
const EMPTY_AVAILABILITY: Availability = { workspaces: false, tenants: false, users: false, keys: false, alerts: false };
const list = (data: any, keys: string[]) => asList(data, keys);
const hasList = (data: any, keys: string[]) => Array.isArray(data) || keys.some((key) => Array.isArray(data?.[key]));
const failed = (value: any) => !value || typeof value !== 'object' || value.ok === false || typeof value.error === 'string';
const objectPayload = (value: any) => !failed(value) && !Array.isArray(value) && typeof value === 'object';

function healthOf(payload: any): ResourceHealth {
  const state = String(payload?.security?.state ?? payload?.iam?.state ?? payload?.state ?? '').toLowerCase();
  if (['healthy', 'ok', 'ready'].includes(state)) return 'healthy';
  if (['degraded', 'warning'].includes(state)) return 'degraded';
  if (['blocked', 'security_hold', 'quarantined'].includes(state)) return 'blocked';
  return 'unknown';
}

export function SecurityGovernancePage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const [tab, setTab] = useState<Tab>('overview');
  const [deep, setDeep] = useState<any>(null);
  const [gov, setGov] = useState<any>(null);
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [keys, setKeys] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [availability, setAvailability] = useState<Availability>(EMPTY_AVAILABILITY);
  const [observedAt, setObservedAt] = useState<string>();
  const [lastSuccessfulAt, setLastSuccessfulAt] = useState<string>();
  const [lastPartialAt, setLastPartialAt] = useState<string>();
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setLoading(false);
      setLoadErrors(['workspace context']);
      return;
    }

    setLoading(true);
    const results = await Promise.allSettled([
      api.getDeepHealth(),
      api.getGovernanceOperationsSources(),
      api.getWorkspaces(),
      api.getTenants(),
      api.getUsers(),
      api.getKeys(),
      api.getAlerts(),
    ]);

    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const errors: string[] = [];
    const [deepResult, govResult, workspaceResult, tenantResult, userResult, keyResult, alertResult] = results;
    if (deepResult.status === 'fulfilled' && objectPayload(deepResult.value)) setDeep(deepResult.value);
    else errors.push('deep health');

    if (govResult.status === 'fulfilled' && objectPayload(govResult.value)) setGov(govResult.value);
    else errors.push('governance read model');

    const collections: Array<{ result: typeof workspaceResult; keys: string[]; label: string; stateKey: keyof Availability; setter: (rows: any[]) => void }> = [
      { result: workspaceResult, keys: ['workspaces', 'items', 'data'], label: 'workspaces', stateKey: 'workspaces', setter: setWorkspaces },
      { result: tenantResult, keys: ['tenants', 'items', 'data'], label: 'tenants', stateKey: 'tenants', setter: setTenants },
      { result: userResult, keys: ['users', 'items', 'data'], label: 'users', stateKey: 'users', setter: setUsers },
      { result: keyResult, keys: ['keys', 'items', 'data', 'api_keys'], label: 'credentials', stateKey: 'keys', setter: setKeys },
      { result: alertResult, keys: ['alerts', 'items', 'data', 'events'], label: 'security signals', stateKey: 'alerts', setter: setAlerts },
    ];

    for (const collection of collections) {
      const value = collection.result.status === 'fulfilled' ? collection.result.value : null;
      if (collection.result.status === 'fulfilled' && !failed(value) && hasList(value, collection.keys)) {
        collection.setter(list(value, collection.keys));
        setAvailability((previous) => ({ ...previous, [collection.stateKey]: true }));
      } else {
        errors.push(collection.label);
      }
    }

    const sources = [
      deepResult.status === 'fulfilled' && objectPayload(deepResult.value) ? deepResult.value : null,
      govResult.status === 'fulfilled' && objectPayload(govResult.value) ? govResult.value : null,
    ].filter(Boolean);
    const sourceTime = sources
      .map((value: any) => value?.observedAt ?? value?.observed_at ?? value?.timestamp)
      .find((value: any) => typeof value === 'string');
    if (typeof sourceTime === 'string') setObservedAt(sourceTime);

    const readAt = new Date().toISOString();
    setLoadErrors(errors);
    if (errors.length === 0) setLastSuccessfulAt(readAt);
    else setLastPartialAt(readAt);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    setDeep(null);
    setGov(null);
    setWorkspaces([]);
    setTenants([]);
    setUsers([]);
    setKeys([]);
    setAlerts([]);
    setAvailability(EMPTY_AVAILABILITY);
    setObservedAt(undefined);
    setLastSuccessfulAt(undefined);
    setLastPartialAt(undefined);
    setLoadErrors([]);
    setLoading(true);
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const health = healthOf(deep);
  const explicitCertification = gov?.certificationStatus ?? gov?.certification_status ?? gov?.securityCertification ?? gov?.security_certification;
  const cert: ResourceCertification = String(explicitCertification ?? '').toLowerCase() === 'certified' ? 'certified' : 'unknown';
  const governanceData = gov?.readModel?.sections?.governance?.data ?? gov?.readModel?.sources?.governance ?? gov?.governance ?? {};
  const risksObserved = Array.isArray(governanceData?.risks) || Array.isArray(governanceData?.risk_register);
  const decisionsObserved = Array.isArray(governanceData?.decisions) || Array.isArray(gov?.council?.decisions);
  const risks = useMemo(() => list(governanceData, ['risks', 'risk_register']).length, [governanceData]);
  const decisions = useMemo(() => list(governanceData, ['decisions']).length, [governanceData]);
  const securitySignalCount = alerts.filter((alert) => [
    alert?.type, alert?.category, alert?.source, alert?.message, alert?.name, alert?.status,
  ].filter(Boolean).join(' ').toLowerCase().match(/auth|privilege|security|access/)).length;
  const observedLabel = observedAt ? new Date(observedAt).toLocaleString() : lastSuccessfulAt ? new Date(lastSuccessfulAt).toLocaleString() : 'NOT CONFIRMED';

  return (
    <PageContainer>
      <ResourceShell
        resource={{
          contractStatus: 'backend-bound',
          kind: 'Security & Governance',
          id: 'security-governance',
          name: 'Security & Governance',
          description: 'Identity, authorization, tenant/workspace isolation, privileged access, security evidence, and governance posture.',
          health,
          certification: cert,
          observedAt: observedAt ?? lastSuccessfulAt,
        }}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'identity', label: 'Identity', count: users.length || undefined },
          { id: 'authorization', label: 'Authorization' },
          { id: 'isolation', label: 'Isolation', count: (tenants.length + workspaces.length) || undefined },
          { id: 'privileged', label: 'Privileged Access' },
          { id: 'evidence', label: 'Evidence', count: alerts.length || undefined },
          { id: 'certification', label: 'Certification' },
        ]}
        activeTab={tab}
        onTabChange={(value) => setTab(value as Tab)}
        actions={<Button size="sm" variant="secondary" icon={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => void load()} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</Button>}
      >
        {loadErrors.length > 0 && (
          <div role="status" className="mb-4 rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">
            Partial refresh. Unavailable sources: {loadErrors.join(', ')}. Previously observed records are retained for this workspace and may be stale.
            {lastSuccessfulAt && <span className="block mt-1 text-[10px] text-amber-200/70">Last complete read: {new Date(lastSuccessfulAt).toLocaleString()}</span>}
          </div>
        )}

        {tab === 'overview' && (
          <div className="space-y-4">
            <BentoGrid aria-label="Security governance overview">
              <BentoItem span="stat"><Metric icon={<Users />} label="IDENTITIES" value={availability.users ? users.length : 'UNKNOWN'} /></BentoItem>
              <BentoItem span="stat"><Metric icon={<BriefcaseBusiness />} label="WORKSPACES" value={availability.workspaces ? workspaces.length : 'UNKNOWN'} /></BentoItem>
              <BentoItem span="stat"><Metric icon={<Building2 />} label="TENANTS" value={availability.tenants ? tenants.length : 'UNKNOWN'} /></BentoItem>
              <BentoItem span="stat"><Metric icon={<KeyRound />} label="CREDENTIALS" value={availability.keys ? keys.length : 'UNKNOWN'} /></BentoItem>
              <BentoItem span="wide">
                <Card variant="glass" className="h-full p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-cyan-300" /><h2 className="text-sm font-semibold text-slate-100">Authority boundary</h2></div><Badge variant={gov ? 'success' : 'secondary'}>{gov ? 'SOURCE OBSERVED' : 'UNKNOWN'}</Badge></div>
                  <p className="mt-3 text-sm text-slate-300">Trusted Identity <span className="text-slate-600">→</span> Trusted Session <span className="text-slate-600">→</span> Role + Capabilities <span className="text-slate-600">→</span> Authorization <span className="text-slate-600">→</span> ALLOW / DENY <span className="text-slate-600">→</span> ActionIntent</p>
                  <p className="mt-2 text-[11px] text-slate-500">The browser observes and requests governed operations; it does not grant authority.</p>
                </Card>
              </BentoItem>
              <BentoItem span="wide">
                <Card variant="glass" className="h-full p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><TriangleAlert className="h-4 w-4 text-amber-300" /><h2 className="text-sm font-semibold text-slate-100">Governance evidence</h2></div><Badge variant={availability.alerts ? 'cyan' : 'secondary'}>{availability.alerts ? alerts.length + ' SIGNALS' : 'NOT EXPOSED'}</Badge></div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3"><State label="Risk records" value={risksObserved ? risks : 'NOT EXPOSED'} /><State label="Decision records" value={decisionsObserved ? decisions : 'NOT EXPOSED'} /><State label="Security signals" value={availability.alerts ? securitySignalCount : 'UNKNOWN'} /></div>
                </Card>
              </BentoItem>
            </BentoGrid>
            <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-500"><span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> Source observation: {observedLabel}</span>{lastPartialAt && <span>Latest partial poll: {new Date(lastPartialAt).toLocaleString()}</span>}<span>Workspace: {workspaceId || 'UNBOUND'}</span></div>
          </div>
        )}

        {tab === 'identity' && <ResourceSection title="Identity & sessions" description="Identity records remain backend-authoritative; the UI does not manufacture users, sessions, or roles."><Rows data={users} empty="No authoritative identity records exposed." /></ResourceSection>}
        {tab === 'authorization' && <ResourceSection title="Roles, capabilities & authorization" description="Requested permissions never become authority. Authorization evaluates trusted identity, session, role and capabilities."><div className="grid gap-3 sm:grid-cols-2"><State label="Authorization evidence" value={gov ? 'OBSERVED' : 'UNKNOWN'} /><State label="Policy decisions" value={decisionsObserved ? decisions : 'NOT EXPOSED'} /></div></ResourceSection>}
        {tab === 'isolation' && <div className="grid gap-4 lg:grid-cols-2"><ResourceSection title="Tenants" description="Tenant boundaries observed from the backend."><Rows data={tenants} empty="No authoritative tenant records exposed." /></ResourceSection><ResourceSection title="Workspaces" description="Workspace scope is required for consequential operations."><Rows data={workspaces} empty="No authoritative workspace records exposed." /></ResourceSection></div>}
        {tab === 'privileged' && <ResourceSection title="Privileged access" description="Privileged operations require backend authorization and durable evidence."><div className="grid gap-3 sm:grid-cols-2"><State label="Privileged alerts" value={availability.alerts ? securitySignalCount : 'NOT EXPOSED'} /><State label="Credential records" value={availability.keys ? keys.length : 'NOT EXPOSED'} /></div></ResourceSection>}
        {tab === 'evidence' && <ResourceSection title="Security evidence" description="Alerts and observations are evidence, not proof of certification by themselves."><Rows data={alerts} empty="No authoritative security evidence exposed." /></ResourceSection>}
        {tab === 'certification' && <ResourceSection title="Security certification posture" description="Certification is a backend evidence question. The UI never self-certifies the platform."><div className="rounded-xl border border-white/10 bg-white/[.02] p-4"><Badge variant={cert === 'certified' ? 'success' : 'secondary'}>{cert === 'certified' ? 'CERTIFIED BY BACKEND EVIDENCE' : gov ? 'EVIDENCE OBSERVED · CERTIFICATION NOT PROVEN' : 'UNKNOWN'}</Badge><p className="mt-3 text-sm text-slate-400">Final certification requires authoritative evidence for identity, tenant/workspace isolation, authorization, privileged access, auditability, and fail-closed behavior.</p></div></ResourceSection>}
      </ResourceShell>
    </PageContainer>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return <Card variant="glass" className="h-full p-4"><div className="flex items-center gap-2 text-[10px] font-mono tracking-wider text-slate-500">{icon}{label}</div><div className="mt-3 text-2xl font-semibold tabular-nums text-slate-100">{value}</div></Card>;
}

function State({ label, value }: { label: string; value: ReactNode }) {
  return <div className="rounded-xl border border-white/10 bg-white/[.02] p-3"><div className="text-[10px] font-mono tracking-wider text-slate-500">{label}</div><div className="mt-2 font-mono text-sm text-slate-200">{value}</div></div>;
}

function Rows({ data, empty }: { data: any[]; empty: string }) {
  if (!data.length) return <div className="rounded-xl border border-white/10 bg-white/[.02] p-4 text-sm text-slate-500">{empty}</div>;
  return <div className="grid gap-2 sm:grid-cols-2">{data.slice(0, 40).map((record, index) => <div key={String(record?.id ?? index)} className="rounded-xl border border-white/8 bg-white/[.02] p-3"><div className="font-mono text-xs text-slate-300">{String(record?.name ?? record?.title ?? record?.id ?? 'Unnamed record')}</div><div className="mt-1 text-xs text-slate-500">{String(record?.status ?? record?.state ?? 'observed')}</div></div>)}</div>;
}
