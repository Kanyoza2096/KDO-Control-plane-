import { StatCard } from '../../components/ui/StatCard';
import { ShieldCheck, Bug, Eye, Activity } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';

/**
 * Pure projector — guardian status from GET /api/v1/guardian/status + issues.
 */
export function GuardianStats() {
  const { incidents } = useStore();
  const unresolvedStore = incidents.filter((i) => i.status !== 'resolved').length;

  const { data: status, isLoading: stLoading, isError: stErr } = useBackendQuery(
    ['guardian', 'status'],
    () => api.getGuardianStatus()
  );
  const { data: issues, isLoading: isLoading, isError: isErr } = useBackendQuery(
    ['guardian', 'issues'],
    () => api.getGuardianIssues()
  );

  const payload = status?.data ?? status ?? {};
  const issueList: any[] = Array.isArray(issues)
    ? issues
    : issues?.issues || issues?.data || [];

  const unresolved =
    issueList.filter((i) => String(i.status || '').toLowerCase() !== 'resolved').length ||
    unresolvedStore;

  const configured = payload.configured !== false;
  const threat = metricNum(payload.threat_level, payload.threatLevel, payload.score);
  const blocked24h = metricNum(payload.blocked_24h, payload.attacks_blocked, payload.blocked);

  const loading = stLoading || isLoading;
  const err = stErr && isErr;

  return (
    <>
      <StatCard
        label="Guardian"
        value={
          loading ? '—' : !configured ? 'off' : threat != null ? displayMetric(threat) : 'active'
        }
        delta={
          err
            ? 'backend unreachable'
            : !configured
              ? 'not configured'
              : threat != null
                ? 'threat index'
                : 'status ok'
        }
        deltaType={!configured || err ? 'neutral' : 'positive'}
        icon={<ShieldCheck className="w-5 h-5" />}
        subtext="GET /guardian/status"
        glow={configured && !err ? 'emerald' : 'none'}
        live={configured && !err}
      />

      <StatCard
        label="Attacks blocked (24h)"
        value={loading ? '—' : displayMetric(blocked24h)}
        delta={blocked24h == null ? 'not reported' : 'from guardian'}
        deltaType="neutral"
        icon={<Bug className="w-5 h-5" />}
        subtext="backend field when present"
      />

      <StatCard
        label="Active incidents"
        value={loading && unresolvedStore === 0 ? '—' : displayMetric(unresolved)}
        delta={unresolved > 0 ? 'needs attention' : 'clear'}
        deltaType={unresolved > 0 ? 'negative' : 'positive'}
        icon={<Eye className="w-5 h-5" />}
        glow={unresolved > 0 ? 'rose' : 'none'}
      />

      <StatCard
        label="Issues reported"
        value={loading ? '—' : displayMetric(issueList.length)}
        delta={isErr ? 'issues endpoint failed' : 'GET /guardian/issues'}
        deltaType="neutral"
        icon={<Activity className="w-5 h-5" />}
      />
    </>
  );
}
