import { useState, useEffect } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { CompetitorsHeader } from './CompetitorsHeader';
import { CompetitorListTable } from './CompetitorListTable';
import { ContentGapsCard } from './ContentGapsCard';
import { OpportunitiesFeed } from './OpportunitiesFeed';
import { CompetitiveAnalysisMatrix } from './CompetitiveAnalysisMatrix';
import { CompetitorItem, ContentGap, OpportunityItem } from './types';
import { api } from '../../lib/apiClient';
import { EnterpriseFilterBar } from '../../components/ui/EnterpriseFilterBar';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
/* __LIVE_RESOURCE_INJECTED__ */

export function CompetitorsPage() {
  const [competitors, setCompetitors] = useState<CompetitorItem[]>([]);
  const [gaps, setGaps] = useState<ContentGap[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);

  const loadData = async () => {
    try {
      const cRes = await api.getCompetitorsList();
      if (cRes?.competitors) {
        setCompetitors(
          cRes.competitors.map((c: any) => ({
            id: c.id,
            name: c.name,
            shareOfVoice: parseInt(c.shareOfVoice) || 0,
            followerGrowth: c.followerGrowth,
            postFrequency: c.postFrequency != null ? String(c.postFrequency) : '—',
            threatLevel: c.threatLevel,
          }))
        );
      }

      const gRes = await api.getCompetitorGaps();
      if (gRes?.gaps) {
        setGaps(
          gRes.gaps.map((g: any) => ({
            id: g.id,
            topic: g.topic,
            competitorWeakness: g.competitorWeakness,
            ourOpportunity: g.ourOpportunity != null ? String(g.ourOpportunity) : '—',
            potentialTraffic: g.potentialTraffic != null ? String(g.potentialTraffic) : '—',
          }))
        );
      }

      const oRes = await api.getCompetitorOpportunities();
      if (oRes?.opportunities) {
        setOpportunities(
          oRes.opportunities.map((o: any) => ({
            id: o.id,
            title: o.title,
            description: o.description,
            impactScore: typeof o.impactScore === 'number' ? o.impactScore : null,
            timeSensitivity: o.priority === 'URGENT' ? 'immediate' : 'this_week',
          }))
        );
      }
    } catch (err) {
      console.error('Error fetching competitor intel:', err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['competitors', 'live']}
        fetcher={() => api.getCompetitorsList()}
        listKeys={['competitors','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <CompetitorsHeader count={competitors.length} />

      <EnterpriseFilterBar searchPlaceholder="Filter competitor domains, share of voice, market gap analysis or opportunities..." />

      <CompetitorListTable competitors={competitors} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <ContentGapsCard gaps={gaps} />
          <CompetitiveAnalysisMatrix />
        </div>

        <div>
          <OpportunitiesFeed opportunities={opportunities} />
        </div>
      </div>
    </PageContainer>
  );
}
