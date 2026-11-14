import { useEffect, useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { Settings2, Building2, Bell, Monitor, RefreshCw, ShieldCheck, UserRound } from 'lucide-react';

type Preferences = { emailNotifications: boolean; compactLayout: boolean };
const STORAGE_KEY = 'kdo.customer.preferences.v1';
const DEFAULTS: Preferences = { emailNotifications: true, compactLayout: false };

export function CustomerSettingsPage() {
  const { workspaceId, operatorRole, showToast } = useStore();
  const [prefs, setPrefs] = useState<Preferences>(DEFAULTS);
  const workspaceQuery = useBackendQuery(['customer-settings', 'workspaces'], () => api.getWorkspaces(), { enabled: Boolean(workspaceId), refetchInterval: 30_000 });
  const workspaces = Array.isArray(workspaceQuery.data?.workspaces) ? workspaceQuery.data.workspaces
    : Array.isArray(workspaceQuery.data?.data?.workspaces) ? workspaceQuery.data.data.workspaces : [];
  const activeWorkspace = useMemo(() => workspaces.find((item: any) => String(item?.id ?? item?.workspace_id ?? '') === String(workspaceId || '')) ?? null, [workspaces, workspaceId]);
  const workspaceError = !workspaceId ? 'A verified workspace session is required.' : workspaceQuery.isError ? workspaceQuery.error?.message || 'Workspace membership could not be refreshed.' : '';

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setPrefs({
          emailNotifications: typeof parsed.emailNotifications === 'boolean' ? parsed.emailNotifications : true,
          compactLayout: typeof parsed.compactLayout === 'boolean' ? parsed.compactLayout : false,
        });
      }
    } catch { /* Browser-only preferences are deliberately separate from backend records. */ }
  }, []);

  const saveBrowserPreferences = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      showToast('Browser-only interface preferences saved. Email delivery is not configured by this setting.');
    } catch {
      showToast('Preferences could not be saved in this browser.');
    }
  };

  const refresh = () => { void workspaceQuery.refetch(); };
  const contractPending = 'Account profile and organization editing are not connected: the current KCPG and backend route manifests do not expose verified customer profile or organization endpoints. No unsupported request is sent.';

  return (
    <PageContainer>
      <div className="mx-auto max-w-6xl space-y-5">
        <header className="rounded-3xl border border-cyan-400/15 bg-[radial-gradient(ellipse_at_top_right,rgba(6,182,212,0.12),transparent_45%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(7,12,24,0.98))] p-5 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-3"><Settings2 className="h-6 w-6 text-cyan-400"/><h1 className="text-xl font-bold text-white">Workspace & Customer Settings</h1></div>
              <p className="mt-2 max-w-3xl text-sm text-slate-400">Verified workspace membership from the backend, session authority from KCPG, and explicitly browser-local display preferences.</p>
            </div>
            <div className="flex items-center gap-2"><Badge variant={workspaceQuery.isError ? (workspaces.length ? 'warning' : 'error') : activeWorkspace ? 'success' : 'secondary'}>{workspaceQuery.isError ? (workspaces.length ? 'STALE WORKSPACE' : 'BACKEND ERROR') : activeWorkspace ? 'WORKSPACE OBSERVED' : 'WORKSPACE UNKNOWN'}</Badge><button onClick={refresh} disabled={workspaceQuery.isFetching || !workspaceId} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 disabled:opacity-50"><RefreshCw size={14} className={workspaceQuery.isFetching ? 'animate-spin' : ''}/> Refresh</button></div>
          </div>
        </header>

        <BentoGrid aria-label="Workspace settings overview">
          <BentoItem span="medium-tall">
            <Card variant="glass" className="h-full p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100"><Building2 className="h-4 w-4 text-cyan-300"/> Active workspace</div>
              {workspaceQuery.isLoading && !workspaceQuery.data ? <AwaitingTelemetry label="Loading verified workspace membership…" className="mt-3"/> : workspaceQuery.isError && !workspaces.length ? <AwaitingTelemetry error={workspaceError} className="mt-3"/> : !workspaceId ? <AwaitingTelemetry label="No workspace is bound to the authenticated session." className="mt-3"/> : <div className="mt-4 space-y-3">
                <div><div className="text-[10px] uppercase tracking-wider text-slate-500">Workspace name</div><div className="mt-1 break-words text-lg font-semibold text-white">{activeWorkspace?.name || 'Name not exposed by workspace record'}</div></div>
                <div><div className="text-[10px] uppercase tracking-wider text-slate-500">Workspace identifier</div><div className="mt-1 break-all font-mono text-xs text-slate-200">{workspaceId}</div></div>
                <div className="grid grid-cols-2 gap-2"><div className="rounded-xl border border-white/10 bg-slate-950/40 p-3"><div className="text-[10px] text-slate-500">Lifecycle</div><div className="mt-1 text-sm text-slate-200">{activeWorkspace?.status || 'Not reported'}</div></div><div className="rounded-xl border border-white/10 bg-slate-950/40 p-3"><div className="text-[10px] text-slate-500">Plan</div><div className="mt-1 text-sm text-slate-200">{activeWorkspace?.plan || 'Not reported'}</div></div></div>
                {workspaceQuery.isError && <div role="status" className="rounded-lg border border-amber-300/20 bg-amber-300/[.04] p-2 text-xs text-amber-100">Refresh failed. Showing the last successful membership record; it may be stale.</div>}
              </div>}
            </Card>
          </BentoItem>
          <BentoItem span="stat">
            <Card variant="glass" className="h-full p-4"><div className="flex items-center gap-2 text-xs text-slate-400"><UserRound className="h-4 w-4 text-cyan-300"/> Session role</div><div className="mt-3 text-xl font-semibold text-white">{operatorRole || 'UNKNOWN'}</div><div className="mt-1 text-[10px] text-slate-500">Reported by the authenticated KCPG session</div></Card>
          </BentoItem>
          <BentoItem span="stat">
            <Card variant="glass" className="h-full p-4"><div className="text-xs text-slate-400">Visible memberships</div><div className="mt-3 text-2xl font-semibold tabular-nums text-white">{workspaceQuery.isError && !workspaces.length ? 'UNKNOWN' : workspaces.length}</div><div className="mt-1 text-[10px] text-slate-500">Accepted memberships returned by GET /workspaces</div></Card>
          </BentoItem>
          <BentoItem span="medium-tall">
            <Card variant="glass" className="h-full p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100"><ShieldCheck className="h-4 w-4 text-amber-300"/> Profile & organization contract</div>
              <Badge variant="warning" className="mt-3">NOT CONNECTED</Badge>
              <p className="mt-3 text-sm leading-6 text-slate-400">{contractPending}</p>
              <p className="mt-3 text-xs text-slate-500">Profile and organization fields are intentionally read-only here. This prevents a form from appearing functional when no verified persistence endpoint exists.</p>
            </Card>
          </BentoItem>
          <BentoItem span="wide-2">
            <Card variant="glass" className="h-full p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100"><Monitor className="h-4 w-4 text-cyan-300"/> Local interface preferences</div>
              <p className="text-xs text-slate-500">These settings are stored in this browser only. They do not change account identity, email delivery, workspace configuration or backend policy.</p>
              <label className="flex items-center gap-3 text-sm text-slate-300"><input type="checkbox" checked={prefs.emailNotifications} onChange={e => setPrefs(current => ({ ...current, emailNotifications: e.target.checked }))}/><Bell className="h-4 w-4"/> Email notification preference (local only; does not configure delivery)</label>
              <label className="flex items-center gap-3 text-sm text-slate-300"><input type="checkbox" checked={prefs.compactLayout} onChange={e => setPrefs(current => ({ ...current, compactLayout: e.target.checked }))}/> Prefer compact layout (local preference)</label>
              <div className="flex justify-end"><button onClick={saveBrowserPreferences} className="rounded-lg border border-white/10 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-white/5">Save browser preferences</button></div>
            </Card>
          </BentoItem>
        </BentoGrid>
      </div>
    </PageContainer>
  );
}
