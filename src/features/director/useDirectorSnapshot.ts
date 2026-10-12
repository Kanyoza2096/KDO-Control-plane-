// frontend/src/features/director/useDirectorSnapshot.ts
import { useEffect, useState } from 'react';
import { api } from '../../lib/apiClient';
import type { Posture } from './directorPosture';

export type DirectorCardData = {
  status: Posture;
  conclusion: string;
  facts: string[];
};

export type DirectorSnapshot = {
  overallPosture: Posture;
  version: string | null;
  uptimeHours: number | null;
  observedAt: number | null;
  freshnessBudgetMs: number;

  system: DirectorCardData;
  activity: DirectorCardData;
  learning: DirectorCardData;
  capabilities: DirectorCardData;
  diagnostics: DirectorCardData;

  loading: boolean;
  error: string | null;
};

const EMPTY_CARD: DirectorCardData = {
  status: 'unknown',
  conclusion: 'No evidence yet',
  facts: [],
};

const EMPTY_SNAPSHOT: DirectorSnapshot = {
  overallPosture: 'unknown',
  version: null,
  uptimeHours: null,
  observedAt: null,
  freshnessBudgetMs: 60_000,
  system: EMPTY_CARD,
  activity: EMPTY_CARD,
  learning: EMPTY_CARD,
  capabilities: EMPTY_CARD,
  diagnostics: EMPTY_CARD,
  loading: true,
  error: null,
};

