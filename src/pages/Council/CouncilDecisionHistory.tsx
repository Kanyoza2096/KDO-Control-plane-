import { GitBranch, Clock3 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { describeFieldValue } from '../../lib/activityLanguage';

export function CouncilDecisionHistory() {
  const query = useBackendQuery(['council', 'history'], () => api.getCouncilHistory());
  const payload: any = query.data?.data ?? query.data ?? {};
  const decisions = asList(payload, ['decisions', 'items', 'data']);
  return <Card className="h-full space-y-3">
    <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><GitBranch className="h-4 w-4 text-violet-300"/><h2 className="text-sm font-bold font-mono text-white uppercase">Council decision history</h2></div><Badge variant={query.isError ? 'danger' : 'secondary'}>{query.isError ? 'History unavailable' : decisions.length + ' decisions recorded'}</Badge></div>
    <p className="text-[11px] leading-5 text-slate-400">Decision history returned by the backend. These are completed or recorded decisions, not open proposals or an active voting session.</p>
    {query.isLoading ? <AwaitingTelemetry label="Loading council decision history"/> : query.isError && !decisions.length ? <AwaitingTelemetry error={query.error?.message || 'Council decision history unavailable'}/> : !decisions.length ? <AwaitingTelemetry label="No decision records returned" detail="The backend decision history collection is empty."/> : <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">{decisions.map((decision: any, index: number) => {
      const id = decision?.decision_id ?? decision?.id ?? index;
      const action = decision?.action ?? decision?.title ?? 'Decision action not supplied';
      const outcome = decision?.decision ?? decision?.result ?? 'Outcome not supplied';
      const status = decision?.status ?? 'unknown';
      return <article key={String(id)} className="min-w-0 rounded-xl border border-white/[.07] bg-black/15 p-3">
        <div className="flex items-start justify-between gap-2"><div className="break-words text-xs font-semibold text-slate-200">{String(action)}</div><Badge variant={/approved|accepted|success|complete/i.test(String(status)) ? 'success' : /reject|fail|denied/i.test(String(status)) ? 'danger' : 'secondary'}>{describeFieldValue('status', String(status))}</Badge></div>
        <p className="mt-2 break-words text-[11px] leading-5 text-slate-400">{String(outcome)}</p>
        <div className="mt-3 flex items-center gap-1 text-[9px] font-mono text-slate-600"><Clock3 className="h-3 w-3"/>{String(decision?.created_at ?? decision?.timestamp ?? 'Time not supplied')}</div>
        <details className="mt-2 text-[9px] text-slate-500"><summary className="cursor-pointer">Technical decision reference</summary><code className="mt-1 block break-all">{String(id)}</code></details>
      </article>;
    })}</div>}
  </Card>;
}
