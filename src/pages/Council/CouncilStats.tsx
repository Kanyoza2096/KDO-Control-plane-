import { StatCard } from '../../components/ui/StatCard';
import { AlertCircle, Clock, Users, Vote } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { displayMetric } from '../../utils/formatters';

/**
 * Pure projector — council stats from members/statistics + active proposal in store.
 */
export function CouncilStats() {
  const { activeProposal, councilMembers } = useStore();

  const { data: stats, isLoading, isError } = useBackendQuery(['council', 'stats'], () =>
    api.getCouncilStats()
  );
  const { data: membersRes } = useBackendQuery(['council', 'members'], () =>
    api.getCouncilMembers()
  );

  const members: any[] = Array.isArray(membersRes)
    ? membersRes
    : membersRes?.members || membersRes?.data || councilMembers || [];

  const s = stats?.data ?? stats ?? {};
  const activeCount = metricNum(s.active_proposals, s.activeProposals, activeProposal ? 1 : 0);
  const approval = activeProposal?.approvalPercentage;
  const risk = activeProposal?.riskScore;

  return (
    <>
      <StatCard
        label="Active proposal risk"
        value={activeProposal && risk != null ? `${risk} / 100` : '—'}
        delta={activeProposal ? activeProposal.status || 'open' : 'no active proposal'}
        deltaType="neutral"
        icon={<AlertCircle className="w-5 h-5" />}
        subtext={activeProposal?.title || 'council store / backend'}
        glow={risk != null && risk < 30 ? 'emerald' : risk != null && risk >= 60 ? 'rose' : 'none'}
      />

      <StatCard
        label="Approval"
        value={approval != null ? `${approval}%` : '—'}
        delta={activeProposal ? 'current vote share' : '—'}
        deltaType={approval != null && approval >= 75 ? 'positive' : 'neutral'}
        icon={<Vote className="w-5 h-5" />}
        glow={approval != null && approval >= 75 ? 'purple' : 'none'}
      />

      <StatCard
        label="Council members"
        value={isLoading ? '—' : displayMetric(members.length)}
        delta={isError ? 'backend unreachable' : 'GET /council/members'}
        deltaType="neutral"
        icon={<Users className="w-5 h-5" />}
      />

      <StatCard
        label="Open proposals"
        value={isLoading && activeCount == null ? '—' : displayMetric(activeCount ?? 0)}
        delta={isError ? 'stats failed' : 'GET /council/statistics'}
        deltaType="neutral"
        icon={<Clock className="w-5 h-5" />}
      />
    </>
  );
}
