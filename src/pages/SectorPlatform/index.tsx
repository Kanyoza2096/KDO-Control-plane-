import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Boxes, CheckCircle2, CircleOff, GitBranch, HeartPulse, RefreshCw, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { ResourceShell, type ResourceHealth, type ResourceCertification } from '../../components/control-plane/ResourceShell';
import { ResourceSection } from '../../components/control-plane/ResourceSection';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { api } from '../../lib/apiClient';
import { asList } from '../../components/ui/AwaitingTelemetry';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';

type Tab = 'overview' | 'sectors' | 'actions' | 'providers' | 'health' | 'evidence' | 'certification';

function stateOf(payload: any): ResourceHealth {
  const s = String(payload?.state ?? payload?.health?.state ?? payload?.status ?? '').toLowerCase();
  if (['healthy', 'ok', 'ready'].includes(s)) return 'healthy';
  if (['degraded', 'warning'].includes(s)) return 'degraded';
  if (['blocked', 'security_hold', 'quarantined'].includes(s)) return 'blocked';
  if (s === 'stale') return 'stale';
  return 'unknown';
}

export function SectorPlatformPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const [tab, setTab] = useState<Tab>('overview');
  const [capabilities, setCapabilities] = useState<any[]>([]);
  // Packs come from the same sector-pack portfolio response as capabilities.
  // They were previously discarded and the UI hardcoded "NOT EXPOSED".
  const [packs, setPacks] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [observedAt, setObservedAt] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [sourceAvailability, setSourceAvailability] = useState({ capabilities: false, packs: false, providers: false, health: false });
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [lastCompleteRead, setLastCompleteRead] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setLoading(false);
      setLoadErrors(['workspace context']);
      return;
    }

    setLoading(true);
    const [capabilityResult, providerResult, healthResult] = await Promise.allSettled([
      api.getCapabilities(),
      api.getProviderCatalog(),
      api.getDeepHealth(),
    ]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const errors: string[] = [];
    const valid = (value: any): value is Record<string, any> => Boolean(value && typeof value === 'object' && value.ok !== false && typeof value.error !== 'string');
    const capabilityPayload = capabilityResult.status === 'fulfilled' ? capabilityResult.value : null;
    if (capabilityResult.status === 'fulfilled' && valid(capabilityPayload)) {
      if (Array.isArray(capabilityPayload.capabilities) || Array.isArray((capabilityPayload as any).items) || Array.isArray((capabilityPayload as any).data)) {
        setCapabilities(asList(capabilityPayload, ['capabilities', 'items', 'data']));
        setSourceAvailability((previous) => ({ ...previous, capabilities: true }));
      } else errors.push('capability registry');
      if (Array.isArray(capabilityPayload.packs)) { setPacks(capabilityPayload.packs); setSourceAvailability((previous) => ({ ...previous, packs: true })); }
      else errors.push('sector pack catalog');
    } else {
      errors.push('capability registry');
      errors.push('sector pack catalog');
    }

    const providerPayload = providerResult.status === 'fulfilled' ? providerResult.value : null;
    if (providerResult.status === 'fulfilled' && valid(providerPayload)
      && (Array.isArray(providerPayload) || Array.isArray(providerPayload.providers) || Array.isArray((providerPayload as any).items) || Array.isArray((providerPayload as any).data))) {
      setProviders(asList(providerPayload, ['providers', 'items', 'data']));
      setSourceAvailability((previous) => ({ ...previous, providers: true }));
    } else errors.push('provider catalog');

    const healthPayload = healthResult.status === 'fulfilled' ? healthResult.value : null;
    if (healthResult.status === 'fulfilled' && valid(healthPayload)) { setHealth(healthPayload); setSourceAvailability((previous) => ({ ...previous, health: true })); }
    else errors.push('deep health');

    const observed = [capabilityPayload, providerPayload, healthPayload]
      .filter((value) => valid(value))
      .map((value: any) => value.observedAt ?? value.observed_at ?? value.timestamp)
      .find((value) => typeof value === 'string');
    const readAt = new Date().toISOString();
    setLoadErrors(errors);
    if (errors.length === 0) {
      setLastCompleteRead(readAt);
      setLastPartialRead(undefined);
      setObservedAt(typeof observed === 'string' ? observed : readAt);
    } else {
      setLastPartialRead(readAt);
      if (typeof observed === 'string') setObservedAt(observed);
    }
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    setCapabilities([]);
    setPacks([]);
    setProviders([]);
    setHealth(null);
    setSourceAvailability({ capabilities: false, packs: false, providers: false, health: false });
    setObservedAt(undefined);
    setLoadErrors([]);
    setLastCompleteRead(undefined);
    setLastPartialRead(undefined);
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const resourceHealth = stateOf(health);

  const explicitCertification = [
    health?.certification,
    health?.certificationState,
    health?.lifecycle,
    health?.status,
    ...capabilities.map((c) => c?.certification ?? c?.certificationState ?? c?.lifecycle ?? c?.status),
  ]
    .map((v) => String(v ?? '').toLowerCase())
    .find((v) => ['active', 'certified', 'bound', 'not_bound', 'certification_pending'].includes(v));

  const certification: ResourceCertification =
    explicitCertification === 'active' || explicitCertification === 'certified'
      ? 'certified'
      : explicitCertification === 'bound'
        ? 'bound'
        : 'unknown';

  const activeProviders = providers.filter(
    (p) => String(p?.status ?? p?.state ?? '').toLowerCase() === 'active'
  ).length;

  const certifiedCapabilities = capabilities.filter(
    (c) => /certif/i.test(String(c?.status ?? c?.lifecycle ?? ''))
  ).length;

  return (
    <PageContainer>
      <ResourceShell
        resource={{
          contractStatus: 'backend-bound',
          kind: 'Sector Platform',
          id: 'sector-platform',
          name: 'Sector Platform',
          description: 'Sector packs, domain capabilities, actions, providers, policies, health, evidence, and certification.',
          health: resourceHealth,
          certification,
          observedAt,
        }}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'sectors', label: 'Sectors', count: packs.length || undefined },
          { id: 'actions', label: 'Actions', count: capabilities.length || undefined },
          { id: 'providers', label: 'Providers', count: providers.length || undefined },
          { id: 'health', label: 'Health' },
          { id: 'evidence', label: 'Evidence' },
          { id: 'certification', label: 'Certification' },
        ]}
        activeTab={tab}
        onTabChange={(v) => setTab(v as Tab)}
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void load()}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      >
        {loadErrors.length > 0 && <div role="status" className="mb-4 rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">Partial refresh. Unavailable evidence: {loadErrors.join(', ')}. Previously observed workspace records are retained and may be stale.{lastCompleteRead && <span className="block mt-1 text-[10px] text-amber-200/70">Last complete read: {new Date(lastCompleteRead).toLocaleString()}</span>}</div>}
        {tab === 'overview' && (
          <div className="space-y-4">
            <BentoGrid className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 md:auto-rows-[130px]" aria-label="Sector platform overview">
              <BentoItem span="stat"><Metric icon={<Boxes />} label="SECTOR PACKS" value={sourceAvailability.packs ? packs.length : 'UNKNOWN'} /></BentoItem>
              <BentoItem span="stat"><Metric icon={<GitBranch />} label="CAPABILITIES" value={sourceAvailability.capabilities ? capabilities.length : 'UNKNOWN'} /></BentoItem>
              <BentoItem span="stat"><Metric icon={<Boxes />} label="PROVIDERS" value={sourceAvailability.providers ? providers.length : 'UNKNOWN'} /></BentoItem>
              <BentoItem span="stat"><Metric icon={<CheckCircle2 />} label="ACTIVE PROVIDERS" value={sourceAvailability.providers ? activeProviders : 'UNKNOWN'} /></BentoItem>
              <BentoItem span="stat"><Metric icon={<ShieldCheck />} label="CERTIFIED CAPABILITIES" value={sourceAvailability.capabilities ? certifiedCapabilities : 'UNKNOWN'} /></BentoItem>
            </BentoGrid>

            <ResourceSection title="Sector architecture" description="A sector is a platform resource. It does not own execution authority.">
              <Card variant="glass" className="p-4 font-mono text-xs leading-7 text-slate-300">
                Sector Pack → Capabilities → Actions → Policy → Provider Binding → ActionIntent → Action Kernel → Receipt → Verification → Reconciliation
              </Card>
            </ResourceSection>

            <ResourceSection title="Truth boundary" description="The Command Center only presents sector state when authoritative sources expose it.">
              <div className="grid gap-3 sm:grid-cols-3">
                <State label="Sector catalog" value={sourceAvailability.packs ? 'OBSERVED' : 'UNKNOWN'} />
                <State label="Capability source" value={sourceAvailability.capabilities ? 'OBSERVED' : 'UNKNOWN'} />
                <State label="Provider source" value={sourceAvailability.providers ? 'OBSERVED' : 'UNKNOWN'} />
              </div>
            </ResourceSection>
          </div>
        )}

        {tab === 'sectors' && (
          <ResourceSection title="Sector packs" description="Sector registration and configuration must come from an authoritative backend source.">
            {packs.length ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {packs.map((pack: any) => (
                  <Card key={String(pack?.pack_id ?? pack?.display_name)} variant="glass" className="p-4">
                    <div className="text-[10px] font-mono uppercase tracking-[.18em] text-slate-500">
                      {String(pack?.pack_id ?? 'unknown')}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-100">
                      {String(pack?.display_name ?? pack?.pack_id ?? 'Unknown pack')}
                    </div>
                    <div className="mt-3 text-[11px] text-slate-500">
                      {Array.isArray(pack?.capabilities)
                        ? `${pack.capabilities.length} capabilities`
                        : 'No capabilities listed'}
                    </div>
                    {Array.isArray(pack?.external_actions) && pack.external_actions.length > 0 && (
                      <div className="mt-1 text-[11px] text-slate-500">
                        {pack.external_actions.length} external actions
                      </div>
                    )}
                    {pack?.authority?.execution_authority && (
                      <div className="mt-2 text-[10px] font-mono uppercase tracking-wider text-emerald-300/80">
                        {String(pack.authority.execution_authority)}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            ) : (
              <Empty icon={<CircleOff />} text="No authoritative sector-pack catalog is exposed to the Command Center yet." />
            )}
          </ResourceSection>
        )}

        {tab === 'actions' && (
          <ResourceSection title="Sector capabilities & actions" description="Existing capability records are shown as observed data; the UI does not invent sector actions or promote bindings.">
            <Rows data={capabilities} empty="No authoritative capability records exposed." />
          </ResourceSection>
        )}

        {tab === 'providers' && (
          <ResourceSection title="Sector provider bindings" description="Provider availability is evidence only. Binding, certification, and activation remain governed backend operations.">
            <Rows data={providers} empty="No authoritative provider catalog exposed." />
          </ResourceSection>
        )}

        {tab === 'health' && (
          <ResourceSection title="Sector health" description="Health follows authoritative operational evidence and never defaults to healthy when evidence is missing.">
            <div className="grid gap-3 sm:grid-cols-3">
              <State label="Platform health" value={resourceHealth.toUpperCase()} />
              <State label="Observed source" value={sourceAvailability.health ? 'BACKEND OBSERVED' : 'UNKNOWN'} />
              <State label="Last observation" value={observedAt ?? 'UNKNOWN'} />
            </div>
          </ResourceSection>
        )}

        {tab === 'evidence' && (
          <ResourceSection title="Sector evidence" description="Evidence must remain traceable to backend observations, provider receipts, verification, and reconciliation.">
            <Empty icon={<HeartPulse />} text="Sector-specific evidence is not exposed by the current Command Center contract." />
          </ResourceSection>
        )}

        {tab === 'certification' && (
          <ResourceSection title="Sector certification posture" description="Certification is an evidence-backed backend state, never a browser-side assertion.">
            <Card variant="glass" className="p-4">
              <Badge variant={certification === 'unknown' ? 'secondary' : 'success'}>
                {certification === 'unknown' ? 'UNKNOWN' : certification.toUpperCase()}
              </Badge>
              <p className="mt-3 text-sm leading-6 text-slate-400">
                A sector action may progress only through the canonical lifecycle: NOT_BOUND → BOUND → CERTIFIED → ACTIVE, with authoritative evidence for capability, provider semantics, receipt, verification, and reconciliation.
              </p>
            </Card>
          </ResourceSection>
        )}
      </ResourceShell>
    </PageContainer>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <Card variant="glass" className="p-3">
      <div className="flex items-center gap-2 text-[10px] font-mono tracking-wider text-slate-500">
        {icon}
        {label}
      </div>
      <div className="mt-2 text-lg font-semibold text-slate-100">{value}</div>
    </Card>
  );
}

function State({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Card variant="glass" className="p-4">
      <div className="text-[10px] font-mono tracking-wider text-slate-500">{label}</div>
      <div className="mt-2 font-mono text-sm text-slate-200 break-words">{value}</div>
    </Card>
  );
}

function Empty({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.02] p-4 text-sm text-slate-500">
      {icon}
      <span>{text}</span>
    </div>
  );
}

function Rows({ data, empty }: { data: any[]; empty: string }) {
  if (!data.length) return <Empty icon={<CircleOff />} text={empty} />;
  return (
    <div className="space-y-2">
      {data.slice(0, 30).map((row, index) => (
        <div key={String(row?.id ?? index)} className="rounded-xl border border-white/8 bg-white/[.02] p-3">
          <div className="font-mono text-xs text-slate-300">
            {String(row?.name ?? row?.key ?? row?.id ?? `record-${index + 1}`)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {String(row?.status ?? row?.state ?? row?.lifecycle ?? 'observed')}
          </div>
        </div>
      ))}
    </div>
  );
}
