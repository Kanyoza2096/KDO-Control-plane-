import { useEffect, useState } from 'react';
import { api } from '../../lib/apiClient';
import type { Posture } from './directorPosture';

export type DirectorCardData = { status: Posture; conclusion: string; facts: string[] };
export type DirectorSnapshot = {
  overallPosture: Posture; version: string | null; uptimeHours: number | null;
  observedAt: number | null; freshnessBudgetMs: number;
  system: DirectorCardData; activity: DirectorCardData; learning: DirectorCardData;
  capabilities: DirectorCardData; diagnostics: DirectorCardData; loading: boolean; error: string | null;
};

const EMPTY_CARD: DirectorCardData = { status: 'unknown', conclusion: 'No evidence yet', facts: ['No authoritative observation available'] };
const EMPTY: DirectorSnapshot = {
  overallPosture: 'unknown', version: null, uptimeHours: null, observedAt: null,
  freshnessBudgetMs: 60_000, system: EMPTY_CARD, activity: EMPTY_CARD, learning: EMPTY_CARD,
  capabilities: EMPTY_CARD, diagnostics: EMPTY_CARD, loading: true, error: null,
};
const apiAny = api as any;

function parseSourceTimestamp(value: unknown): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const parsed = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(parsed)) return null;
  // Epoch seconds are common in event payloads; convert only values in that range.
  const millis = parsed > 0 && parsed < 100_000_000_000 ? parsed * 1000 : parsed;
  return Number.isFinite(millis) ? millis : null;
}
function sourceTimestamp(payload: any): number | null {
  const candidates = [payload?.observed_at, payload?.observedAt, payload?.generated_at, payload?.generatedAt, payload?.updated_at, payload?.updatedAt, payload?.timestamp, payload?.meta?.observed_at, payload?.meta?.observedAt];
  for (const value of candidates) { const parsed = parseSourceTimestamp(value); if (parsed !== null) return parsed; }
  return null;
}
function rowsFrom(payload: any, keys: string[]): any[] | null {
  if (Array.isArray(payload)) return payload;
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
    if (Array.isArray(payload?.data?.[key])) return payload.data[key];
  }
  return null;
}
function objectValues(payload: any, key: string): any[] | null {
  const value = payload?.[key] ?? payload?.data?.[key];
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') return Object.values(value);
  return null;
}

