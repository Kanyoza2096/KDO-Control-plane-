import { useEffect } from 'react';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { CouncilHeader } from './CouncilHeader';
import { CouncilStats } from './CouncilStats';
import { DecisionPipeline } from './DecisionPipeline';
import { CouncilMemberGrid } from './CouncilMemberGrid';
import { ConsensusMeter } from './ConsensusMeter';
import { DissentPanel } from './DissentPanel';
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
      } catch {
        /* keep existing store */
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
        if (open) {
          setActiveProposal({
            id: String(open.id ?? open.proposal_id),
            title: String(open.title ?? open.name ?? open.id),
            protocol: String(open.protocol ?? open.type ?? '—'),
            riskScore: Number(open.riskScore ?? open.risk_score ?? 0),
            costImpact: String(open.costImpact ?? open.cost ?? '—'),
            latencyDelta: String(open.latencyDelta ?? open.latency_delta ?? '—'),
            status: (open.status ?? 'deliberating') as any,
            proposedBy: String(
              open.proposedBy ?? open.proposed_by ?? open.author ?? '—'
            ),
            timeRemainingSec: Number(
              open.timeRemainingSec ?? open.time_remaining_sec ?? 0
            ),
            totalVotes: Number(open.totalVotes ?? open.total_votes ?? 0),
            approvalPercentage: Number(
              open.approvalPercentage ?? open.approval_percentage ?? 0
            ),
            dissentPoints: Array.isArray(open.dissentPoints)
              ? open.dissentPoints
              : Array.isArray(open.dissent_points)
                ? open.dissent_points
                : [],
          });
        }
      } catch {
        /* optional */
      }
    };

    // Always refresh on mount so owner sees current organism state
    void load();
    return () => {
      cancelled = true;
    };
  }, [setCouncilMembers, setActiveProposal]);

  return (
    <PageContainer>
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
