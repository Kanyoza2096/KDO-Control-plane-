import { useMemo, useState } from 'react';
import '../../styles/elite-operations-workspaces.css';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { useStore } from '../../store/useStore';
import { Tag, Plus, X, RefreshCw, Globe2, Mic2, Building2 } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { ModuleTruthBar } from '../../components/system/ModuleTruthBar';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';

export function BrandsPage() {
  const { showToast, workspaceId } = useStore();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [voiceTone, setVoiceTone] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, isLoading, isError, refetch } = useBackendQuery(
    ['brands', 'live', workspaceId],
    () => api.getBrands(),
    { enabled: Boolean(workspaceId) },
  );

  const rawRows = asList(data, ['brands', 'items', 'data']);
  const rows = rawRows.filter((row: any) =>
    row && typeof row === 'object' &&
    [row.id, row.brand_id, row.name].some((value: any) =>
      value !== undefined && value !== null && String(value).trim() !== ''
    )
  );
  const unidentifiableBrandRows = rawRows.length - rows.length;
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? rows.filter((row: any) => JSON.stringify(row).toLowerCase().includes(query))
      : rows;
  }, [rows, search]);

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showToast('Brand name is required');
      return;
    }
    if (!workspaceId) {
      showToast('No workspace selected — cannot create brand');
      return;
    }

    setBusy(true);
    try {
      const result = await runGovernedCommand('brand.create', {
        workspace_id: workspaceId,
        name: trimmed,
        domain: domain.trim() || undefined,
        voice_tone: voiceTone.trim() || undefined,
      });
      if (!result.ok) throw new Error(result.message);

      // A command acknowledgement is not proof that the read model persisted the record.
      const refreshed = await refetch();
      const refreshedRows = asList(refreshed.data, ['brands', 'items', 'data']);
      const verified = refreshedRows.some((row: any) =>
        row && typeof row === 'object' &&
        String(row.name ?? row.label ?? '').trim().toLowerCase() === trimmed.toLowerCase()
      );

      setName('');
      setDomain('');
      setVoiceTone('');
      setOpen(false);
      showToast(
        verified
          ? `Brand verified in workspace registry: ${trimmed}`
          : `Brand command accepted; registry persistence is not yet verified for ${trimmed}`
      );
    } catch (err: any) {
      showToast(`FAILED create brand: ${err?.message || 'backend error'}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageContainer>
      <div className="elite-brands-page space-y-5">
        <section className="elite-page-heading">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Tag className="w-5 h-5 text-cyan-400" />
              <h1 className="text-xl md:text-2xl font-bold font-mono">BRAND OPERATIONS</h1>
              <Badge variant={workspaceId ? 'cyan' : 'warning'}>
                {workspaceId ? 'WORKSPACE BOUND' : 'WORKSPACE REQUIRED'}
              </Badge>
            </div>
            <p className="mt-2 text-xs font-mono">
              Governed brand identity · domain registry · voice metadata
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void refetch()} disabled={isLoading}>
              <RefreshCw className="w-4 h-4 mr-2" /> Refresh registry
            </Button>
            <Button onClick={() => setOpen((value) => !value)} variant="primary" disabled={!workspaceId}>
              <Plus className="w-4 h-4 mr-2" /> New brand
            </Button>
          </div>
        </section>

        <ModuleTruthBar
          source="Workspace brand registry"
          detail="Brand identity records are read from the workspace backend registry. Command acceptance and read-model persistence are reported separately."
        />

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {[
            { label: 'Registry records', value: rows.length, icon: Building2 },
            { label: 'Explicitly active', value: rows.filter((row: any) => /^(active|enabled)$/i.test(String(row.status ?? row.state ?? ''))).length, icon: Tag },
            { label: 'Domains reported', value: rows.filter((row: any) => Boolean(row.domain)).length, icon: Globe2 },
            { label: 'Workspace context', value: workspaceId ? 'BOUND' : 'UNKNOWN', icon: Building2 },
          ].map(({ label, value, icon: Icon }) => (
            <Card key={label} className="p-4 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-[.14em] text-slate-500 font-mono">{label}</span>
                <Icon className="w-4 h-4 text-cyan-400/80" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-100 font-mono tabular-nums">{String(value)}</div>
            </Card>
          ))}
        </div>

        {open && (
          <Card variant="glass" className="p-4 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <div className="text-sm font-semibold text-slate-100">Create brand identity</div>
                <p className="mt-1 text-[11px] text-slate-500">Submitted through the governed control plane for the selected workspace.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close brand form" className="rounded-lg p-2 text-slate-400 hover:bg-white/5">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="block text-xs text-slate-400">Brand name *
                <input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full min-h-11 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" placeholder="Acme" required />
              </label>
              <label className="block text-xs text-slate-400">Domain
                <input value={domain} onChange={(event) => setDomain(event.target.value)} className="mt-2 w-full min-h-11 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" placeholder="acme.com" />
              </label>
              <label className="block text-xs text-slate-400">Voice tone
                <input value={voiceTone} onChange={(event) => setVoiceTone(event.target.value)} className="mt-2 w-full min-h-11 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" placeholder="Professional, concise" />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[10px] text-slate-500">A successful command response is not treated as proof of registry persistence.</p>
              <Button onClick={() => void handleCreate()} variant="primary" disabled={busy || !name.trim()}>
                {busy ? 'Submitting…' : 'Submit governed command'}
              </Button>
            </div>
          </Card>
        )}

        <Card className="p-4">
          {unidentifiableBrandRows > 0 && (
            <p role="status" className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">
              {unidentifiableBrandRows} backend record(s) omitted because they have no stable brand identity. No placeholder IDs were generated.
            </p>
          )}
          <div className="elite-page-filter-row">
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filter by brand, domain or metadata…" aria-label="Filter brand records" />
            <span>{filtered.length} OF {rows.length} RECORDS</span>
            <Badge variant={isError ? (rows.length ? 'warning' : 'error') : isLoading ? 'warning' : 'cyan'}>
              {isError ? (rows.length ? 'STALE SNAPSHOT' : 'BACKEND ERROR') : isLoading ? 'LOADING' : 'READ MODEL'}
            </Badge>
          </div>

          {!workspaceId ? (
            <AwaitingTelemetry label="Workspace required" detail="Select a workspace to query its brand registry." />
          ) : isError && !rows.length ? (
            <AwaitingTelemetry error="Brand endpoint is unreachable" />
          ) : isLoading && !rows.length ? (
            <AwaitingTelemetry label="Loading brand registry" />
          ) : !filtered.length ? (
            <AwaitingTelemetry label="No brands reported" detail="No synthetic identities are created when the backend returns no rows." />
          ) : (
            <div>{isError && <div role="status" className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-[10px] text-amber-200">Refresh failed · last successful brand records are retained and may be stale.</div>}<div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              {filtered.map((row: any) => {
                const id = String(row.id ?? row.brand_id ?? row.name);
                const active = /^(active|enabled)$/i.test(String(row.status ?? row.state ?? ''));
                return (
                  <article key={id} className="rounded-xl border border-white/10 bg-slate-950/35 p-4 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-base text-slate-100 break-words">{String(row.name ?? row.label ?? id)}</div>
                        <div className="mt-1 text-[10px] text-slate-500 font-mono break-all">{id}</div>
                      </div>
                      <Badge variant={active ? 'success' : 'secondary'} size="sm">{String(row.status ?? row.state ?? 'STATUS UNKNOWN')}</Badge>
                    </div>
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="flex items-start gap-2 min-w-0">
                        <Globe2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <div className="min-w-0"><div className="text-[9px] uppercase tracking-wider text-slate-500">Domain</div><div className="mt-1 text-slate-300 break-all">{String(row.domain ?? 'Not reported')}</div></div>
                      </div>
                      <div className="flex items-start gap-2 min-w-0">
                        <Mic2 className="w-3.5 h-3.5 text-violet-400 shrink-0 mt-0.5" />
                        <div className="min-w-0"><div className="text-[9px] uppercase tracking-wider text-slate-500">Voice profile</div><div className="mt-1 text-slate-300 break-words">{String(row.voice_tone ?? row.voiceTone ?? 'Not reported')}</div></div>
                      </div>
                    </div>
                    <div className="mt-4 border-t border-white/5 pt-3 text-[10px] text-slate-500 font-mono">
                      Last reported update: {String(row.updated_at ?? row.created_at ?? 'Not reported')}
                    </div>
                  </article>
                );
              })}
            </div></div>
          )}
        </Card>
      </div>
    </PageContainer>
  );
}
