import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { RefreshCw, Users } from 'lucide-react';
import {
  deriveTelemetryLink,
  formatAge,
  telemetryLabel,
} from '../../lib/observability';

export function CouncilHeader() {
  const showToast = useStore((s) => s.showToast);
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);
  const councilMembers = useStore((s) => s.councilMembers);
  const setCouncilMembers = useStore((s) => s.setCouncilMembers);
  const setActiveProposal = useStore((s) => s.setActiveProposal);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
  });

  const handleRefresh = async () => {
    try {
      const [members, stats] = await Promise.all([
        api.getCouncilMembers(),
        api.getCouncilStats(),
      ]);
      const list = Array.isArray(members)
        ? members
        : (members as any)?.members || (members as any)?.data || [];
      const validMembers = Array.isArray(list) ? list.filter((m: any) => m && (m.id != null || m.member_id != null || (typeof m.name === 'string' && m.name.trim()))) : [];
      setCouncilMembers(validMembers.map((m: any) => ({
        id: String(m.id ?? m.member_id ?? m.name),
        name: String(m.name ?? m.id ?? m.member_id),
        role: String(m.role ?? m.seat ?? '—'),
        avatar: m.avatar ?? '',
        status: ['voted_approve','voted_reject','deliberating','abstained','idle','active','inactive'].includes(String(m.status)) ? m.status : 'unknown',
        reputationScore: typeof (m.reputationScore ?? m.reputation) === 'number' ? (m.reputationScore ?? m.reputation) : null,
        confidence: typeof m.confidence === 'number' ? m.confidence : null,
        latency: String(m.latency ?? m.latency_ms ?? '—'),
        comment: m.comment,
      })));
      try {
        const history = await api.getCouncilHistory();
        const histList = Array.isArray(history)
          ? history
          : (history as any)?.items || (history as any)?.proposals || (history as any)?.data || [];
        const open = histList.find((p: any) =>
          ['deliberating', 'open', 'active', 'pending'].includes(String(p.status || '').toLowerCase())
        ) || histList[0];
        if (open && (open.id != null || open.proposal_id != null)) {
          setActiveProposal({
            id: String(open.id ?? open.proposal_id),
            title: String(open.title ?? open.name ?? open.id),
            protocol: String(open.protocol ?? open.type ?? '—'),
            riskScore: typeof (open.riskScore ?? open.risk_score) === 'number' ? (open.riskScore ?? open.risk_score) : null,
            costImpact: String(open.costImpact ?? open.cost ?? '—'),
            latencyDelta: String(open.latencyDelta ?? open.latency_delta ?? '—'),
            status: (['open', 'active'].includes(String(open.status).toLowerCase()) ? 'deliberating' : ['deliberating','approved','rejected','quarantined','pending','executed'].includes(String(open.status).toLowerCase()) ? String(open.status).toLowerCase() : 'unknown') as 'deliberating' | 'approved' | 'rejected' | 'quarantined' | 'pending' | 'executed' | 'unknown',
            proposedBy: String(open.proposedBy ?? open.proposed_by ?? open.author ?? '—'),
            timeRemainingSec: typeof (open.timeRemainingSec ?? open.time_remaining_sec) === 'number' ? (open.timeRemainingSec ?? open.time_remaining_sec) : null,
            totalVotes: typeof (open.totalVotes ?? open.total_votes) === 'number' ? (open.totalVotes ?? open.total_votes) : null,
            approvalPercentage: typeof (open.approvalPercentage ?? open.approval_percentage) === 'number' ? (open.approvalPercentage ?? open.approval_percentage) : null,
            dissentPoints: Array.isArray(open.dissentPoints)
              ? open.dissentPoints
              : Array.isArray(open.dissent_points)
                ? open.dissent_points
                : [],
          });
        } else {
          setActiveProposal(null);
        }
      } catch {
        setActiveProposal(null);
      }
      showToast(
        `Council refreshed — ${list.length || 0} members` +
          (stats ? ' · stats ok' : '')
      );
    } catch (err: any) {
      setCouncilMembers([]);
      setActiveProposal(null);
      showToast(`Council refresh FAILED: ${err?.message || 'backend error'}`);
    }
  };

  return (
    <div className="elite-page-heading flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono">
            COUNCIL
          </h1>
          <Badge
            variant={
              link === 'live' ? 'success' : link === 'stale' || link === 'degraded' ? 'warning' : 'default'
            }
            liveDot={link === 'live'}
          >
            {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
          </Badge>
          <Badge variant="cyan" size="sm">
            {councilMembers?.length ? `${councilMembers.length} members` : '— members'}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Votes, dissent, consensus — from backend, not enclave theater
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="cyber"
          size="sm"
          onClick={handleRefresh}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Refresh Council
        </Button>
      </div>
    </div>
  );
}
