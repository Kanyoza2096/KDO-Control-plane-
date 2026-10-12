// frontend/src/features/director/system/SystemPage.tsx
import { PageContainer } from '../../../components/layout/PageContainer';
import { DirectorTabs } from '../DirectorTabs';
import { useSystemSnapshot } from './useSystemSnapshot';
import { POSTURE_DOT_CLASS, POSTURE_LABEL } from '../directorPosture';

function Panel({
  question,
  conclusion,
  status,
  facts,
}: {
  question: string;
  conclusion: string;
  status: keyof typeof POSTURE_DOT_CLASS;
  facts: string[];
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/40 p-5">
      <div className="text-xs uppercase tracking-wide text-zinc-400">{question}</div>
      <div className="mt-2 flex items-center gap-2 text-lg font-medium text-zinc-100">
        <span className={`inline-block h-2 w-2 rounded-full ${POSTURE_DOT_CLASS[status]}`} />
        {conclusion}
      </div>
      {facts.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-zinc-400">
          {facts.map((f, i) => <li key={i}>{f}</li>)}
        </ul>
      )}
    </div>
  );
}

export function SystemPage() {
  const snap = useSystemSnapshot();

  const enginesHealthy = snap.engines.filter((e) => e.status === 'healthy').length;
  const enginesUnknown = snap.engines.filter((e) => e.status === 'unknown').length;
  const enginesDegraded = snap.engines.filter((e) => e.status === 'degraded' || e.status === 'critical').length;

  return (
    <PageContainer>
      <div className="elite-specialist-page elite-director-page">
        <DirectorTabs />

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Panel
            question="Director process"
            conclusion={snap.overallLabel}
            status={snap.overall}
            facts={[
              snap.version ? `Version ${snap.version}` : 'Version unknown',
              snap.uptimeHours != null
                ? `${snap.uptimeHours.toFixed(1)}h uptime`
                : 'Uptime unknown',
            ]}
          />

          <Panel
            question="Engines"
            conclusion={
              snap.engines.length === 0
                ? 'No engines observed'
                : `${enginesHealthy}/${snap.engines.length} nominal`
            }
            status={
              enginesDegraded > 0 ? 'degraded' :
              enginesUnknown > 0 ? 'unknown' : 'healthy'
            }
            facts={[
              `${enginesHealthy} healthy`,
              `${enginesUnknown} unknown`,
              `${enginesDegraded} degraded/critical`,
            ]}
          />

          <Panel
            question="Resources"
            conclusion={
              snap.memoryPercent != null
                ? `Memory ${Math.round(snap.memoryPercent)}%`
                : 'No resource evidence'
            }
            status={
              (snap.diskPercent ?? 0) > 90 ? 'critical' :
              (snap.diskPercent ?? 0) > 80 ? 'degraded' : 'healthy'
            }
            facts={[
              snap.cpuPercent != null ? `CPU ${Math.round(snap.cpuPercent)}%` : 'CPU unknown',
              snap.diskPercent != null ? `Disk ${Math.round(snap.diskPercent)}%` : 'Disk unknown',
            ]}
          />

          <Panel
            question="Freshness"
            conclusion={
              snap.observedAt
                ? `Observed ${Math.round((Date.now() - snap.observedAt) / 1000)}s ago`
                : 'Not yet observed'
            }
            status={snap.observedAt ? 'healthy' : 'unknown'}
            facts={['Read-only surface']}
          />
        </div>

        <div className="mt-8">
          <div className="text-xs uppercase tracking-wide text-zinc-400">Engine roster</div>
          <div className="mt-3 overflow-hidden rounded-lg border border-white/10">
            <table className="w-full text-sm">
              <thead className="bg-white/5 text-left text-xs uppercase tracking-wide text-zinc-400">
                <tr>
                  <th className="px-3 py-2">Engine</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {snap.engines.length === 0 && (
                  <tr>
                    <td colSpan={2} className="px-3 py-3 text-zinc-500">
                      No engines reported.
                    </td>
                  </tr>
                )}
                {snap.engines.map((e) => (
                  <tr key={e.name} className="border-t border-white/5">
                    <td className="px-3 py-2 text-zinc-200">{e.name}</td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-2 text-zinc-400">
                        <span className={`inline-block h-2 w-2 rounded-full ${POSTURE_DOT_CLASS[e.status]}`} />
                        {POSTURE_LABEL[e.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {snap.error && (
          <div className="mt-4 rounded border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
            {snap.error}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
