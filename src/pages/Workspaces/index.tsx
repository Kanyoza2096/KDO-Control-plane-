import { useState } from 'react';
import '../../styles/elite-operations-workspaces.css';
import { useQueryClient } from '@tanstack/react-query';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Building2, Plus, X, Check } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { requestAuthoritativeSessionRefresh } from '../../lib/sessionAuthoritySync';

function asWorkspaceList(data: any): any[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  for (const k of ['workspaces', 'items', 'data', 'results']) {
    if (Array.isArray(data[k])) return data[k];
    if (data.data && Array.isArray(data.data[k])) return data.data[k];
  }
  return [];
}

export function WorkspacesPage() {
  const { showToast, workspaceId, setCredentialSession } = useStore();
  const queryClient = useQueryClient();
  const { data, refetch, isLoading, isError, error } = useBackendQuery(['workspaces', 'live'], () => api.getWorkspaces());
  const rows = asWorkspaceList(data);
  const workspaceListObserved = Array.isArray(data) || ['workspaces', 'items', 'data', 'results'].some((key) => Array.isArray((data as any)?.[key]) || Array.isArray((data as any)?.data?.[key]));

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [plan, setPlan] = useState('free');
  const [busy, setBusy] = useState(false);

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showToast('Workspace name is required');
      return;
    }
    setBusy(true);
    const knownWorkspaceIds = new Set(rows.map((row: any) => String(row?.id ?? row?.workspace_id ?? row?.workspaceId ?? '')).filter(Boolean));
    try {
      const result = await runGovernedCommand('workspace.create', {
        name: trimmed,
        slug: slug.trim() || undefined,
        plan: plan || undefined,
      });
      if (!result.ok) throw new Error(result.message);
      setName('');
      setSlug('');
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['workspaces', 'live'] });
      const refreshed = await refetch();
      const created = asWorkspaceList(refreshed.data).find((row: any) => {
        const id = String(row?.id ?? row?.workspace_id ?? row?.workspaceId ?? '');
        return id && !knownWorkspaceIds.has(id) && String(row?.name || '').trim() === trimmed;
      });
      if (!created) {
        showToast(`Workspace command accepted, but a new workspace record was not verified for “${trimmed}”. Refresh the inventory before relying on completion.`);
      } else {
        showToast(`Workspace creation verified: ${trimmed}`);
      }
      if (created?.id || created?.workspace_id || created?.workspaceId) {
        try {
          const createdId = String(created.id ?? created.workspace_id ?? created.workspaceId);
          const switched = await api.switchWorkspace(createdId);
          setCredentialSession(switched.session);
          requestAuthoritativeSessionRefresh('workspace-switch');
          showToast(`Session bound to workspace: ${createdId}`);
        } catch (err: any) {
          showToast(`Workspace created, but activation was blocked until gateway binding succeeds: ${err?.message || 'error'}`);
        }
      }
    } catch (err: any) {
      showToast(`FAILED create workspace: ${err?.message || 'backend error'}`);
    } finally {
      setBusy(false);
    }
  };

  const activate = async (id: string) => {
    if (!id) return;
    try {
      // Re-issue gateway JWT bound to the target workspace when KCPG supports it
      const switched = await api.switchWorkspace(id);
      setCredentialSession(switched.session);
      requestAuthoritativeSessionRefresh('workspace-switch');
      showToast(`Session bound to workspace: ${id}`);
    } catch (err: any) {
      // Workspace identity is security-sensitive. Do not switch only the browser
      // header when the gateway session could not be rebound. That can make the
      // UI appear scoped to a workspace while the authoritative session is not.
      showToast(
        `Workspace switch blocked — authoritative session re-bind failed: ${err?.message || 'error'}.`,
      );
      return;
    }
    void queryClient.invalidateQueries();
  };

  return (
    <PageContainer>
      <div className="elite-workspaces-page space-y-4">
      <Card variant="glass" className="p-4 mb-2 font-mono text-xs">
        <div className="text-slate-500 uppercase tracking-wider text-[10px]">Active session workspace</div>
        <div className="mt-1 text-cyan-300 break-all">{workspaceId || '— none —'}</div>
        <p className="mt-2 text-slate-600">
          Switching requires an authoritative gateway session re-bind. The active workspace is held in memory only; API requests use the confirmed session context.
        </p>
      </Card>

      {isError && <Card variant="glass" className="border-rose-400/20 bg-rose-400/[.03] p-3 text-xs text-rose-200">{rows.length ? 'Workspace inventory refresh failed; the last successful list is retained and workspace switching is disabled until a fresh read succeeds.' : `Workspace inventory unavailable: ${error instanceof Error ? error.message : 'backend request failed'}. No empty inventory is inferred.`}</Card>}
      {!isError && !isLoading && !workspaceListObserved && <Card variant="glass" className="border-amber-400/20 bg-amber-400/[.03] p-3 text-xs text-amber-200">Workspace inventory source not exposed in the returned payload. The list remains UNKNOWN.</Card>}
      <LiveResourceList
        queryKey={['workspaces', 'live']}
        fetcher={() => api.getWorkspaces()}
        listKeys={['workspaces', 'items', 'data']}
        title="Backend workspaces"
        columns={['Name / id', 'Status']}
        emptyHint={workspaceListObserved ? 'Backend returned no workspaces — create one below' : 'Workspace inventory not exposed — verify backend response before interpreting as empty'}
      />

      {rows.length > 0 && (
        <Card variant="glass" className="p-4 space-y-2 font-mono text-xs">
          <div className="text-slate-200 font-bold mb-2">Switch active workspace</div>
          {rows.map((ws: any) => {
            const id = String(ws.id || ws.workspace_id || '');
            const label = ws.name || ws.slug || id;
            const active = id && id === workspaceId;
            return (
              <div
                key={id || label}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-black/20 px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-slate-200 truncate">{label}</div>
                  <div className="text-[10px] text-slate-600 truncate">{id}</div>
                </div>
                <Button
                  size="sm"
                  variant={active ? 'primary' : 'secondary'}
                  onClick={() => activate(id)}
                  disabled={!id || active || isError}
                  icon={active ? <Check className="w-3 h-3" /> : undefined}
                >
                  {active ? 'Active' : 'Use'}
                </Button>
              </div>
            );
          })}
        </Card>
      )}

      <div className="elite-page-heading flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Building2 className="w-5 h-5 text-cyan-400" />
            WORKSPACES
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Create through the governed workspace command — activate only after gateway session binding succeeds
          </p>
        </div>
        <Button onClick={() => setOpen((v) => !v)} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Add workspace
        </Button>
      </div>

      {open && (
        <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <span className="text-slate-200 font-bold">Create workspace</span>
            <button type="button" onClick={() => setOpen(false)} className="text-slate-500 hover:text-white" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </div>
          <label className="block text-slate-400">
            Name *
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
              placeholder="Acme Ops"
            />
          </label>
          <label className="block text-slate-400">
            Slug (optional)
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
              placeholder="acme-ops"
            />
          </label>
          <label className="block text-slate-400">
            Plan
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
            >
              <option value="free">free</option>
              <option value="pro">pro</option>
              <option value="business">business</option>
            </select>
          </label>
          <Button onClick={() => void handleCreate()} variant="primary" disabled={busy} className="w-full">
            {busy ? 'Creating…' : 'Create on backend'}
          </Button>
        </Card>
      )}
      </div>
    </PageContainer>
  );
}
