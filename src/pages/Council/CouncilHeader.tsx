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
      if (Array.isArray(list) && list.length) {
        setCouncilMembers(
          list.map((m: any) => ({
            id: String(m.id ?? m.name),
            name: String(m.name ?? m.id),
            role: String(m.role ?? m.seat ?? 'member'),
            avatar: m.avatar ?? '',
            status: m.status ?? 'deliberating',
            reputationScore: Number(m.reputationScore ?? m.reputation ?? 0),
            confidence: Number(m.confidence ?? 0),
            latency: String(m.latency ?? m.latency_ms ?? '—'),
            comment: m.comment,
          }))
        );
      }
      try {
        const history = await api.getCouncilHistory();
        const histList = Array.isArray(history)
          ? history
          : (history as any)?.items || (history as any)?.proposals || (history as any)?.data || [];
        const open = histList.find((p: any) =>
          ['deliberating', 'open', 'active', 'pending'].includes(String(p.status || '').toLowerCase())
        ) || histList[0];
        if (open) {
          setActiveProposal({
            id: String(open.id ?? open.proposal_id),
            title: String(open.title ?? open.name ?? open.id),
            protocol: String(open.protocol ?? open.type ?? '—'),
            riskScore: Number(open.riskScore ?? open.risk_score ?? 0),
            costImpact: String(open.costImpact ?? open.cost ?? '—'),
            latencyDelta: String(open.latencyDelta ?? open.latency_delta ?? '—'),
            status: (open.status ?? 'deliberating') as any,
            proposedBy: String(open.proposedBy ?? open.proposed_by ?? open.author ?? '—'),
            timeRemainingSec: Number(open.timeRemainingSec ?? open.time_remaining_sec ?? 0),
            totalVotes: Number(open.totalVotes ?? open.total_votes ?? 0),
            approvalPercentage: Number(open.approvalPercentage ?? open.approval_percentage ?? 0),
            dissentPoints: Array.isArray(open.dissentPoints)
              ? open.dissentPoints
              : Array.isArray(open.dissent_points)
                ? open.dissent_points
                : [],
          });
        }
      } catch {
        /* history optional */
      }
      showToast(
        `Council refreshed — ${list.length || 0} members` +
          (stats ? ' · stats ok' : '')
      );
    } catch (err: any) {
      showToast(`Council refresh FAILED: ${err?.message || 'backend error'}`);
    }
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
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
