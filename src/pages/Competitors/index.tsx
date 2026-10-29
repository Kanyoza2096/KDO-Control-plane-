import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw, Search } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { CompetitorsHeader } from './CompetitorsHeader';
import { CompetitorListTable } from './CompetitorListTable';
import { ContentGapsCard } from './ContentGapsCard';
import { OpportunitiesFeed } from './OpportunitiesFeed';
import { CompetitiveAnalysisMatrix } from './CompetitiveAnalysisMatrix';
import { CompetitorItem, ContentGap, OpportunityItem } from './types';
import { api } from '../../lib/apiClient';
import { asList } from '../../components/ui/AwaitingTelemetry';

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'The backend request failed. Retry to check the source again.';
}

export function CompetitorsPage() {
  const [competitors, setCompetitors] = useState<CompetitorItem[]>([]);
  const [gaps, setGaps] = useState<ContentGap[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lastSuccessfulRefresh, setLastSuccessfulRefresh] = useState<string | null>(null);

  const loadData = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);
    const nextErrors: Record<string, string> = {};
    const requests = await Promise.allSettled([
      api.getCompetitorsList(),
      api.getCompetitorGaps(),
      api.getCompetitorOpportunities(),
    ]);

    if (requests[0].status === 'fulfilled') {
      const rows = asList(requests[0].value, ['competitors', 'items', 'data', 'results', 'records']);
      setCompetitors(rows.map((c: any, index: number) => {
        const rawShare = c.shareOfVoice ?? c.share_of_voice;
        const numericShare = rawShare === null || rawShare === undefined || rawShare === '' ? null : Number(rawShare);
        const rawThreat = String(c.threatLevel ?? c.threat_level ?? '').toLowerCase();
        return {
          id: String(c.id ?? c.competitor_id ?? `unidentified-${index}`),
          name: String(c.name ?? c.competitor ?? c.domain ?? c.id ?? 'Unnamed competitor'),
          shareOfVoice: numericShare !== null && Number.isFinite(numericShare) ? numericShare : null,
          followerGrowth: c.followerGrowth == null && c.follower_growth == null ? 'UNKNOWN' : String(c.followerGrowth ?? c.follower_growth),
          postFrequency: c.postFrequency == null && c.post_frequency == null ? 'UNKNOWN' : String(c.postFrequency ?? c.post_frequency),
          threatLevel: ['low', 'medium', 'high'].includes(rawThreat) ? rawThreat as CompetitorItem['threatLevel'] : null,
        };
      }));
    } else nextErrors.competitors = errorMessage(requests[0].reason);

    if (requests[1].status === 'fulfilled') {
      const rows = asList(requests[1].value, ['gaps', 'items', 'data', 'results', 'records']);
      setGaps(rows.map((g: any, index: number) => ({
        id: String(g.id ?? g.gap_id ?? `unidentified-gap-${index}`),
        topic: String(g.topic ?? g.title ?? 'Untitled gap'),
        competitorWeakness: g.competitorWeakness == null && g.competitor_weakness == null ? 'UNKNOWN' : String(g.competitorWeakness ?? g.competitor_weakness),
        ourOpportunity: g.ourOpportunity == null && g.our_opportunity == null ? 'UNKNOWN' : String(g.ourOpportunity ?? g.our_opportunity),
        potentialTraffic: g.potentialTraffic == null && g.potential_traffic == null ? 'UNKNOWN' : String(g.potentialTraffic ?? g.potential_traffic),
      })));
    } else nextErrors.gaps = errorMessage(requests[1].reason);

    if (requests[2].status === 'fulfilled') {
      const rows = asList(requests[2].value, ['opportunities', 'items', 'data', 'results', 'records']);
      setOpportunities(rows.map((o: any, index: number) => {
        const rawImpact = o.impactScore ?? o.impact_score;
        const parsedImpact = rawImpact === null || rawImpact === undefined || rawImpact === '' ? null : Number(rawImpact);
        const priority = String(o.priority ?? o.time_sensitivity ?? '').toLowerCase();
        const timeSensitivity = ['immediate', 'urgent'].includes(priority) ? 'immediate'
          : ['this_week', 'this week'].includes(priority) ? 'this_week'
          : ['long_term', 'long term'].includes(priority) ? 'long_term' : null;
        return {
          id: String(o.id ?? o.opportunity_id ?? `unidentified-opportunity-${index}`),
          title: String(o.title ?? o.name ?? 'Untitled opportunity'),
          description: String(o.description ?? o.summary ?? 'No description supplied by backend.'),
          impactScore: parsedImpact !== null && Number.isFinite(parsedImpact) ? parsedImpact : null,
          timeSensitivity,
        };
      }));
    } else nextErrors.opportunities = errorMessage(requests[2].reason);

    setErrors(nextErrors);
    if (requests.some((request) => request.status === 'fulfilled')) setLastSuccessfulRefresh(new Date().toISOString());
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredCompetitors = useMemo(() => competitors.filter((item) =>
    [item.name, item.followerGrowth, item.postFrequency, item.threatLevel, item.shareOfVoice]
      .some((value) => String(value ?? '').toLocaleLowerCase().includes(normalizedQuery))), [competitors, normalizedQuery]);
  const filteredGaps = useMemo(() => gaps.filter((item) =>
    [item.topic, item.competitorWeakness, item.ourOpportunity, item.potentialTraffic]
      .some((value) => String(value ?? '').toLocaleLowerCase().includes(normalizedQuery))), [gaps, normalizedQuery]);
  const filteredOpportunities = useMemo(() => opportunities.filter((item) =>
    [item.title, item.description, item.impactScore, item.timeSensitivity]
      .some((value) => String(value ?? '').toLocaleLowerCase().includes(normalizedQuery))), [opportunities, normalizedQuery]);

  return (
    <PageContainer>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <CompetitorsHeader count={competitors.length} />
          <p className="mt-1 text-xs text-slate-400" role="status">
            {loading ? 'Loading competitor intelligence from connected backend endpoints…'
              : lastSuccessfulRefresh ? `Last successful source response: ${new Date(lastSuccessfulRefresh).toLocaleString()}`
              : 'No successful source response yet.'}
          </p>
        </div>
        <button type="button" onClick={() => void loadData(true)} disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-200 hover:border-cyan-400/50 disabled:opacity-50"
          aria-label="Refresh competitor intelligence from backend">
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing…' : 'Refresh sources'}
        </button>
      </div>

      <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2.5">
        <Search size={16} className="shrink-0 text-slate-400" />
        <input value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder="Search competitors, market gaps, growth, impact, or priority…"
          className="min-w-0 flex-1 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
          aria-label="Search competitor intelligence" />
        {query && <button type="button" onClick={() => setQuery('')} className="text-xs text-cyan-300">Clear</button>}
      </label>

      {Object.entries(errors).map(([source, message]) => (
        <div key={source} role="alert" className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-950/20 p-3 text-sm text-amber-100">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div><strong className="capitalize">{source} source unavailable.</strong> {message} Existing records from other successful sources remain visible; failed sources are not replaced with sample data.</div>
        </div>
      ))}

      {!loading && !competitors.length && !gaps.length && !opportunities.length && !Object.keys(errors).length && (
        <div className="rounded-xl border border-white/10 bg-slate-950/50 p-5 text-sm text-slate-300">
          No competitor intelligence records were returned by the connected backend endpoints. Nothing has been simulated.
        </div>
      )}

      <CompetitorListTable competitors={filteredCompetitors} />
      {normalizedQuery && !filteredCompetitors.length && !filteredGaps.length && !filteredOpportunities.length && (
        <p className="text-sm text-slate-400" role="status">No loaded records match “{query}”. Clear the search to see all returned records.</p>
      )}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <ContentGapsCard gaps={filteredGaps} />
          <CompetitiveAnalysisMatrix />
        </div>
        <OpportunitiesFeed opportunities={filteredOpportunities} />
      </div>
    </PageContainer>
  );
}
