import { useCallback, useEffect, useState } from 'react';
import { Mail, RefreshCw, ShieldCheck, AlertTriangle, Link2 } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';

type EmailAccount = {
  id: string;
  email: string;
  display_name?: string;
  status: string;
  last_triaged_at?: string | null;
};

type TriageEntry = {
  id: string;
  account_id: string;
  gmail_message_id: string;
  sender: string;
  subject: string;
  category: string;
  confidence: number;
  reason: string;
  classification_status: string;
  processed_at: string;
};

const endpoint = '/email-triage';

function readableDate(value?: string | null) {
  if (!value) return 'Not yet';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString();
}

function categoryClass(category: string) {
  if (category === 'URGENT') return 'border-red-400/40 text-red-200 bg-red-400/10';
  if (category === 'NEEDS_REVIEW') return 'border-amber-400/40 text-amber-200 bg-amber-400/10';
  if (category === 'REPLY_NEEDED') return 'border-sky-400/40 text-sky-200 bg-sky-400/10';
  return 'border-slate-500/40 text-slate-300 bg-slate-500/10';
}

function accountStatusClass(status: string) {
  return status === 'connected'
    ? 'border-emerald-400/30 text-emerald-200'
    : 'border-amber-400/30 text-amber-200';
}

export function EmailTriagePage() {
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [entries, setEntries] = useState<TriageEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    const results = await Promise.all([
      api.request(endpoint + '/accounts'),
      api.request(endpoint + '/entries?limit=50'),
    ]);
    const accountResult: any = results[0];
    const entryResult: any = results[1];
    setAccounts(Array.isArray(accountResult?.accounts) ? accountResult.accounts : []);
    setEntries(Array.isArray(entryResult?.entries) ? entryResult.entries : []);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    load().catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Email Triage could not load backend data.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [load]);

  const connectAccount = async () => {
    setConnecting(true);
    setError('');
    setNotice('');
    try {
      const result: any = await api.request(endpoint + '/oauth/start', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      if (!result?.authorization_url || typeof result.authorization_url !== 'string') {
        throw new Error('KDO did not return a Google authorisation URL.');
      }
      window.location.assign(result.authorization_url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not start Google account linking.');
      setConnecting(false);
    }
  };

  const runTriage = async (account: EmailAccount) => {
    setRunning(account.id);
    setError('');
    setNotice('');
    try {
      const result: any = await api.request(
        endpoint + '/accounts/' + encodeURIComponent(account.id) + '/triage',
        { method: 'POST', body: JSON.stringify({}) }
      );
      const stats = result?.stats || {};
      setNotice(
        'Read-only cycle completed for ' + account.email + ': ' +
        String(stats.classified ?? 0) + ' classified, ' +
        String(stats.needs_review ?? 0) + ' needing review, ' +
        String(stats.already_processed ?? 0) + ' already processed.'
      );
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The read-only triage cycle failed.');
    } finally {
      setRunning(null);
    }
  };

  return (
    <PageContainer>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-cyan-300" />
            <h1 className="text-xl font-semibold text-slate-100">Personal Email Triage</h1>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-slate-400">
            Connect multiple personal Gmail accounts and classify unread inbox messages with KDO.
            This initial release is manual and read-only.
          </p>
        </div>
        <button
          type="button"
          onClick={() => load().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Refresh failed.'))}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      <section className="rounded-xl border border-emerald-400/20 bg-emerald-400/[.04] p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
          <ShieldCheck className="h-4 w-4" /> Read-only safety boundary
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          KDO reads messages and stores classifications only. Message text is sent to the configured
          KDO LLM provider for classification, subject to that provider's own data-handling terms; KDO
          does not retain message bodies in triage history. It does not send, draft, archive, delete,
          mark messages as read, change labels or run automatically. Email content is untrusted input.
        </p>
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-red-400/30 bg-red-400/[.06] p-3 text-sm text-red-200">
          <AlertTriangle className="mr-2 inline h-4 w-4" />{error}
        </div>
      )}
      {notice && <div role="status" className="rounded-lg border border-slate-700 p-3 text-sm text-slate-200">{notice}</div>}

      <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-100">Connected Gmail accounts</h2>
            <p className="text-xs text-slate-400">Each account has separate credentials and triage history.</p>
          </div>
          <button
            type="button"
            onClick={connectAccount}
            disabled={connecting}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-3 py-2 text-sm font-medium text-slate-950 disabled:opacity-50"
          >
            <Link2 className="h-4 w-4" /> {connecting ? 'Opening Google…' : 'Connect Gmail account'}
          </button>
        </div>

        {loading ? (
          <p className="py-6 text-sm text-slate-400">Loading connected accounts…</p>
        ) : accounts.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
            No Gmail accounts connected yet. Connect an account to begin.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {accounts.map((account) => (
              <article key={account.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-100">{account.email}</p>
                    <p className="text-xs text-slate-400">{account.display_name || 'Gmail account'}</p>
                  </div>
                  <span className={'rounded-full border px-2 py-1 text-[11px] ' + accountStatusClass(account.status)}>
                    {account.status}
                  </span>
                </div>
                <p className="mt-3 text-xs text-slate-500">Last triaged: {readableDate(account.last_triaged_at)}</p>
                <button
                  type="button"
                  onClick={() => runTriage(account)}
                  disabled={running !== null || account.status !== 'connected'}
                  className="mt-3 w-full rounded-lg border border-cyan-400/30 px-3 py-2 text-sm text-cyan-100 disabled:opacity-40"
                >
                  {running === account.id ? 'Reading and classifying…' : 'Run read-only triage'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-slate-100">Recent classifications</h2>
            <p className="text-xs text-slate-400">Message bodies are not retained in this history.</p>
          </div>
          <span className="text-xs text-slate-500">{entries.length} records</span>
        </div>
        {entries.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">No triage records yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Email</th>
                  <th className="py-2 pr-3 font-medium">Classification</th>
                  <th className="py-2 pr-3 font-medium">Confidence</th>
                  <th className="py-2 font-medium">Processed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {entries.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="py-3 pr-3">
                      <p className="max-w-[360px] truncate font-medium text-slate-200">{entry.subject || '(no subject)'}</p>
                      <p className="mt-1 max-w-[360px] truncate text-xs text-slate-500">{entry.sender}</p>
                      <p className="mt-1 max-w-[360px] truncate text-xs text-slate-600">{entry.reason}</p>
                    </td>
                    <td className="py-3 pr-3">
                      <span className={'rounded-full border px-2 py-1 text-[11px] ' + categoryClass(entry.category)}>{entry.category}</span>
                    </td>
                    <td className="py-3 pr-3 text-slate-300">{Math.round((Number(entry.confidence) || 0) * 100)}%</td>
                    <td className="py-3 text-xs text-slate-500">{readableDate(entry.processed_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PageContainer>
  );
}
