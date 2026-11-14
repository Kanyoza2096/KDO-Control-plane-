import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import {
  deriveTelemetryLink,
  formatAge,
  telemetryLabel,
} from '../../lib/observability';
import { Blocks, ShieldCheck } from 'lucide-react';

/**
 * Plugins / Integrations — organs of the organism.
 * Live list from backend only; local toggle theater removed.
 */

type Organ = {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  healthy: boolean | null;
  eventsToday: number | null;
  latency: string | null;
};

function normalize(row: any, idx: number): Organ {
  const connected = Boolean(
    row.connected ?? row.enabled ?? row.active ?? row.healthy ?? row.ok ?? false
  );
  const healthy =
    typeof row.healthy === 'boolean'
      ? row.healthy
      : typeof row.ok === 'boolean'
        ? row.ok
        : null;
  return {
    id: String(row.id ?? row.name ?? row.platform ?? `org-${idx}`),
    name: String(row.name ?? row.platform ?? row.id ?? `Organ ${idx}`),
    category: String(row.category ?? row.kind ?? row.type ?? 'plugin'),
    description: String(row.description ?? row.summary ?? ''),
    connected,
    healthy,
    eventsToday:
      typeof row.eventsToday === 'number'
        ? row.eventsToday
        : typeof row.events_today === 'number'
          ? row.events_today
          : typeof row.events === 'number'
            ? row.events
            : null,
    latency:
      row.latency != null
        ? String(row.latency)
        : row.latency_ms != null
          ? `${row.latency_ms} ms`
          : null,
  };
}

const GROWTHBRIDGE_EVENT_TYPES = [
  'project.created',
  'project.updated',
  'project.deleted',
  'service.created',
  'service.updated',
  'blog.created',
  'blog.published',
  'application.created',
  'application.updated',
  'contact.submitted',
  'partnership.requested',
  'talent.profile.created',
  'testimonial.created',
  'settings.updated',
] as const;

