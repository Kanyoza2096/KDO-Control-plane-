import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { GitBranch, ShieldCheck, CheckCircle2, XCircle, ArrowRight, Zap } from 'lucide-react';

export function DecisionPipeline() {
  const { activeProposal, authorizeProposal, quarantineProposal } = useStore();

  const PIPELINE_STAGES = [
    { name: '1. Ingress & RFC Verification', status: 'completed', desc: 'Protocol schema validation & token budget approved' },
    { name: '2. Monte Carlo Sandbox', status: 'completed', desc: '10,000 synthetic load iterations passed with 0 crashes' },
    { name: '3. Multi-Model Deliberation', status: activeProposal.status === 'approved' ? 'completed' : 'in_progress', desc: '4 Independent autonomous AI models voting' },
    { name: '4. Hardware Enclave Signing', status: activeProposal.status === 'approved' ? 'in_progress' : 'pending', desc: 'Cryptographic signature threshold verification' },
    { name: '5. Dynamic Kernel Rollout', status: activeProposal.status === 'approved' ? 'ready' : 'pending', desc: 'eBPF hot-patch injection across 32 clusters' },
  ];

  return (
    <Card className="h-full justify-between" glow={activeProposal.status === 'approved' ? 'emerald' : 'purple'}>
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-purple-400" />
            <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
              Active Decision Pipeline
            </h2>
          </div>
          <Badge
            variant={activeProposal.status === 'approved' ? 'success' : 'purple'}
            size="md"
            liveDot
          >
            {activeProposal.id}
          </Badge>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 mb-4">
          <h3 className="text-sm font-bold text-slate-100 font-mono mb-1">
            {activeProposal.title}
          </h3>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-400 mt-2">
            <span>PROPOSED BY: <strong className="text-sky-400">{activeProposal.proposedBy}</strong></span>
            <span>PROTOCOL: <strong className="text-purple-400">{activeProposal.protocol}</strong></span>
            <span>APPROVAL: <strong className="text-emerald-400">{activeProposal.approvalPercentage}%</strong></span>
          </div>
        </div>

        {/* Pipeline Stages */}
        <div className="space-y-2.5">
          {PIPELINE_STAGES.map((stage, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 p-2.5 rounded-xl bg-[#090d16]/70 border border-slate-800/80"
            >
              <div className="mt-0.5">
                {stage.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                {stage.status === 'in_progress' && <span className="w-3.5 h-3.5 rounded-full bg-cyan-400 status-live inline-block" />}
                {stage.status === 'ready' && <Zap className="w-4 h-4 text-amber-400" />}
                {stage.status === 'pending' && <span className="w-3.5 h-3.5 rounded-full border-2 border-slate-600 inline-block" />}
              </div>
              <div className="flex-1 font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">{stage.name}</span>
                  <Badge
                    variant={
                      stage.status === 'completed'
                        ? 'success'
                        : stage.status === 'in_progress'
                        ? 'cyan'
                        : 'outline'
                    }
                    size="sm"
                  >
                    {stage.status.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{stage.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-3 mt-3 border-t border-slate-800 flex items-center justify-between gap-3">
        <div className="text-xs font-mono text-slate-400">
          Status: <strong className="text-white uppercase">{activeProposal.status}</strong>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="danger"
            onClick={quarantineProposal}
            leftIcon={<XCircle className="w-3.5 h-3.5" />}
            className="text-xs"
          >
            Emergency Veto
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={authorizeProposal}
            leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
            className="text-xs"
          >
            Authorize &amp; Deploy
          </Button>
        </div>
      </div>
    </Card>
  );
}
