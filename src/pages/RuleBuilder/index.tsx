import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { RuleBuilderHeader } from './RuleBuilderHeader';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { useStore } from '../../store/useStore';
import { RefreshCw, Plus, Power, AlertTriangle, LoaderCircle } from 'lucide-react';
import { StructuredRecord } from '../../components/ui/StructuredRecord';

type Rule = { id?: string; rule_id?: string; name?: string; enabled?: boolean; action?: string; condition?: unknown; parameters?: unknown; risk?: string; version?: number; created_at?: string; updated_at?: string };
function extractRules(value: any): Rule[] | null {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.rules)) return value.rules;
  if (Array.isArray(value?.data?.rules)) return value.data.rules;
  if (Array.isArray(value?.data)) return value.data;
  return null;
}

export function RuleBuilderPage() {
  const { showToast, workspaceId } = useStore();
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [field, setField] = useState('event_type');
  const [expected, setExpected] = useState('');
  const [action, setAction] = useState('log');

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    if (!requestedWorkspace) { setRules([]); setError('Workspace scope is required to load automation rules.'); setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const response = await api.getBusinessAutomationRules();
      if (useStore.getState().workspaceId !== requestedWorkspace) return;
      if (response?.ok === false || typeof response?.error === 'string') throw new Error(response?.message || response?.error || 'Automation rules endpoint reported failure.');
      const nextRules = extractRules(response);
      if (nextRules === null) throw new Error('Backend response did not expose a recognized rules collection.');
      setRules(nextRules);
    } catch (cause: any) {
      if (useStore.getState().workspaceId !== requestedWorkspace) return;
      setError(cause?.message || 'Automation rules could not be loaded from the backend. Last successful rules are retained.');
    } finally {
      if (useStore.getState().workspaceId === requestedWorkspace) setLoading(false);
    }
  }, [workspaceId]);
  useEffect(() => { void load(); }, [load]);

  const createRule = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !field.trim()) { setError('Rule name and condition field are required.'); return; }
    setSaving(true); setError('');
    try {
      const outcome = await runGovernedCommand('business_automation.rule.create', {
        name: name.trim(),
        condition: expected.trim() ? { field: field.trim(), op: 'eq', value: expected.trim() } : {},
        action,
        parameters: {},
        risk: 'low',
        enabled: true,
      });
      if (outcome.lifecycle === 'cancelled') { setError('Rule creation was cancelled. No change was requested.'); return; }
      if (!outcome.ok) throw new Error(outcome.message);
      await load();
      if (outcome.lifecycle !== 'completed') {
        setError(`Rule creation is ${outcome.lifecycle}; the backend has not confirmed the final state. Check the refreshed rule list before retrying.`);
        return;
      }
      setName(''); setExpected('');
      showToast('Automation rule created and verified by KCPG.');
    } catch (cause: any) {
      setError(cause?.message || 'Rule creation failed. The backend did not confirm the change.');
      showToast('Rule creation failed.');
    } finally { setSaving(false); }
  };

  const toggleRule = async (rule: Rule) => {
    const id = String(rule.rule_id || rule.id || '');
    if (!id) { setError('This backend rule has no stable ID; it cannot be safely updated.'); return; }
    setSaving(true);
    setError('');
    try {
      const outcome = await runGovernedCommand('business_automation.rule.update', { rule_id: id, enabled: !Boolean(rule.enabled) });
      if (outcome.lifecycle === 'cancelled') { setError('Rule update was cancelled. No change was requested.'); return; }
      if (!outcome.ok) throw new Error(outcome.message);
      await load();
      if (outcome.lifecycle !== 'completed') {
        setError(`Rule update is ${outcome.lifecycle}; the backend has not confirmed the final state.`);
        return;
      }
      showToast('Rule status updated and verified by KCPG.');
    } catch (cause: any) {
      setError(cause?.message || 'Rule status update failed.');
      showToast('Rule status update failed.');
    } finally { setSaving(false); }
  };

  return <PageContainer>
    <RuleBuilderHeader activeCount={rules.filter(rule => rule.enabled).length} />
    <div className="mt-5 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] gap-4">
      <Card variant="glass" className="p-4 space-y-4">
        <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-100">Workspace automation rules</h2><p className="text-xs text-slate-400 mt-1">Loaded from the workspace-scoped business automation API.</p></div><button type="button" onClick={() => void load()} className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/5" aria-label="Refresh rules"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /></button></div>
        {error && <div role="alert" className={'rounded-lg p-3 text-sm flex gap-2 ' + (rules.length ? 'border border-amber-400/20 bg-amber-400/5 text-amber-200' : 'border border-red-500/30 bg-red-500/10 text-red-300')}><AlertTriangle className="w-4 h-4 shrink-0" />{error}</div>}
        {loading && !rules.length ? <div className="py-8 text-center text-sm text-slate-400">Loading rules from backend…</div> : rules.length === 0 ? <div className="rounded-lg border border-white/10 p-6 text-center"><p className="text-sm text-slate-300">No automation rules were returned.</p><p className="text-xs text-slate-500 mt-1">This is a real backend empty state; no example rules are inserted.</p></div> : <div className="space-y-2">{rules.map((rule,index) => { const id=String(rule.rule_id || rule.id || `record-${index}`); return <div key={id} className="rounded-lg border border-white/10 p-3 flex items-start justify-between gap-3"><div className="min-w-0"><div className="text-sm font-medium text-slate-100">{rule.name || rule.action || id}</div><div className="text-xs text-slate-400 mt-1">Action: {rule.action || '—'} · Risk: {rule.risk || '—'} · Version: {rule.version ?? '—'}</div><details className="mt-2"><summary className="cursor-pointer text-xs text-cyan-300">Inspect condition and parameters</summary><StructuredRecord value={{condition:rule.condition,parameters:rule.parameters}} className="mt-2"/></details></div><button type="button" onClick={() => void toggleRule(rule)} disabled={saving || loading || Boolean(error) || (!rule.id && !rule.rule_id)} className="shrink-0 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 disabled:opacity-40 flex items-center gap-2"><Power className="w-3.5 h-3.5" />{rule.enabled ? 'Disable' : 'Enable'}</button></div>; })}</div>}
      </Card>
      <Card variant="glass" className="p-4 h-fit">
        <h2 className="font-semibold text-slate-100 flex items-center gap-2"><Plus className="w-4 h-4 text-cyan-400" /> Create automation rule</h2>
        <p className="text-xs text-slate-400 mt-1 mb-4">Creation and activation use the governed KCPG command path. Admin role, live workspace authority, confirmation, idempotency and transaction verification are enforced before a change is reported.</p>
        <form onSubmit={createRule} className="space-y-3">
          <label className="block text-xs text-slate-300">Rule name<input value={name} onChange={e=>setName(e.target.value)} maxLength={120} required className="mt-1 w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-sm" placeholder="e.g. Notify on new lead" /></label>
          <label className="block text-xs text-slate-300">Condition field<input value={field} onChange={e=>setField(e.target.value)} required className="mt-1 w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-sm" placeholder="event_type" /></label>
          <label className="block text-xs text-slate-300">Equals value (optional)<input value={expected} onChange={e=>setExpected(e.target.value)} className="mt-1 w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-sm" placeholder="lead.created" /></label>
          <label className="block text-xs text-slate-300">Action<select value={action} onChange={e=>setAction(e.target.value)} className="mt-1 w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-sm"><option value="log">Log event</option><option value="generate_workspace_report">Generate workspace report (read-only)</option><option value="notify_operator">Notify operator</option><option value="content_intelligence">Content intelligence</option><option value="condition_decision">Condition decision</option></select></label>
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-200">Only choose actions appropriate for your workspace and permissions. Some actions may trigger governed side effects when the rule runs.</div>
          <button type="submit" disabled={saving} className="w-full rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold py-2.5 flex justify-center items-center gap-2">{saving ? <><LoaderCircle className="w-4 h-4 animate-spin"/>Saving…</> : 'Create rule in backend'}</button>
        </form>
      </Card>
    </div>
  </PageContainer>;
}
