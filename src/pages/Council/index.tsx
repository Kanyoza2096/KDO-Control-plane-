import { useEffect, useRef, useState } from 'react';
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
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ArrowRight, MessageSquareText } from 'lucide-react';

function CouncilConversationContext() {
  const handoff = useStore((state) => state.councilConversationHandoff);
  const clearHandoff = useStore((state) => state.setCouncilConversationHandoff);
  const [instruction, setInstruction] = useState('');
  useEffect(() => {
    if (!handoff?.instruction) return;
    setInstruction(handoff.instruction);
    clearHandoff(null);
  }, [handoff, clearHandoff]);
  if (!instruction) return null;
  return (
    <Card variant="glass" className="mb-4 border border-cyan-500/20 p-4 space-y-3">
      <div className="flex items-center gap-2 text-cyan-200 font-semibold"><MessageSquareText className="h-4 w-4" /> AI Chat deliberation context</div>
      <p className="text-xs text-slate-400">Context only. Assistant discussion is not a Council vote, decision, verified evidence or authorization. Review the live workspace records below. No proposal state has been changed.</p>
      <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-950/70 p-3 text-xs text-slate-300 font-sans">{instruction}</pre>
      <Button onClick={() => setInstruction('')} variant="outline" size="sm" leftIcon={<ArrowRight className="h-3.5 w-3.5" />}>Dismiss context</Button>
    </Card>
  );
}

/**
 * Council — auto-loads members + open proposal on mount.
 */
export function CouncilDecisionCenterPage() {
  const workspaceId = useStore((s) => s.workspaceId);
  const previousWorkspace = useRef(workspaceId);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const setCouncilMembers = useStore((s) => s.setCouncilMembers);
  const setActiveProposal = useStore((s) => s.setActiveProposal);
  const councilMembers = useStore((s) => s.councilMembers);
  const activeProposal = useStore((s) => s.activeProposal);

  useEffect(() => {
    let cancelled = false;
    const requestedWorkspace = workspaceId;
    if (previousWorkspace.current !== requestedWorkspace) {
      setCouncilMembers([]);
      setActiveProposal(null);
      previousWorkspace.current = requestedWorkspace;
    }
    if (!requestedWorkspace) {
      setCouncilMembers([]);
      setActiveProposal(null);
      setLoadErrors(['workspace context']);
      return () => { cancelled = true; };
    }
    setLoadErrors([]);

    const load = async () => {
      const errors: string[] = [];
      try {
        const membersRes = await api.getCouncilMembers();
        if (cancelled || useStore.getState().workspaceId !== requestedWorkspace) return;
        const list = Array.isArray(membersRes)
          ? membersRes
          : (membersRes as any)?.members || (membersRes as any)?.data?.members || (membersRes as any)?.data || [];
        const validMembers = Array.isArray(list) ? list.filter((m: any) => m && (m.id != null || m.member_id != null || (typeof m.name === 'string' && m.name.trim()))) : [];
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
      } catch {
        if (cancelled || useStore.getState().workspaceId !== requestedWorkspace) return;
        errors.push('council members');
      }

      try {
        const history = await api.getCouncilHistory();
        if (cancelled || useStore.getState().workspaceId !== requestedWorkspace) return;
        const histList = Array.isArray(history)
          ? history
          : (history as any)?.proposals ||
            (history as any)?.items ||
            (history as any)?.data?.proposals ||
            [];
        const open = Array.isArray(histList) ? histList.find((p: any) =>
          ['deliberating', 'open', 'active', 'pending'].includes(String(p.status || '').toLowerCase())
        ) : null;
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
            dissentPoints: Array.isArray(open.dissentPoints) ? open.dissentPoints : Array.isArray(open.dissent_points) ? open.dissent_points : [],
          });
        } else {
          setActiveProposal(null);
        }
      } catch {
        if (cancelled || useStore.getState().workspaceId !== requestedWorkspace) return;
        errors.push('proposal history');
      }
      if (!cancelled && useStore.getState().workspaceId === requestedWorkspace) setLoadErrors(errors);
    };

    void load();
    return () => { cancelled = true; };
  }, [workspaceId, setCouncilMembers, setActiveProposal]);

  return (
    <PageContainer className="elite-council-page">
      <CouncilConversationContext />
      <CouncilHeader />
      {loadErrors.length > 0 && <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">Some Council sources could not be refreshed ({loadErrors.join(', ')}). The last successful workspace snapshot is retained where available.</div>}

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
