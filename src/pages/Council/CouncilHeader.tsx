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
  const workspaceId = useStore((s) => s.workspaceId);
  const councilMembers = useStore((s) => s.councilMembers);
  const setCouncilMembers = useStore((s) => s.setCouncilMembers);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
  });

  const handleRefresh = async () => {
    if (!workspaceId) { showToast('Select a workspace before refreshing Council data.'); return; }
    const requestedWorkspace = workspaceId;
    const [membersResult, statsResult] = await Promise.allSettled([
      api.getCouncilMembers(),
      api.getCouncilStats(),
    ]);
    if (useStore.getState().workspaceId !== requestedWorkspace) return;
    const errors: string[] = [];
    if (membersResult.status === 'fulfilled') {
      const members = membersResult.value;
      const list = Array.isArray(members) ? members : (members as any)?.members ?? (members as any)?.data?.members ?? [];
      if (Array.isArray(list)) {
        const validMembers = list.filter((m: any) => m && (m.id != null || m.member_id != null || (typeof m.name === 'string' && m.name.trim())));
        setCouncilMembers(validMembers.map((m: any) => ({
          id: String(m.id ?? m.member_id ?? m.name),
          name: String(m.name ?? m.id ?? m.member_id),
          role: String(m.role ?? m.seat ?? '—'),
          avatar: m.avatar ?? '',
          status: ['voted_approve','voted_reject','deliberating','abstained','idle','active','inactive'].includes(String(m.status)) ? m.status : 'unknown',
          reputationScore: typeof (m.reputationScore ?? m.reputation ?? m.reliability) === 'number' ? (m.reputationScore ?? m.reputation ?? m.reliability) : null,
          confidence: typeof m.confidence === 'number' ? m.confidence : null,
          latency: String(m.latency ?? m.latency_ms ?? '—'),
          comment: m.comment,
        })));
      } else errors.push('member response shape');
    } else errors.push('members');
    if (statsResult.status === 'rejected') errors.push('statistics');
    showToast(errors.length
      ? 'Council refresh partial: ' + errors.join(', ') + '. Last successful data retained where available.'
      : 'Council refreshed — ' + (councilMembers?.length || 0) + ' members · backend statistics available');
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
          Council members, recorded decisions and governance evidence — backend read models only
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
