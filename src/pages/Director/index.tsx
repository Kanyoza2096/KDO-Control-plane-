import { useEffect, useState } from 'react';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { PageContainer } from '../../components/layout/PageContainer';
import { DirectorHeader } from './DirectorHeader';
import { DirectorStats } from './DirectorStats';
import { SolarSystemOrbit } from './SolarSystemOrbit';
import { SubsystemStatusGrid } from './SubsystemStatusGrid';
import { HealthMetrics } from './HealthMetrics';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { DirectorContractCoverage } from './DirectorContractCoverage';
import { DirectorControlDesk } from './DirectorControlDesk';
import { DirectorOperationalPanels } from './DirectorOperationalPanels';
import { ModuleTruthBar } from '../../components/system/ModuleTruthBar';

/** Director — auto-loads status/subsystems on mount. */
export function DirectorPage() {
  const setSubsystems = useStore((s) => s.setSubsystems);
  const setSelectedSubsystem = useStore((s) => s.setSelectedSubsystem);
  const subsystems = useStore((s) => s.subsystems);
  const [subsystemQuery, setSubsystemQuery] = useState('');
  const visibleSubsystemCount = subsystems.filter((sub) => `${sub.name} ${sub.code} ${sub.status}`.toLowerCase().includes(subsystemQuery.trim().toLowerCase())).length;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const status = await api.getDirectorStatus();
        if (cancelled) return;
        if (!status) { setSubsystems([]); setSelectedSubsystem(null); return; }
        const nodes =
          (status as any)?.subsystems ||
          (status as any)?.nodes ||
          (status as any)?.components ||
          [];
        const normalizedNodes = Array.isArray(nodes)
          ? nodes.filter((n: any) => n && (n.id != null || n.subsystem_id != null || (typeof n.name === 'string' && n.name.trim())))
          : [];
        if (normalizedNodes.length) {
          setSubsystems(
            normalizedNodes.map((n: any) => ({
              id: String(n.id ?? n.subsystem_id ?? n.name),
              name: String(n.name ?? n.id ?? n.subsystem_id),
              code: String(n.code ?? n.kind ?? n.type ?? 'UNKNOWN'),
              orbitRadius: typeof n.orbitRadius === 'number' ? n.orbitRadius : null,
              speed: typeof n.speed === 'number' ? n.speed : null,
              status: (n.status ?? 'unknown') as any,
              loadPercentage:
                typeof n.loadPercentage === 'number'
                  ? n.loadPercentage
                  : typeof n.load === 'number'
                    ? n.load
                    : null,
              temperatureC:
                typeof n.temperatureC === 'number'
                  ? n.temperatureC
                  : typeof n.temp === 'number'
                    ? n.temp
                    : null,
              connections:
                typeof n.connections === 'number' ? n.connections : null,
              health: typeof n.health === 'number' ? n.health : null,
              latencyMs:
                typeof n.latencyMs === 'number'
                  ? n.latencyMs
                  : typeof n.latency_ms === 'number'
                    ? n.latency_ms
                    : null,
            }))
          );
        } else {
          setSubsystems([]);
          setSelectedSubsystem(null);
        }
      } catch {
        if (!cancelled) { setSubsystems([]); setSelectedSubsystem(null); }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [setSubsystems, setSelectedSubsystem]);

  return (
    <PageContainer>
      <div className="elite-specialist-page elite-director-page">
      <DirectorHeader />
      <ModuleTruthBar source="Director control plane" detail="Executive status and subsystem telemetry are read from the dedicated Director endpoints; unavailable signals remain unknown rather than being inferred." />
      <div className="elite-page-filter-row">
        <input value={subsystemQuery} onChange={(event) => setSubsystemQuery(event.target.value)} placeholder="Search subsystems by name, type or status…" aria-label="Search Director subsystems" />
        <span>{visibleSubsystemCount} / {subsystems.length} subsystems visible</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DirectorStats />
      </div>
      <DirectorContractCoverage />
      <DirectorControlDesk />
      <DirectorOperationalPanels />
      <BentoGrid>
        <BentoItem span="hero">
          <SolarSystemOrbit filterQuery={subsystemQuery} />
        </BentoItem>
        <BentoItem span="tall-3">
          <SubsystemStatusGrid filterQuery={subsystemQuery} />
        </BentoItem>
        <BentoItem span="tall-3">
          <HealthMetrics />
        </BentoItem>
      </BentoGrid>
      </div>
    </PageContainer>
  );
}

export default DirectorPage;
