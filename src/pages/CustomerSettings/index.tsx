import { useCallback, useEffect, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { useStore } from '../../store/useStore';
import { Settings2, UserRound, Building2, Bell, Monitor, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../../lib/apiClient';

type Preferences = { emailNotifications: boolean; compactLayout: boolean };
type Account = { email?: string | null; display_name?: string | null; locale?: string | null; timezone?: string | null; profile_persisted?: boolean };
type Organization = { id?: string; name?: string; slug?: string; owner_email?: string; plan?: string; status?: string; settings?: Record<string, unknown> };
const STORAGE_KEY = 'kdo.customer.preferences.v1';
const DEFAULTS: Preferences = { emailNotifications: true, compactLayout: false };

export function CustomerSettingsPage() {
  const { workspaceId, operatorRole, showToast } = useStore();
  const [prefs, setPrefs] = useState<Preferences>(DEFAULTS);
  const [account, setAccount] = useState<Account | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [locale, setLocale] = useState('');
  const [timezone, setTimezone] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingOrganization, setSavingOrganization] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [organizationError, setOrganizationError] = useState('');
  const canAdminister = ['owner', 'admin', 'platform_operator'].includes(String(operatorRole || '').toLowerCase());

  const load = useCallback(async () => {
    if (!workspaceId) {
      setAccountError('A verified workspace session is required to load account settings.');
      setOrganizationError('A verified workspace session is required to load organization settings.');
      return;
    }
    setLoading(true);
    setAccountError(''); setOrganizationError('');
    const results = await Promise.allSettled([api.getCustomerAccount(), api.getCustomerOrganization()]);
    if (results[0].status === 'fulfilled') {
      const result = results[0].value as any;
      const profile = result?.account as Account;
      setAccount(profile || null);
      setDisplayName(profile?.display_name || ''); setLocale(profile?.locale || ''); setTimezone(profile?.timezone || '');
    } else setAccountError(results[0].reason instanceof ApiError ? results[0].reason.message : 'Account data could not be loaded from the backend.');
    if (results[1].status === 'fulfilled') {
      const result = results[1].value as any;
      const org = result?.organization as Organization;
      setOrganization(org || null); setOrganizationName(org?.name || '');
    } else setOrganizationError(results[1].reason instanceof ApiError ? results[1].reason.message : 'Organization data could not be loaded from the backend.');
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setPrefs({ emailNotifications: typeof parsed.emailNotifications === 'boolean' ? parsed.emailNotifications : true,
          compactLayout: typeof parsed.compactLayout === 'boolean' ? parsed.compactLayout : false });
      }
    } catch { /* Browser-only preferences are deliberately separate from backend records. */ }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const saveBrowserPreferences = () => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)); showToast('Browser-only display preferences saved. Email notification delivery is not configured by this setting.'); }
    catch { showToast('Preferences could not be saved in this browser.'); }
  };

  const saveProfile = async () => {
    const body = { ...(displayName.trim() ? { display_name: displayName.trim() } : {}),
      ...(locale.trim() ? { locale: locale.trim() } : {}), ...(timezone.trim() ? { timezone: timezone.trim() } : {}) };
    if (!Object.keys(body).length) { showToast('Enter at least one profile field before saving.'); return; }
    setSavingProfile(true);
    try { await api.updateCustomerAccountProfile(body); showToast('Account profile saved to backend storage.'); await load(); }
    catch (error) { showToast(error instanceof Error ? error.message : 'Account profile could not be saved.'); }
    finally { setSavingProfile(false); }
  };

  const saveOrganization = async () => {
    if (!organizationName.trim()) { showToast('Organization name cannot be blank.'); return; }
    setSavingOrganization(true);
    try { await api.updateCustomerOrganization({ name: organizationName.trim() }); showToast('Organization name saved.'); await load(); }
    catch (error) { showToast(error instanceof Error ? error.message : 'Organization could not be updated.'); }
    finally { setSavingOrganization(false); }
  };

  return (
    <PageContainer>
      <div className="max-w-4xl mx-auto space-y-5">
        <header>
          <div className="flex items-center gap-3"><Settings2 className="w-6 h-6 text-cyan-400" /><h1 className="text-xl font-bold text-slate-100">Customer Account & Organization</h1></div>
          <p className="text-sm text-slate-400 mt-2">Backend-backed account profile and organization identity, with browser-only interface preferences kept separate. No sample account data is shown.</p>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-slate-950/50 p-3"><div className="text-xs text-slate-400">Workspace context <span className="text-slate-200 break-all">{workspaceId || 'Not bound'}</span></div><button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-md border border-white/10 px-3 py-2 text-xs text-slate-200 disabled:opacity-50"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh from backend</button></div>
        </header>
        <Card variant="glass" className="p-5 space-y-4">
          <h2 className="font-semibold text-slate-100 flex items-center gap-2"><UserRound className="w-4 h-4 text-cyan-400" /> Account profile</h2>
          {accountError && <p role="alert" className="rounded-lg border border-amber-400/30 bg-amber-950/20 p-3 text-sm text-amber-200">Backend account data unavailable: {accountError}</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-950/60 border border-white/10 p-3"><div className="text-xs text-slate-500">Authenticated email</div><div className="mt-1 text-sm text-slate-100 break-all">{account?.email || 'Not supplied by authenticated identity'}</div></div>
            <div className="rounded-lg bg-slate-950/60 border border-white/10 p-3"><div className="text-xs text-slate-500">Profile persistence</div><div className="mt-1 text-sm text-slate-100">{account?.profile_persisted ? 'Persisted profile found' : account ? 'No saved profile yet' : 'Not verified'}</div></div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="block text-sm text-slate-300">Display name<input value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={120} className="mt-1 w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-slate-100" placeholder="Profile display name" /></label>
            <label className="block text-sm text-slate-300">Locale<input value={locale} onChange={e => setLocale(e.target.value)} maxLength={35} className="mt-1 w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-slate-100" placeholder="e.g. en" /></label>
            <label className="block text-sm text-slate-300">Time zone<input value={timezone} onChange={e => setTimezone(e.target.value)} maxLength={80} className="mt-1 w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-slate-100" placeholder="e.g. Africa/Blantyre" /></label>
          </div>
          <div className="flex justify-end"><button onClick={() => void saveProfile()} disabled={savingProfile || !account} className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 px-4 py-2 text-sm font-semibold text-slate-950"><Save size={15} />{savingProfile ? 'Saving…' : 'Save account profile'}</button></div>
          <p className="text-xs text-slate-500">Email and login credentials remain controlled by the authentication provider. This form does not change passwords or identity-provider claims.</p>
        </Card>
        <Card variant="glass" className="p-5 space-y-4">
          <h2 className="font-semibold text-slate-100 flex items-center gap-2"><Building2 className="w-4 h-4 text-cyan-400" /> Organization</h2>
          {organizationError && <p role="alert" className="rounded-lg border border-amber-400/30 bg-amber-950/20 p-3 text-sm text-amber-200">Backend organization data unavailable: {organizationError}</p>}
          {organization && <div className="grid sm:grid-cols-3 gap-3"><div className="rounded-lg bg-slate-950/60 border border-white/10 p-3"><div className="text-xs text-slate-500">Organization ID</div><div className="mt-1 text-sm text-slate-100 break-all">{organization.id}</div></div><div className="rounded-lg bg-slate-950/60 border border-white/10 p-3"><div className="text-xs text-slate-500">Plan</div><div className="mt-1 text-sm text-slate-100">{organization.plan || 'Not reported'}</div></div><div className="rounded-lg bg-slate-950/60 border border-white/10 p-3"><div className="text-xs text-slate-500">Lifecycle status</div><div className="mt-1 text-sm text-slate-100">{organization.status || 'Not reported'}</div></div></div>}
          <label className="block text-sm text-slate-300">Organization name<input value={organizationName} onChange={e => setOrganizationName(e.target.value)} maxLength={200} disabled={!organization || !canAdminister} className="mt-1 w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-slate-100 disabled:opacity-60" placeholder={organization ? 'Organization name' : 'Waiting for verified organization data'} /></label>
          <div className="flex items-center justify-between gap-3"><p className="text-xs text-slate-500">Organization changes require a verified owner/admin role and are persisted server-side.</p><button onClick={() => void saveOrganization()} disabled={savingOrganization || !organization || !canAdminister} className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 px-4 py-2 text-sm font-semibold text-slate-950"><ShieldCheck size={15} />{savingOrganization ? 'Saving…' : 'Save organization'}</button></div>
          {!canAdminister && <p className="text-xs text-amber-300">Your current session does not report an owner/admin role; organization editing is disabled.</p>}
        </Card>
        <Card variant="glass" className="p-5 space-y-4">
          <h2 className="font-semibold text-slate-100 flex items-center gap-2"><Monitor className="w-4 h-4 text-cyan-400" /> Local interface preferences</h2>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input type="checkbox" checked={prefs.emailNotifications} onChange={e => setPrefs(current => ({ ...current, emailNotifications: e.target.checked }))} /><Bell className="w-4 h-4" /> Email notification preference (local only; does not configure delivery)</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input type="checkbox" checked={prefs.compactLayout} onChange={e => setPrefs(current => ({ ...current, compactLayout: e.target.checked }))} /> Prefer compact layout (local preference)</label>
          <div className="flex justify-end"><button onClick={saveBrowserPreferences} className="rounded-lg border border-white/10 hover:bg-white/5 px-4 py-2 text-sm font-semibold text-slate-100">Save browser preferences</button></div>
        </Card>
      </div>
    </PageContainer>
  );
}