export function useDirectorSnapshot(refreshMs = 30_000): DirectorSnapshot {
  const [snap, setSnap] = useState<DirectorSnapshot>(EMPTY_SNAPSHOT);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const [health, meta, decisions, contexts, caps, diag] = await Promise.all([
        api.getDirectorHealth?.().catch(() => null),
        api.getDirectorMetaStatus?.().catch(() => null),
        api.getDirectorDecisions?.().catch(() => null),
        api.getDirectorLearningContexts?.().catch(() => null),
        api.getDirectorCapabilities?.().catch(() => null),
        api.getDirectorDiagnostics?.().catch(() => null),
      ]);

      if (cancelled) return;

      const observedAt = Date.now();

      // ── System — from /meta/status ────────────────────────────────
      const metaStatus = meta?.status ?? null;
      const engineCount: number = metaStatus?.engine_count ?? 0;
      const overall: string | null = metaStatus?.overall ?? null;

      const systemStatus: Posture =
        overall === 'nominal' ? 'healthy'
        : overall ? 'degraded'
        : 'unknown';

      const systemFacts: string[] = [];
      if (engineCount > 0) systemFacts.push(`${engineCount} engines tracked`);
      if (metaStatus?.resources?.memory_percent != null) {
        systemFacts.push(`Memory ${Math.round(metaStatus.resources.memory_percent)}%`);
      }
      if (metaStatus?.resources?.disk_percent != null && metaStatus.resources.disk_percent > 80) {
        systemFacts.push(`Disk ${Math.round(metaStatus.resources.disk_percent)}% — high`);
      }

      const system: DirectorCardData = {
        status: systemStatus,
        conclusion:
          overall === 'nominal' ? 'All systems nominal'
          : overall ? `Status: ${overall}`
          : 'No meta status observed',
        facts: systemFacts.length ? systemFacts : ['No subsystem evidence'],
      };

      // ── Activity — from /decisions ────────────────────────────────
      const decisionList: any[] = Array.isArray(decisions) ? decisions : [];
      const oneHourAgo = observedAt - 60 * 60 * 1000;
      const recent = decisionList.filter(
        (d) => d?.timestamp && new Date(d.timestamp).getTime() >= oneHourAgo,
      );
      const failed = recent.filter((d) => d?.outcome === 'failed').length;
      const executed = recent.filter(
        (d) => d?.outcome == null && typeof d?.decision === 'string' && d.decision.startsWith('Executed'),
      ).length;

      const activityStatus: Posture =
        recent.length === 0 ? 'idle'
        : failed > 0 ? 'degraded'
        : 'healthy';

      const activity: DirectorCardData = {
        status: activityStatus,
        conclusion:
          recent.length === 0 ? 'No decisions in the last hour'
          : `${recent.length} decision${recent.length === 1 ? '' : 's'} in the last hour`,
        facts: recent.length === 0
          ? ['Director is idle']
          : [`${executed} executed · ${failed} failed`],
      };

      // ── Learning — from /learning/contexts ────────────────────────
      const contextMap = contexts?.contexts ?? {};
      const contextList: any[] = Object.values(contextMap);
      const trusted = contextList.filter((c) => c?.verdict === 'trust').length;
      const skipped = contextList.filter((c) => c?.verdict === 'skip').length;
      const escalate = contextList.filter((c) => c?.verdict === 'escalate').length;

      const learningStatus: Posture =
        contextList.length === 0 ? 'unknown'
        : escalate > 0 ? 'degraded'
        : skipped > 0 ? 'degraded'
        : trusted > 0 ? 'healthy'
        : 'idle';

      const learning: DirectorCardData = {
        status: learningStatus,
        conclusion:
          contextList.length === 0 ? 'No learning evidence yet'
          : `${trusted} trusted · ${skipped} skipped`,
        facts: contextList.length === 0
          ? ['Director has not learned any contexts yet']
          : escalate > 0
            ? [`${escalate} context${escalate === 1 ? '' : 's'} need escalation`]
            : ['No escalations'],
      };

      // ── Capabilities — from /capabilities ─────────────────────────
      const capMap = caps?.capabilities ?? {};
      const capList: any[] = Object.values(capMap);
      const auto = capList.filter((c) => c?.authority === 'auto').length;
      const suggest = capList.filter((c) => c?.authority === 'suggest').length;

      const capabilities: DirectorCardData = {
        status: capList.length === 0 ? 'unknown' : 'healthy',
        conclusion:
          capList.length === 0 ? 'No capabilities observed'
          : `${capList.length} capabilit${capList.length === 1 ? 'y' : 'ies'}`,
        facts: capList.length === 0
          ? ['Capability registry is empty']
          : [`${auto} auto · ${suggest} suggest`],
      };

      // ── Diagnostics — from /diagnostics ───────────────────────────
      const rootCause = diag?.root_cause ?? null;
      const recoveryPlans: any[] = diag?.recovery_plans ?? [];
      const cascading: any[] = diag?.cascading_predictions ?? [];

      const diagnosticsStatus: Posture =
        rootCause ? 'critical'
        : cascading.length > 0 ? 'degraded'
        : 'healthy';

      const diagnostics: DirectorCardData = {
        status: diagnosticsStatus,
        conclusion:
          rootCause ? 'Active root cause identified'
          : 'No issues identified',
        facts: [
          `${recoveryPlans.length} recovery plan${recoveryPlans.length === 1 ? '' : 's'}`,
          `${cascading.length} cascading prediction${cascading.length === 1 ? '' : 's'}`,
        ],
      };

      // ── Overall posture — composed ────────────────────────────────
      const cards = [system, activity, learning, capabilities, diagnostics];
      const overallPosture: Posture =
        cards.some((c) => c.status === 'critical') ? 'critical'
        : cards.some((c) => c.status === 'degraded') ? 'degraded'
        : cards.every((c) => c.status === 'unknown') ? 'unknown'
        : cards.some((c) => c.status === 'healthy') ? 'healthy'
        : 'idle';

      setSnap({
        overallPosture,
        version: health?.version ?? metaStatus?.version ?? null,
        uptimeHours: metaStatus?.uptime_hours ?? null,
        observedAt,
        freshnessBudgetMs: 60_000,
        system,
        activity,
        learning,
        capabilities,
        diagnostics,
        loading: false,
        error: null,
      });
    };

    void load();
    const timer = setInterval(load, refreshMs);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [refreshMs]);

  return snap;
}