export function IntegrationsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useStore();
  const [integrationId, setIntegrationId] = useState('growthbridge-production');
  const [appName, setAppName] = useState('GrowthBridge');
  const [environment, setEnvironment] = useState('production');
  const [baseUrl, setBaseUrl] = useState('https://growthbridgevirtual.onrender.com');
  const [websiteApiToken, setWebsiteApiToken] = useState('');
  const [eventTypes, setEventTypes] = useState<string[]>(['project.created', 'project.updated', 'service.created', 'service.updated', 'blog.created', 'blog.published', 'testimonial.created']);
  const [registering, setRegistering] = useState(false);
  const [issuingCredentialFor, setIssuingCredentialFor] = useState<string | null>(null);
  const [issuedConnectorCredential, setIssuedConnectorCredential] = useState<{
    integration_id: string; key_id: string; token: string; expires_at: string;
  } | null>(null);
  const [revokingConnectorCredential, setRevokingConnectorCredential] = useState(false);
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);
  const integrationStatus = useStore((s) => s.integrationStatus);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
    forceDemo: false,
  });

  const integQ = useBackendQuery(['integrations'], () => api.getIntegrations(), {
    refetchInterval: 20_000,
  });
  const pluginsQ = useBackendQuery(['plugins'], () => api.getPlugins(), {
    refetchInterval: 20_000,
  });
  const websiteQ = useBackendQuery(['website-integrations'], () => api.getWebsiteIntegrations(), {
    refetchInterval: 20_000,
  });

  const organs = useMemo(() => {
    const fromApi = [
      ...asList(integQ.data, ['integrations', 'items', 'data', 'services']),
      ...asList(pluginsQ.data, ['plugins', 'items', 'data']),
    ].map(normalize);

    if (fromApi.length) return fromApi;

    // Store fallback (still real observations, not seed marketing)
    if (Array.isArray(integrationStatus) && integrationStatus.length) {
      return integrationStatus.map((row: any, i: number) =>
        normalize(
          {
            id: row.id,
            name: row.platform ?? row.id,
            category: 'integration',
            healthy: row.healthy,
            connected: row.healthy,
          },
          i
        )
      );
    }
    return [] as Organ[];
  }, [integQ.data, pluginsQ.data, integrationStatus]);

  const connected = organs.filter((o) => o.connected).length;
  const loading = integQ.isLoading && pluginsQ.isLoading;
  const errored = integQ.isError && pluginsQ.isError;

  return (
    <PageContainer>
      <div className="elite-specialist-page elite-integrations-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
              <Blocks className="w-5 h-5 text-cyan-400" />
              PLUGINS / ORGANS
            </h1>
            <Badge
              variant={
                link === 'live'
                  ? 'success'
                  : link === 'stale' || link === 'degraded'
                    ? 'warning'
                    : 'default'
              }
              liveDot={link === 'live'}
            >
              {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
            </Badge>
            <Badge variant="cyan" size="sm">
              {organs.length ? `${connected} / ${organs.length} active` : '—'}
            </Badge>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Data-plane organs from backend — connect toggles are not simulated locally
          </p>
        </div>
      </div>

      {loading && (
        <div className="mt-4">
          <AwaitingTelemetry label="Loading plugins / integrations" />
        </div>
      )}
      {errored && (
        <div className="mt-4">
          <AwaitingTelemetry
            error={
              integQ.error?.message ||
              pluginsQ.error?.message ||
              'Integrations endpoints unreachable'
            }
          />
        </div>
      )}
      {!loading && !errored && organs.length === 0 && (
        <div className="mt-4">
          <AwaitingTelemetry
            label="No organs reported"
            detail="GET /integrations and /plugins returned empty"
          />
        </div>
      )}

      <Card variant="glass" className="mt-5 p-4 font-mono">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <div className="text-xs font-semibold text-cyan-300 tracking-wider">WEBSITE CONNECTOR · NEXT.JS INTEGRATIONS</div>
            <div className="text-[11px] text-slate-500 mt-1">External websites use the existing WebsiteConnector; this surface is observability, not a second executor.</div>
          </div>
          <Badge variant={websiteQ.isError ? (websiteRows.length ? 'warning' : 'error') : 'cyan'}>{websiteQ.isError ? (websiteRows.length ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : 'CANONICAL CONNECTOR'}</Badge>
        </div>
        <div className="mb-4 rounded-lg border border-cyan-500/15 bg-cyan-500/[.04] p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-200"><ShieldCheck className="h-4 w-4" /> REGISTER A WEBSITE CONNECTOR</div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">Registration is sent through the authenticated Gateway session. The backend independently enforces workspace-admin authority; this form does not elevate API tokens or grant permissions.</p>
          <form className="mt-3 space-y-3" onSubmit={async (event) => {
            event.preventDefault();
            if (!websiteApiToken.trim()) { showToast('Enter the website connector token.'); return; }
            if (!baseUrl.trim().startsWith('https://')) { showToast('Website base URL must use HTTPS.'); return; }
            setRegistering(true);
            try {
              await api.registerWebsiteIntegration({
                integration_id: integrationId.trim(),
                app_name: appName.trim(),
                environment: environment.trim(),
                base_url: baseUrl.trim().replace(/\/+$/, ''),
                publish_path: '/api/kdo/content',
                event_types: eventTypes,
                capabilities: ['CREATE_DRAFT'],
                publish_status: 'draft',
                website_api_token: websiteApiToken.trim(),
              });
              setWebsiteApiToken('');
              await queryClient.invalidateQueries({ queryKey: ['website-integrations'] });
              await websiteQ.refetch();
              showToast('Website integration registered. Confirm its status in the refreshed backend registry.');
            } catch (error: any) {
              const status = typeof error?.status === 'number' ? ' (HTTP ' + error.status + ')' : '';
              showToast('Website integration registration was rejected by the backend' + status + '. Check workspace-admin authorization and the backend response.');
            } finally {
              setRegistering(false);
            }
          }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="text-[10px] text-slate-400">Integration ID
                <input required minLength={3} maxLength={128} pattern="[a-zA-Z0-9][a-zA-Z0-9._-]*" value={integrationId} onChange={(e) => setIntegrationId(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-100" />
              </label>
              <label className="text-[10px] text-slate-400">Application name
                <input required maxLength={160} value={appName} onChange={(e) => setAppName(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-100" />
              </label>
              <label className="text-[10px] text-slate-400">Environment
                <select value={environment} onChange={(e) => setEnvironment(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-100">
                  <option value="production">Production</option>
                  <option value="staging">Staging</option>
                  <option value="development">Development</option>
                </select>
              </label>
              <label className="text-[10px] text-slate-400">Website base URL (HTTPS)
                <input required type="url" pattern="https://.*" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-100" />
              </label>
            </div>
            <label className="block text-[10px] text-slate-400">Website connector token
              <input required type="password" autoComplete="new-password" value={websiteApiToken} onChange={(e) => setWebsiteApiToken(e.target.value)} maxLength={4096} placeholder="Paste the GrowthBridge connector token" className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-100" />
            </label>
            <div>
              <div className="mb-2 text-[10px] text-slate-400">Events to send to KDO</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {GROWTHBRIDGE_EVENT_TYPES.map((eventType) => (
                  <label key={eventType} className="flex items-center gap-2 text-[10px] text-slate-300">
                    <input type="checkbox" checked={eventTypes.includes(eventType)} onChange={(e) => setEventTypes((current) => e.target.checked ? [...current, eventType] : current.filter((value) => value !== eventType))} />
                    {eventType}
                  </label>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-amber-500/15 bg-amber-500/[.04] p-2 text-[10px] leading-relaxed text-amber-200">
              Safe initial mode: CREATE_DRAFT only · publish_status=draft · no public publishing permission is granted. The token is held only in this form's transient state, sent over HTTPS, then cleared after successful registration.
            </div>
            <Button type="submit" disabled={registering || !websiteApiToken.trim()} loading={registering} variant="primary">Register website integration</Button>
          </form>
        </div>
        {issuedConnectorCredential && (
          <div className="mb-4 rounded-lg border border-emerald-500/20 bg-emerald-500/[.04] p-3">
            <div className="text-xs font-semibold text-emerald-300">ONE-TIME WEBSITE CONNECTOR CREDENTIAL</div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              This token can submit events only for {issuedConnectorCredential.integration_id}. It is not a workspace API key.
              Store it in the matching GrowthBridge deployment as KDO_WEBSITE_INTEGRATION_TOKEN. It expires {new Date(issuedConnectorCredential.expires_at).toLocaleString()}.
            </p>
            <div className="mt-2 break-all rounded border border-white/10 bg-slate-950 p-2 text-[11px] text-slate-100">{issuedConnectorCredential.token}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button type="button" variant="primary" onClick={async () => {
                try {
                  await navigator.clipboard.writeText(issuedConnectorCredential.token);
                  showToast('Connector token copied. Store it in the website secret manager.');
                } catch {
                  showToast('Clipboard access failed. Copy the token manually before closing this panel.');
                }
              }}>Copy one-time token</Button>
              <Button type="button" variant="secondary" onClick={() => setIssuedConnectorCredential(null)}>I have stored it · close</Button>
              <Button type="button" variant="danger" loading={revokingConnectorCredential} disabled={revokingConnectorCredential} onClick={async () => {
                if (!window.confirm('Immediately revoke this website connector credential? The website will no longer be able to submit events with it.')) return;
                setRevokingConnectorCredential(true);
                try {
                  await api.revokeWebsiteConnectorCredential(
                    issuedConnectorCredential.integration_id,
                    issuedConnectorCredential.key_id,
                  );
                  setIssuedConnectorCredential(null);
                  showToast('Website connector credential revoked.');
                } catch (error: any) {
                  showToast('Credential revocation failed: ' + String(error?.message ?? 'Backend rejected the request.'));
                } finally {
                  setRevokingConnectorCredential(false);
                }
              }}>Revoke credential</Button>
            </div>
            <p className="mt-2 text-[10px] text-amber-300">Closing this panel discards the only plaintext copy shown by KDO. The API Manager ledger retains metadata, never the secret.</p>
          </div>
        )}
        {websiteQ.isLoading && !websiteRows.length && <AwaitingTelemetry label="Loading website integration registry" />}
        {websiteQ.isError && !websiteRows.length && <AwaitingTelemetry error={websiteQ.error?.message || 'Website integration registry unavailable'}/>}
        {!websiteQ.isLoading && !websiteQ.isError && !websiteRows.length && <div className="text-xs text-slate-500">No Next.js website integrations registered for this workspace.</div>}
        {websiteRows.length > 0 && (
          <div>{websiteQ.isError && <div className="mb-2 text-[10px] text-amber-300">Refresh failed · retained website connector records may be stale.</div>}<div className="space-y-2">
            {websiteRows.map((item: any) => (
              <div className="text-xs text-slate-500">No Next.js website integrations registered for this workspace.</div>
            )
              <div key={String(item.integration_id)} className="rounded border border-white/5 bg-slate-950/50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm text-slate-100">{String(item.app_name ?? item.integration_id)}</div>
                    <div className="text-[10px] text-slate-500 mt-1">{String(item.integration_id)} · {String(item.environment ?? 'production')}</div>
                  </div>
                  <Badge variant={item.status === 'connected' ? 'success' : item.status === 'degraded' ? 'warning' : 'default'}>{String(item.status ?? 'unknown').toUpperCase()}</Badge>
                </div>
                <div className="mt-2 text-[10px] text-slate-400">Capabilities: {Array.isArray(item.capabilities) && item.capabilities.length ? item.capabilities.join(' · ') : 'none declared'}</div>
                <div className="mt-1 text-[10px] text-slate-500">Authority: WebsiteConnector → canonical Action Kernel · side effects remain outside this Command Center surface.</div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={websiteQ.isError || issuingCredentialFor !== null || !['configured', 'connected'].includes(String(item.status))}
                    loading={issuingCredentialFor === String(item.integration_id)}
                    onClick={async () => {
                      const id = String(item.integration_id);
                      if (!window.confirm('Issue a 90-day event-ingress credential restricted to ' + id + '? The secret will be shown once.')) return;
                      setIssuingCredentialFor(id);
                      setIssuedConnectorCredential(null);
                      try {
                        const response: any = await api.issueWebsiteConnectorCredential(id);
                        const issued = response?.credential ?? response?.data?.credential;
                        if (!issued?.token || !issued?.key_id || !issued?.expires_at) {
                          throw new Error('Backend did not return the one-time credential payload.');
                        }
                        setIssuedConnectorCredential({
                          integration_id: id,
                          key_id: String(issued.key_id),
                          token: String(issued.token),
                          expires_at: String(issued.expires_at),
                        });
                        showToast('Website connector credential issued. Copy it now; it will not be shown again.');
                      } catch (error: any) {
                        const status = typeof error?.status === 'number' ? ' (HTTP ' + error.status + ')' : '';
                        showToast('Connector credential issuance failed' + status + ': ' + String(error?.message ?? 'Backend rejected the request.'));
                      } finally {
                        setIssuingCredentialFor(null);
                      }
                    }}
                  >
                    Issue event-ingress credential
                  </Button>
                  <span className="text-[10px] text-slate-500">Human admin only · integration-scoped · 90-day expiry</span>
                </div>
              </div>
            ))}
          </div></div>
        )}
      </Card>

      {organs.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
          {organs.map((item) => (
            <Card
              key={item.id}
              variant="glass"
              className="p-4 flex flex-col justify-between space-y-3 font-mono text-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5 font-semibold uppercase">
                    {item.category}
                  </span>
                  <Badge
                    variant={
                      item.healthy === false
                        ? 'error'
                        : item.connected
                          ? 'success'
                          : 'default'
                    }
                  >
                    {item.healthy === false
                      ? 'UNHEALTHY'
                      : item.connected
                        ? 'CONNECTED'
                        : 'DISCONNECTED'}
                  </Badge>
                </div>
                <h2 className="font-bold text-sm text-slate-100">{item.name}</h2>
                {item.description && (
                  <p className="text-slate-400 text-[11px] font-sans leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
              <div className="pt-2 border-t border-white/5 flex justify-between text-[11px] text-slate-400">
                <span>
                  Events:{' '}
                  <strong className="text-slate-200">
                    {item.eventsToday != null ? item.eventsToday : '—'}
                  </strong>
                </span>
                <span>
                  Latency:{' '}
                  <strong className="text-emerald-400">
                    {item.latency ?? '—'}
                  </strong>
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
      </div>
    </PageContainer>
  );
}

export default IntegrationsPage;
