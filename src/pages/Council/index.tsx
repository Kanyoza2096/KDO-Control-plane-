import { useEffect } from 'react';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { CouncilHeader } from './CouncilHeader';
import { CouncilStats } from './CouncilStats';
import { DecisionPipeline } from './DecisionPipeline';
import { CouncilMemberGrid } from './CouncilMemberGrid';
import { ConsensusMeter } from './ConsensusMeter';
import { DissentPanel } from './DissentPanel';
import { CouncilDecisionHistory } from './CouncilDecisionHistory';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';

/**
 * Council — auto-loads members + open proposal on mount.
 */
export function CouncilDecisionCenterPage() {
  const setCouncilMembers = useStore((s) => s.setCouncilMembers);
  const setActiveProposal = useStore((s) => s.setActiveProposal);
  const councilMembers = useStore((s) => s.councilMembers);
  const activeProposal = useStore((s) => s.activeProposal);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const membersRes = await api.getCouncilMembers();
        if (cancelled) return;
        const list = Array.isArray(membersRes)
          ? membersRes
          : (membersRes as any)?.members || (membersRes as any)?.data || [];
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
      } catch {
        // Do not present a previous snapshot as current after a failed refresh.
        setCouncilMembers([]);
      }

      try {
        const history = await api.getCouncilHistory();
        if (cancelled) return;
        const histList = Array.isArray(history)
          ? history
          : (history as any)?.items ||
            (history as any)?.proposals ||
            (history as any)?.data ||
            [];
        const open =
          histList.find((p: any) =>
            ['deliberating', 'open', 'active', 'pending'].includes(
              String(p.status || '').toLowerCase()
            )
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
            proposedBy: String(
              open.proposedBy ?? open.proposed_by ?? open.author ?? '—'
            ),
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
    };

    // Always refresh on mount so owner sees current organism state
    void load();
    return () => {
      cancelled = true;
    };
  }, [setCouncilMembers, setActiveProposal]);

  return (
    <PageContainer className="elite-council-page">
      <CouncilHeader />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CouncilStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <DecisionPipeline />
        </BentoItem>
        <BentoItem span="tall-3">
          <CouncilMemberGrid />
        </BentoItem>
        <BentoItem span="tall-3">
          <ConsensusMeter />
        </BentoItem>
        <BentoItem span="wide-2">
          <DissentPanel />
        </BentoItem>
        <BentoItem span="wide-2">
          <CouncilDecisionHistory />
        </BentoItem>
      </BentoGrid>

      {/* Quiet mount status for operators */}
      <p className="mt-2 text-[10px] font-mono text-slate-600">
        Mount load: {councilMembers.length} members
        {activeProposal ? ` · proposal ${activeProposal.id}` : ' · no open proposal'}
      </p>
    </PageContainer>
  );
}

export default CouncilDecisionCenterPage;
