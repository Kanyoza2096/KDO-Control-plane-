import { useEffect, useState } from 'react';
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
  const [tab, setTab] = useState<Tab>('overview');
  const [capabilities, setCapabilities] = useState<any[]>([]);
  // Packs come from the same sector-pack portfolio response as capabilities.
  // They were previously discarded and the UI hardcoded "NOT EXPOSED".
  const [packs, setPacks] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [observedAt, setObservedAt] = useState<string>();
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [c, p, h] = await Promise.allSettled([
      api.getCapabilities(),
      api.getProviderCatalog(),
      api.getDeepHealth(),
    ]);

    // getCapabilities() returns { capabilities, packs, source }.
    // Extract both capabilities and packs from the same response.
    setCapabilities(
      c.status === 'fulfilled'
        ? asList(c.value, ['capabilities', 'items', 'data'])
        : []
    );
    setPacks(
      c.status === 'fulfilled'
        ? asList(c.value, ['packs'])
        : []
    );
    setProviders(
      p.status === 'fulfilled'
        ? asList(p.value, ['providers', 'items', 'data'])
        : []
    );
    setHealth(h.status === 'fulfilled' ? h.value : null);

    const hp = h.status === 'fulfilled' ? h.value : null;
    const healthRecord = hp && typeof hp === 'object' && !Array.isArray(hp) ? hp as Record<string, unknown> : null;
    const capabilityRecord = c.status === 'fulfilled' && c.value && typeof c.value === 'object' && !Array.isArray(c.value)
      ? c.value as Record<string, unknown> : null;
    const providerRecord = p.status === 'fulfilled' && p.value && typeof p.value === 'object' && !Array.isArray(p.value)
      ? p.value as Record<string, unknown> : null;
    const observed =
      healthRecord?.observedAt ?? healthRecord?.observed_at ?? healthRecord?.timestamp ??
      capabilityRecord?.observedAt ?? capabilityRecord?.observed_at ?? capabilityRecord?.timestamp ??
      providerRecord?.observedAt ?? providerRecord?.observed_at ?? providerRecord?.timestamp;
    setObservedAt(typeof observed === 'string' ? observed : undefined);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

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
        {tab === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <Metric icon={<Boxes />} label="SECTOR PACKS" value={packs.length ? packs.length : 'UNKNOWN'} />
              <Metric icon={<GitBranch />} label="CAPABILITIES" value={capabilities.length ? capabilities.length : 'UNKNOWN'} />
              <Metric icon={<Boxes />} label="PROVIDERS" value={providers.length ? providers.length : 'UNKNOWN'} />
              <Metric icon={<CheckCircle2 />} label="ACTIVE PROVIDERS" value={providers.length ? activeProviders : 'UNKNOWN'} />
              <Metric icon={<ShieldCheck />} label="CERTIFIED CAPABILITIES" value={capabilities.length ? certifiedCapabilities : 'UNKNOWN'} />
            </div>

            <ResourceSection title="Sector architecture" description="A sector is a platform resource. It does not own execution authority.">
              <Card variant="glass" className="p-4 font-mono text-xs leading-7 text-slate-300">
                Sector Pack → Capabilities → Actions → Policy → Provider Binding → ActionIntent → Action Kernel → Receipt → Verification → Reconciliation
              </Card>
            </ResourceSection>

            <ResourceSection title="Truth boundary" description="The Command Center only presents sector state when authoritative sources expose it.">
              <div className="grid gap-3 sm:grid-cols-3">
                <State label="Sector catalog" value={packs.length ? 'OBSERVED' : 'UNKNOWN'} />
                <State label="Capability source" value={capabilities.length ? 'OBSERVED' : 'UNKNOWN'} />
                <State label="Provider source" value={providers.length ? 'OBSERVED' : 'UNKNOWN'} />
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
              <State label="Observed source" value={health ? 'BACKEND OBSERVED' : 'UNKNOWN'} />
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
