import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { AIBrainHeader } from './AIBrainHeader';
import { BrainStats } from './BrainStats';
import { NeuralNetworkViz } from './NeuralNetworkViz';
import { ModelPerformance } from './ModelPerformance';
import { TrainingProgress } from './TrainingProgress';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { MessageSquareText } from 'lucide-react';

function AIBrainConversationContext() {
  const handoff = useStore((state) => state.aiBrainConversationHandoff);
  const clearHandoff = useStore((state) => state.setAIBrainConversationHandoff);
  const [instruction, setInstruction] = useState('');
  useEffect(() => {
    if (!handoff?.instruction) return;
    setInstruction(handoff.instruction);
    clearHandoff(null);
  }, [handoff, clearHandoff]);
  if (!instruction) return null;
  return (
    <Card variant="glass" className="mb-4 border border-cyan-500/20 p-4 space-y-3">
      <div className="flex items-center gap-2 text-cyan-200 font-semibold"><MessageSquareText className="h-4 w-4" /> AI Chat investigation brief</div>
      <p className="text-xs text-slate-400">Read-only context. Assistant discussion is advisory, not authoritative telemetry or verified evidence. Compare the brief with the workspace evidence shown below. No model, profile or runtime settings are changed.</p>
      <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-950/70 p-3 text-xs text-slate-300 font-sans">{instruction}</pre>
      <Button onClick={() => setInstruction('')} variant="outline" size="sm">Dismiss context</Button>
    </Card>
  );
}

export function AIBrainPage() {
  return (
    <PageContainer className="elite-ai-brain-page min-w-0 w-full overflow-x-hidden">
      <AIBrainConversationContext />
      <AIBrainHeader />

      <EnterpriseFilterBar
        showRegion={false}
        searchPlaceholder="Filter decisions, proposals, condition events or workspace AI profiles..."
        className="w-full min-w-0"
      />

      {/* Stats row */}
      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <BrainStats />
      </div>

      {/* Bento Grid */}
      <BentoGrid>
        {/* Hero: workspace mind activity and evidence */}
        <BentoItem span="hero">
          <NeuralNetworkViz />
        </BentoItem>

        {/* Workspace AI profile inventory */}
        <BentoItem span="tall-3">
          <ModelPerformance />
        </BentoItem>

        {/* Training telemetry · unavailable until backend exposure */}
        <BentoItem span="tall-3">
          <TrainingProgress />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}
