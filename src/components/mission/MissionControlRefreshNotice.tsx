import type { MissionControlRefreshFailureView } from '../../lib/missionControlFailure';

/** Retained Mission Control data stays visible but is explicitly marked stale. */
export function MissionControlRefreshNotice({ view }: { view: MissionControlRefreshFailureView }) {
  if (!view.showStale) return null;

  return (
    <div
      role="status"
      data-failure-category={view.failure.category}
      data-failure-connectivity={String(view.failure.connectivity)}
      className="rounded-lg border border-amber-500/20 bg-amber-500/[.06] px-3 py-2 text-[10px] leading-relaxed text-amber-100/80"
    >
      <div className="font-semibold uppercase tracking-[.12em]">{view.badge}</div>
      <div className="mt-1">{view.banner}</div>
      <div className="mt-1 text-amber-100/60">{view.failure.message}</div>
      <div className="mt-1 text-[9px] uppercase tracking-[.12em] text-amber-100/50">
        {view.failure.categoryLabel} · {view.failure.status == null ? 'no HTTP status' : `HTTP ${view.failure.status}`} · {view.failure.connectivity ? 'connectivity failure' : 'authorization/context failure'}
      </div>
    </div>
  );
}
