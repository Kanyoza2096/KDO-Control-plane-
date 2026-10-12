// frontend/src/features/director/DirectorPage.tsx
import { PageContainer } from '../../components/layout/PageContainer';
import { DirectorHeader } from './DirectorHeader';
import { DirectorTabs } from './DirectorTabs';
import { DirectorCard } from './DirectorCard';
import { useDirectorSnapshot } from './useDirectorSnapshot';

export function DirectorPage() {
  const snap = useDirectorSnapshot();

  return (
    <PageContainer>
      <div className="elite-specialist-page elite-director-page">
        <DirectorHeader
          posture={snap.overallPosture}
          version={snap.version}
          uptimeHours={snap.uptimeHours}
          observedAt={snap.observedAt}
          freshnessBudgetMs={snap.freshnessBudgetMs}
        />

        <DirectorTabs />

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <DirectorCard
            question="Is it alive?"
            conclusion={snap.system.conclusion}
            status={snap.system.status}
            facts={snap.system.facts}
            href="/director/system"
          />

          <DirectorCard
            question="What's it doing?"
            conclusion={snap.activity.conclusion}
            status={snap.activity.status}
            facts={snap.activity.facts}
            href="/director/activity"
          />

          <DirectorCard
            question="What has it learned?"
            conclusion={snap.learning.conclusion}
            status={snap.learning.status}
            facts={snap.learning.facts}
            href="/director/learning"
          />

          <DirectorCard
            question="Can I change anything?"
            conclusion={snap.capabilities.conclusion}
            status={snap.capabilities.status}
            facts={snap.capabilities.facts}
            href="/director/capabilities"
          />

          <DirectorCard
            span="full"
            question="Anything broken?"
            conclusion={snap.diagnostics.conclusion}
            status={snap.diagnostics.status}
            facts={snap.diagnostics.facts}
            href="/director/diagnostics"
          />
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

export default DirectorPage;
