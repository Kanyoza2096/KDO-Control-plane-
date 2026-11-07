import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { MetaEngineHeader } from './MetaEngineHeader';
import { EngineStats } from './EngineStats';
import { OrchestrationTopology } from './OrchestrationTopology';
import { BottleneckDetection } from './BottleneckDetection';
import { ResourceHeatmap } from './ResourceHeatmap';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { MetaIncidentDesk } from './MetaIncidentDesk';
import { ModuleTruthBar } from '../../components/system/ModuleTruthBar';

export function MetaEnginePage() {
  return (
    <div className="kdo-phase7-meta-engine">
    <PageContainer>
      <MetaEngineHeader />
      <ModuleTruthBar source="Meta operating plane" detail="Engine, dependency, diagnosis and incident views are projections of backend telemetry. No synthetic engine health is created when telemetry is unavailable." />

      <EnterpriseFilterBar searchPlaceholder="Filter engines, bottlenecks, diagnoses…" />

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <EngineStats />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <MetaIncidentDesk />
        <div className="rounded-xl border border-white/5 bg-slate-950/30 p-4 font-mono">
          <div className="text-sm font-bold text-slate-100 uppercase">Meta operating contract</div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-slate-500">status</span><div className="text-slate-200">/meta/status</div></div>
            <div><span className="text-slate-500">engines</span><div className="text-slate-200">/meta/engines</div></div>
            <div><span className="text-slate-500">dependencies</span><div className="text-slate-200">/meta/dependency-graph</div></div>
            <div><span className="text-slate-500">diagnosis</span><div className="text-slate-200">/meta/diagnoses</div></div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">Visuals are projections of authoritative responses. Missing telemetry is rendered as an explicit unavailable state.</p>
        </div>
      </div>

      {/* Bento Grid */}
      <BentoGrid>
        {/* Hero: Orchestration Topology */}
        <BentoItem span="hero">
          <OrchestrationTopology />
        </BentoItem>

        {/* Bottleneck latency chart */}
        <BentoItem span="tall-3">
          <BottleneckDetection />
        </BentoItem>

        {/* 24-Core Heatmap */}
        <BentoItem span="tall-3">
          <ResourceHeatmap />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
    </div>
  );
}

