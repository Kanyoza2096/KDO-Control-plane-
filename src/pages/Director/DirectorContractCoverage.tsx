import { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/apiClient';
import { ChevronDown } from 'lucide-react';

type Surface = { label: string; path: string; load: () => Promise<any> };

const json = (value: any) => JSON.stringify(value, null, 2);

export function DirectorContractCoverage() {
  const [data, setData] = useState<Record<string, any>>({});
  const [failed, setFailed] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const surfaces = useMemo<Surface[]>(() => [
    { label: 'Health', path: '/health', load: api.getDirectorHealth },
    { label: 'Engines', path: '/engines', load: api.getDirectorEngines },
    { label: 'Diagnostics', path: '/diagnostics', load: api.getDirectorDiagnostics },
    { label: 'Root Cause', path: '/diagnostics/root-cause', load: api.getDirectorRootCause },
    { label: 'Cascading', path: '/diagnostics/cascading', load: api.getDirectorCascading },
    { label: 'Impact', path: '/diagnostics/impact', load: api.getDirectorImpact },
    { label: 'Recovery Plans', path: '/diagnostics/recovery-plans', load: api.getDirectorRecoveryPlans },
    { label: 'Decisions', path: '/decisions', load: api.getDirectorDecisions },
    { label: 'Alerts', path: '/alerts', load: api.getDirectorAlerts },
    { label: 'Capabilities', path: '/capabilities', load: api.getDirectorCapabilities },
    { label: 'Outlook', path: '/outlook', load: api.getDirectorOutlook },
    { label: 'Allocation', path: '/allocation', load: api.getDirectorAllocation },
    { label: 'Executive Summary', path: '/summary', load: api.getDirectorSummary },
    { label: 'Initiatives', path: '/initiatives', load: api.getDirectorInitiatives },
    { label: 'Correlations', path: '/correlations', load: api.getDirectorCorrelations },
    { label: 'Daily Briefing', path: '/daily-briefing', load: api.getDirectorDailyBriefing },
    { label: 'Learning Report', path: '/learning/report', load: api.getDirectorLearningReport },
    { label: 'Learning Contexts', path: '/learning/contexts', load: api.getDirectorLearningContexts },
    { label: 'Learning Time Patterns', path: '/learning/time-patterns', load: api.getDirectorLearningTimePatterns },
    { label: 'Learning Failures', path: '/learning/failures', load: api.getDirectorLearningFailures },
    { label: 'Learning Slowest', path: '/learning/slowest', load: api.getDirectorLearningSlowest },
    { label: 'OODA State', path: '/ooda/state', load: api.getDirectorOodaState },
    { label: 'OODA World Model', path: '/ooda/world-model', load: api.getDirectorOodaWorldModel },
    { label: 'OODA Priorities', path: '/ooda/priorities', load: api.getDirectorOodaPriorities },
    { label: 'OODA Action Preferences', path: '/ooda/action-preferences', load: api.getDirectorOodaActionPreferences },
    { label: 'OODA Causal Insights', path: '/ooda/causal-insights', load: api.getDirectorOodaCausalInsights },
    { label: 'OODA Learner Report', path: '/ooda/learner-report', load: api.getDirectorOodaLearnerReport },
    { label: 'OODA Intelligence Report', path: '/ooda/intelligence-report', load: api.getDirectorOodaIntelligenceReport },
    { label: 'Meta Status', path: '/meta/status', load: api.getDirectorMetaStatus },
    { label: 'Meta Impact', path: '/meta/impact', load: api.getDirectorMetaImpact },
    { label: 'Meta Topology', path: '/meta/topology', load: api.getDirectorMetaTopology },
    { label: 'Meta Root Cause', path: '/meta/root-cause', load: api.getDirectorMetaRootCause },
    { label: 'Meta Cascading', path: '/meta/cascading', load: api.getDirectorMetaCascading },
    { label: 'Meta Recovery Plans', path: '/meta/recovery-plans', load: api.getDirectorMetaRecoveryPlans },
    { label: 'Meta Alerts', path: '/meta/alerts', load: api.getDirectorMetaAlerts },
    { label: 'Meta Incidents', path: '/meta/incidents', load: api.getDirectorMetaIncidents },
    { label: 'Meta Learning', path: '/meta/learning/report', load: api.getDirectorMetaLearningReport },
  ], []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all(surfaces.map(async (surface) => {
      try {
        return [surface.path, await surface.load(), ''] as const;
      } catch (error: any) {
        const status = Number(error?.status);
        const message = String(error?.message || 'request failed');
        return [surface.path, null, status ? `HTTP ${status}: ${message}` : message] as const;
      }
    })).then((entries) => {
      if (cancelled) return;
      const next: Record<string, any> = {};
      const bad: string[] = [];
      const nextErrors: Record<string, string> = {};
      for (const [path, value, error] of entries) {
        next[path] = value;
        if (value === null) {
          bad.push(path);
          if (error) nextErrors[path] = error;
        }
      }
      setData(next);
      setFailed(bad);
      setErrors(nextErrors);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [surfaces]);

  const okCount = surfaces.length - failed.length;

  return (
    <details className="rounded-xl border border-slate-800 bg-slate-950/30 group">
      <summary className="cursor-pointer list-none px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-900/40">
        <div className="flex items-center gap-3">
          <ChevronDown className="w-4 h-4 text-slate-500 transition-transform group-open:rotate-180" />
          <div>
            <div className="text-xs font-semibold text-slate-300 font-mono">DIAGNOSTIC · API CONTRACT COVERAGE</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Read-only director endpoint coverage — for operators, not end users.</div>
          </div>
        </div>
        <div className={`text-xs font-mono ${okCount === surfaces.length ? 'text-emerald-400' : 'text-amber-400'}`}>
          {loading ? 'loading…' : `${okCount}/${surfaces.length} responding`}
        </div>
      </summary>
      
      <div className="px-4 pb-4 space-y-3 border-t border-slate-800/60 pt-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
          {surfaces.map((surface) => {
            const value = data[surface.path];
            const ok = value !== null && value !== undefined;
            return (
              <details key={surface.path} className="rounded-lg border border-slate-800/60 bg-slate-900/40 p-2.5">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-300">{surface.label}</span>
                  <span className={ok ? 'text-[10px] text-emerald-400' : 'text-[10px] text-amber-400'}>
                    {ok ? 'WIRED' : (errors[surface.path] || 'UNAVAILABLE')}
                  </span>
                </summary>
                <div className="mt-1.5 text-[9px] text-slate-600 font-mono">GET /director{surface.path}</div>
                {ok && <pre className="mt-1.5 max-h-40 overflow-auto text-[9px] text-slate-500 whitespace-pre-wrap border-t border-slate-800/60 pt-1.5">{json(value).slice(0, 4000)}</pre>}
              </details>
            );
          })}
        </div>
        <div className="text-[10px] text-slate-600 leading-relaxed">
          Mutating Director endpoints remain intentionally separated from this read-only coverage surface until their KCPG governed command contracts are present.
        </div>
      </div>
    </details>
  );
}
