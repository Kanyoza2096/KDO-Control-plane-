import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, CircleAlert, LoaderCircle, Play } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';

type ProbeResult = { ok?: boolean; matched?: boolean; workspace_id?: string; source?: string; side_effects?: boolean };

export function ConditionEvaluatorPanel() {
  const workspaceId = useStore((state) => state.workspaceId);
  const [field, setField] = useState('event_type');
  const [operator, setOperator] = useState('eq');
  const [expected, setExpected] = useState('lead.created');
  const [eventText, setEventText] = useState('{\n  "event_type": "lead.created",\n  "source": "website"\n}');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ProbeResult | null>(null);

  useEffect(() => { setError(''); setResult(null); }, [workspaceId]);

  const evaluate = async () => {
    const requestedWorkspace = useStore.getState().workspaceId;
    if (!requestedWorkspace) { setError('Select an active workspace before testing a condition.'); return; }
    let event: Record<string, unknown>;
    let value: unknown = expected;
    try {
      const parsed = JSON.parse(eventText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Sample event must be a JSON object.');
      event = parsed as Record<string, unknown>;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sample event JSON is invalid.');
      setResult(null);
      return;
    }
    try {
      value = JSON.parse(expected);
    } catch {
      value = expected;
    }
    setRunning(true);
    setError('');
    setResult(null);
    try {
      const response = await api.evaluateConditionProbe({
        condition: { field: field.trim(), op: operator, value },
        event,
      }) as ProbeResult;
      if (useStore.getState().workspaceId !== requestedWorkspace) return;
      if (response?.ok !== true || response.workspace_id !== requestedWorkspace) {
        throw new Error('Backend did not confirm an evaluation for the active workspace.');
      }
      setResult(response);
    } catch (cause) {
      if (useStore.getState().workspaceId !== requestedWorkspace) return;
      setError(cause instanceof Error ? cause.message : 'Condition evaluation could not be completed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="rounded-2xl border border-cyan-400/15 bg-slate-950/55 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-2 text-cyan-300"><Activity className="h-4 w-4" /></div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Condition evaluation lab</h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">Test a rule against a sample event using the backend condition evaluator. This is a read-only probe: it does not deploy experiments, run actions, or change workspace state.</p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">No side effects</span>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1fr_1.2fr]">
        <label className="text-xs text-slate-300">Event field
          <input value={field} onChange={(e) => setField(e.target.value)} maxLength={160} className="mt-1.5 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-400/40" placeholder="event_type" />
        </label>
        <label className="text-xs text-slate-300">Operator
          <select value={operator} onChange={(e) => setOperator(e.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-400/40">
            <option value="eq">Equals</option><option value="ne">Does not equal</option><option value="gt">Greater than</option><option value="gte">Greater than or equal</option><option value="lt">Less than</option><option value="lte">Less than or equal</option><option value="contains">Contains</option><option value="in">Is in list</option><option value="not_in">Is not in list</option><option value="exists">Exists</option><option value="truthy">Is truthy</option>
          </select>
        </label>
        <label className="text-xs text-slate-300">Expected value <span className="text-slate-500">(plain text or JSON value)</span>
          <input value={expected} onChange={(e) => setExpected(e.target.value)} className="mt-1.5 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-400/40" placeholder="lead.created" />
        </label>
      </div>
      <label className="mt-3 block text-xs text-slate-300">Sample event payload
        <textarea value={eventText} onChange={(e) => setEventText(e.target.value)} rows={5} spellCheck={false} className="mt-1.5 w-full resize-y rounded-lg border border-white/10 bg-slate-900 px-3 py-2.5 font-mono text-xs leading-relaxed text-slate-200 outline-none focus:border-cyan-400/40" />
      </label>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-slate-500">Evaluation is bound to the authenticated active workspace.</p>
        <button type="button" onClick={() => void evaluate()} disabled={running || !field.trim()} className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50">
          {running ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {running ? 'Evaluating…' : 'Evaluate sample'}
        </button>
      </div>
      {error && <div role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-rose-400/20 bg-rose-400/5 p-3 text-xs text-rose-200"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
      {result && <div role="status" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.03] p-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className={`h-4 w-4 ${result.matched ? 'text-emerald-400' : 'text-amber-300'}`} />
          <span className="text-sm font-semibold text-slate-100">{result.matched ? 'Condition matched' : 'Condition did not match'}</span>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Backend result · read-only</span>
      </div>}
    </section>
  );
}