/** Director posture is derived only from successfully returned source evidence. */
export function useDirectorSnapshot(refreshMs = 30_000): DirectorSnapshot {
  const [snap, setSnap] = useState<DirectorSnapshot>(EMPTY);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const results = await Promise.all([
        apiAny.getDirectorHealth?.().catch?.(() => null) ?? Promise.resolve(null),
        apiAny.getDirectorMetaStatus?.().catch?.(() => null) ?? Promise.resolve(null),
        apiAny.getDirectorDecisions?.().catch?.(() => null) ?? Promise.resolve(null),
        apiAny.getDirectorLearningContexts?.().catch?.(() => null) ?? Promise.resolve(null),
        apiAny.getDirectorCapabilities?.().catch?.(() => null) ?? Promise.resolve(null),
        apiAny.getDirectorDiagnostics?.().catch?.(() => null) ?? Promise.resolve(null),
      ]);
      if (cancelled) return;
      const [health, meta, decisions, contexts, caps, diag] = results;
      const metaStatus = meta?.status ?? meta?.data?.status ?? null;
      const engineCount = typeof metaStatus?.engine_count === 'number' ? metaStatus.engine_count : null;
      const overall = typeof metaStatus?.overall === 'string' ? metaStatus.overall.toLowerCase() : null;
      const systemStatus: Posture = ['nominal', 'healthy', 'ok', 'running'].includes(overall ?? '') ? 'healthy' : ['degraded', 'warning'].includes(overall ?? '') ? 'degraded' : ['critical', 'failed', 'down'].includes(overall ?? '') ? 'critical' : 'unknown';
      const systemFacts: string[] = [];
      if (engineCount !== null) systemFacts.push(`${engineCount} engines tracked`);
      const resources = metaStatus?.resources;
      if (typeof resources?.memory_percent === 'number') systemFacts.push(`Memory ${Math.round(resources.memory_percent)}%`);
      if (typeof resources?.disk_percent === 'number' && resources.disk_percent > 80) systemFacts.push(`Disk ${Math.round(resources.disk_percent)}% — high`);
      const system: DirectorCardData = { status: systemStatus, conclusion: overall ? `Status: ${overall}` : 'No meta status observed', facts: systemFacts.length ? systemFacts : ['No subsystem evidence'] };

      const decisionList = rowsFrom(decisions, ['decisions', 'items', 'results']);
      const now = Date.now();
      const recent = (decisionList ?? []).filter((d) => {
        const ts = parseSourceTimestamp(d?.timestamp ?? d?.created_at ?? d?.createdAt ?? d?.observed_at);
        return ts !== null && ts <= now && ts >= now - 60 * 60 * 1000;
      });
      const failed = recent.filter((d) => String(d?.outcome ?? d?.status ?? '').toLowerCase() === 'failed').length;
      const executed = recent.filter((d) => String(d?.outcome ?? '').toLowerCase() === 'executed' || (typeof d?.decision === 'string' && d.decision.startsWith('Executed'))).length;
      const activityStatus: Posture = decisionList === null ? 'unknown' : recent.length === 0 ? 'idle' : failed > 0 ? 'degraded' : 'healthy';
      const activity: DirectorCardData = decisionList === null
        ? { status: 'unknown', conclusion: 'Decision feed unavailable or payload shape unrecognized', facts: ['Activity cannot be inferred from a missing feed'] }
        : { status: activityStatus, conclusion: recent.length === 0 ? 'No timestamped decisions in the last hour' : `${recent.length} decision${recent.length === 1 ? '' : 's'} in the last hour`, facts: recent.length ? [`${executed} executed · ${failed} failed`] : ['No qualifying recent decision records'] };

      const contextList = objectValues(contexts, 'contexts');
      const trusted = (contextList ?? []).filter((c) => c?.verdict === 'trust').length;
      const skipped = (contextList ?? []).filter((c) => c?.verdict === 'skip').length;
      const escalate = (contextList ?? []).filter((c) => c?.verdict === 'escalate').length;
      const learningStatus: Posture = contextList === null ? 'unknown' : contextList.length === 0 ? 'idle' : escalate > 0 || skipped > 0 ? 'degraded' : trusted > 0 ? 'healthy' : 'unknown';
      const learning: DirectorCardData = contextList === null
        ? { status: 'unknown', conclusion: 'Learning feed unavailable or payload shape unrecognized', facts: ['No learning state inferred'] }
        : { status: learningStatus, conclusion: contextList.length === 0 ? 'No learning contexts reported' : `${trusted} trusted · ${skipped} skipped`, facts: contextList.length === 0 ? ['No context records returned'] : escalate > 0 ? [`${escalate} context${escalate === 1 ? '' : 's'} need escalation`] : ['Counts reflect returned context records'] };

      const capList = objectValues(caps, 'capabilities');
      const auto = (capList ?? []).filter((c) => c?.authority === 'auto').length;
      const suggest = (capList ?? []).filter((c) => c?.authority === 'suggest').length;
      const capabilities: DirectorCardData = capList === null
        ? { status: 'unknown', conclusion: 'Capability registry unavailable or payload shape unrecognized', facts: ['No capability state inferred'] }
        : { status: capList.length ? 'healthy' : 'idle', conclusion: capList.length ? `${capList.length} capabilities reported` : 'No capabilities reported', facts: capList.length ? [`${auto} auto · ${suggest} suggest`] : ['Backend returned an empty capability collection'] };

      const rootCause = diag?.root_cause ?? diag?.rootCause ?? diag?.data?.root_cause ?? null;
      const recoveryPlans = rowsFrom(diag, ['recovery_plans', 'recoveryPlans']) ?? (Array.isArray(diag?.data?.recovery_plans) ? diag.data.recovery_plans : null);
      const cascading = rowsFrom(diag, ['cascading_predictions', 'cascadingPredictions']) ?? (Array.isArray(diag?.data?.cascading_predictions) ? diag.data.cascading_predictions : null);
      const diagnostics: DirectorCardData = !diag
        ? { status: 'unknown', conclusion: 'Diagnostics unavailable', facts: ['Absence of diagnostics is not proof that no issues exist'] }
        : { status: rootCause ? 'critical' : ((cascading?.length ?? 0) > 0 ? 'degraded' : 'unknown'), conclusion: rootCause ? 'Active root cause reported by backend' : (cascading !== null ? 'No cascading predictions in returned collection' : 'Diagnostics payload is incomplete'), facts: [`${recoveryPlans?.length ?? 'UNKNOWN'} recovery plans`, `${cascading?.length ?? 'UNKNOWN'} cascading predictions`] };

      const timestamps = results.map(sourceTimestamp).filter((v): v is number => v !== null);
      const observedAt = timestamps.length ? Math.max(...timestamps) : null;
      const successfulSources = results.filter((v) => v !== null).length;
      const postures: Posture[] = [system.status, activity.status, learning.status, capabilities.status, diagnostics.status];
      const overallPosture: Posture = postures.includes('critical') ? 'critical' : postures.includes('degraded') ? 'degraded' : postures.includes('unknown') ? 'unknown' : postures.includes('healthy') ? 'healthy' : 'idle';
      setSnap({ overallPosture, version: health?.version ?? health?.data?.version ?? metaStatus?.version ?? null, uptimeHours: typeof metaStatus?.uptime_hours === 'number' ? metaStatus.uptime_hours : null, observedAt, freshnessBudgetMs: 60_000, system, activity, learning, capabilities, diagnostics, loading: false, error: successfulSources === 0 ? 'All Director evidence sources are unavailable or returned no payload.' : null });
    };
    void load();
    const timer = setInterval(() => { void load(); }, refreshMs);
    return () => { cancelled = true; clearInterval(timer); };
  }, [refreshMs]);
  return snap;
}
