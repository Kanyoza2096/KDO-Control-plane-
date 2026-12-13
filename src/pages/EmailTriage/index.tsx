import { useCallback, useEffect, useState } from 'react';
import { Mail, RefreshCw, ShieldCheck, AlertTriangle, Link2, Trash2, RotateCcw } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';

type EmailAccount = {
  id: string;
  email: string;
  display_name?: string;
  status: string;
  last_triaged_at?: string | null;
  last_cleanup_at?: string | null;
  auto_cleanup_enabled?: boolean;
  cleanup_min_age_days?: number;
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

type ReviewMessage = {
  entryId: string;
  accountId: string;
  sender: string;
  subject: string;
  date: string;
  body: string;
  bodyTruncated: boolean;
};

type CleanupAction = {
  id: string;
  account_id: string;
  gmail_message_id: string;
  sender: string;
  subject: string;
  category: string;
  confidence: number;
  reason: string;
  status: string;
  processed_at: string;
  trashed_at?: string | null;
  restored_at?: string | null;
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

function cleanupStatusClass(status: string) {
  if (status === 'trashed') return 'border-amber-400/40 text-amber-200';
  if (status === 'reconciliation_required') return 'border-red-400/40 text-red-200';
  if (status === 'restored') return 'border-emerald-400/40 text-emerald-200';
  return 'border-slate-500/40 text-slate-300';
}

export function EmailTriagePage() {
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [entries, setEntries] = useState<TriageEntry[]>([]);
  const [cleanupActions, setCleanupActions] = useState<CleanupAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const [cleanupUpdating, setCleanupUpdating] = useState<string | null>(null);
  const [manualEmptying, setManualEmptying] = useState<string | null>(null);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [reviewLoading, setReviewLoading] = useState<string | null>(null);
  const [reviewMessage, setReviewMessage] = useState<ReviewMessage | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    const results = await Promise.allSettled([
      api.request(endpoint + '/accounts'),
      api.request(endpoint + '/entries?limit=50'),
      api.request(endpoint + '/cleanup-history?limit=50'),
    ]);
    const accountResult: any = results[0].status === 'fulfilled' ? results[0].value : null;
    const entryResult: any = results[1].status === 'fulfilled' ? results[1].value : null;
    const cleanupResult: any = results[2].status === 'fulfilled' ? results[2].value : null;
    if (accountResult) setAccounts(Array.isArray(accountResult?.accounts) ? accountResult.accounts : []);
    if (entryResult) setEntries(Array.isArray(entryResult?.entries) ? entryResult.entries : []);
    if (cleanupResult) setCleanupActions(Array.isArray(cleanupResult?.actions) ? cleanupResult.actions : []);
    const failed = results.find((result) => result.status === 'rejected');
    if (failed && failed.status === 'rejected') {
      setError(failed.reason instanceof Error ? failed.reason.message : 'Some Email Triage data could not be loaded.');
    }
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

  const manualEmptyInbox = async (account: EmailAccount) => {
    const confirmed = window.confirm(
      'Move every message currently in ' + account.email + ' Inbox to Gmail Trash? This bypasses the classifier and includes important and unread messages. It does not permanently delete mail. You can restore messages from Trash while Google retains them.'
    );
    if (!confirmed) return;
    setManualEmptying(account.id);
    setError('');
    setNotice('Starting manual Inbox empty for ' + account.email + '…');
    let pageToken: string | null = null;
    let totalScanned = 0, totalTrashed = 0, totalFailed = 0, totalReconciliation = 0, totalAlreadyProcessed = 0;
    const seenTokens = new Set<string>();
    try {
      for (let page = 0; page < 1000; page += 1) {
        const url = endpoint + '/accounts/' + encodeURIComponent(account.id) + '/manual-empty-inbox' +
          (pageToken ? '?page_token=' + encodeURIComponent(pageToken) : '');
        const result: any = await api.request(url, { method: 'POST', body: JSON.stringify({}) });
        const stats = result?.stats || {};
        totalScanned += Number(stats.scanned) || 0;
        totalTrashed += Number(stats.trashed) || 0;
        totalFailed += Number(stats.failed) || 0;
        totalReconciliation += Number(stats.reconciliation_required) || 0;
        totalAlreadyProcessed += Number(stats.already_processed) || 0;
        setNotice('Manual Inbox empty in progress for ' + account.email + ': ' + totalTrashed + ' moved to Trash from ' + totalScanned + ' scanned…');
        const next = typeof stats.next_page_token === 'string' && stats.next_page_token ? stats.next_page_token : null;
        if (!stats.has_more || !next) break;
        if (seenTokens.has(next)) throw new Error('Gmail returned a repeated page cursor; stopped safely to avoid duplicate processing.');
        seenTokens.add(next);
        pageToken = next;
        if (page === 999) throw new Error('Safety limit reached. Press the button again to continue the remaining Inbox pages.');
      }
      setNotice((totalFailed > 0 || totalReconciliation > 0 ? 'Manual Inbox sweep stopped with unresolved messages for ' : 'Manual Inbox sweep finished for ') + account.email + ': ' + totalTrashed + ' moved to Trash, ' + totalAlreadyProcessed + ' already handled, ' + totalFailed + ' failed, ' + totalReconciliation + ' needing reconciliation. ' + (totalFailed > 0 || totalReconciliation > 0 ? 'The Inbox may not be empty; review cleanup history and retry after resolving these items. ' : 'The Inbox sweep reached the end. ') + 'No classifier was used.');
      await load();
    } catch (cause) {
      setError('Manual Inbox sweep stopped after ' + totalTrashed + ' messages were moved to Trash. ' + (cause instanceof Error ? cause.message : 'The operation did not complete.') + ' Refresh cleanup history before retrying.');
      await load();
    } finally {
      setManualEmptying(null);
    }
  };
  const setAutoCleanup = async (account: EmailAccount, enabled: boolean) => {
    setCleanupUpdating(account.id);
    setError('');
    setNotice('');
    try {
      await api.request(
        endpoint + '/accounts/' + encodeURIComponent(account.id) + '/cleanup-policy?enabled=' + String(enabled),
        { method: 'POST', body: JSON.stringify({}) }
      );
      setNotice(
        enabled
          ? 'Automatic cleanup enabled for ' + account.email + '. KDO will only move high-confidence old Promotions mail to Trash.'
          : 'Automatic cleanup paused for ' + account.email + '.'
      );
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The cleanup policy could not be changed.');
    } finally {
      setCleanupUpdating(null);
    }
  };

  const inspectMessage = async (entry: TriageEntry) => {
    setReviewLoading(entry.id);
    setReviewMessage(null);
    setError('');
    try {
      const result: any = await api.request(
        endpoint + '/entries/' + encodeURIComponent(entry.id) + '/message'
      );
      const message = result?.message;
      if (!message || typeof message.body !== 'string') {
        throw new Error('KDO did not return readable message content.');
      }
      setReviewMessage({
        entryId: entry.id,
        accountId: String(result.account_id || entry.account_id),
        sender: String(message.sender || entry.sender || ''),
        subject: String(message.subject || entry.subject || '(no subject)'),
        date: String(message.date || ''),
        body: message.body,
        bodyTruncated: message.body_truncated === true,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'KDO could not load this review message.');
    } finally {
      setReviewLoading(null);
    }
  };

  const restoreMessage = async (action: CleanupAction) => {
    setRestoring(action.gmail_message_id);
    setError('');
    setNotice('');
    try {
      await api.request(
        endpoint + '/accounts/' + encodeURIComponent(action.account_id) +
          '/cleanup/' + encodeURIComponent(action.gmail_message_id) + '/restore',
        { method: 'POST', body: JSON.stringify({}) }
      );
      setNotice('Message restored from Gmail Trash.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'KDO could not restore this message.');
    } finally {
      setRestoring(null);
    }
  };

  return (
    <PageContainer>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-cyan-300" />
            <h1 className="text-xl font-semibold text-slate-100">Personal Email Triage & Cleanup</h1>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-slate-400">
            Connect your Gmail accounts. KDO can continuously identify unnecessary older promotional mail
            and move only high-confidence matches to Trash under your per-account policy.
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

      <section className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-100">
          <ShieldCheck className="h-4 w-4" /> Automatic cleanup safety
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Google will ask for Gmail modify permission so KDO can move and restore messages. KDO only
          uses this access for reading, classifying and reversible Trash/Untrash operations. It does not
          send, draft, permanently delete, empty Trash or edit labels. Moving mail to Trash may not immediately
          reduce Google-reported storage; this release does not permanently delete or empty Trash. Cleanup is off for each account
          until you enable it. Scheduled cleanup uses its own conservative classifier policy. The separate
          “Empty Inbox now” button is a manual owner command: after confirmation it moves every Inbox message
          to reversible Gmail Trash without classification, including starred, important and unread mail.
          Neither mode permanently deletes messages or empties Trash.
        </p>
        <p className="mt-2 text-xs text-slate-400">
          Message text is sent to the configured KDO LLM provider when semantic classification is needed;
          the provider's own data-handling terms apply. KDO does not store message bodies in its history.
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
            <p className="text-xs text-slate-400">Each account has separate credentials, cleanup settings and history. Manual emptying is an explicit owner action and does not run the classifier.</p>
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
                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  <p>Last triaged: {readableDate(account.last_triaged_at)}</p>
                  <p>Last cleanup: {readableDate(account.last_cleanup_at)}</p>
                  <p>Minimum age: {Math.max(30, Number(account.cleanup_min_age_days) || 30)} days</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => runTriage(account)}
                    disabled={running !== null || account.status !== 'connected'}
                    className="flex-1 rounded-lg border border-cyan-400/30 px-3 py-2 text-sm text-cyan-100 disabled:opacity-40"
                  >
                    {running === account.id ? 'Classifying…' : 'Run read-only triage'}
                  </button>
                  <button
                    type="button"
                    onClick={() => manualEmptyInbox(account)}
                    disabled={manualEmptying !== null || running !== null || cleanupUpdating !== null || account.status !== "connected"}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-400/40 px-3 py-2 text-sm text-red-100 disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                    {manualEmptying === account.id ? "Emptying Inbox…" : "Empty Inbox now"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoCleanup(account, account.auto_cleanup_enabled !== true)}
                    disabled={cleanupUpdating !== null || account.status !== 'connected'}
                    className={
                      'inline-flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm disabled:opacity-40 ' +
                      (account.auto_cleanup_enabled
                        ? 'border-amber-400/40 text-amber-100'
                        : 'border-emerald-400/40 text-emerald-100')
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                    {cleanupUpdating === account.id
                      ? 'Saving…'
                      : account.auto_cleanup_enabled
                        ? 'Pause auto cleanup'
                        : 'Enable auto cleanup'}
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Automatic cleanup: {account.auto_cleanup_enabled ? 'Enabled — high-confidence messages go to Trash' : 'Off'}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-slate-100">Cleanup history</h2>
            <p className="text-xs text-slate-400">Restore any message KDO moved to Trash, while it remains there.</p>
          </div>
          <span className="text-xs text-slate-500">{cleanupActions.length} records</span>
        </div>
        {cleanupActions.length === 0 ? (
          <p className="py-5 text-center text-sm text-slate-400">No cleanup actions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Email</th>
                  <th className="py-2 pr-3 font-medium">Decision</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Processed</th>
                  <th className="py-2 font-medium">Recovery</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {cleanupActions.map((action) => (
                  <tr key={action.id} className="align-top">
                    <td className="py-3 pr-3">
                      <p className="max-w-[340px] truncate font-medium text-slate-200">{action.subject || '(no subject)'}</p>
                      <p className="mt-1 max-w-[340px] truncate text-xs text-slate-500">{action.sender}</p>
                      <p className="mt-1 max-w-[340px] truncate text-xs text-slate-600">{action.reason}</p>
                    </td>
                    <td className="py-3 pr-3">
                      <span className={'rounded-full border px-2 py-1 text-[11px] ' + categoryClass(action.category)}>{action.category}</span>
                      <p className="mt-1 text-xs text-slate-500">{Math.round((Number(action.confidence) || 0) * 100)}%</p>
                    </td>
                    <td className="py-3 pr-3">
                      <span className={'rounded-full border px-2 py-1 text-[11px] ' + cleanupStatusClass(action.status)}>{action.status}</span>
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-500">{readableDate(action.processed_at)}</td>
                    <td className="py-3">
                      {action.status === 'trashed' ? (
                        <button
                          type="button"
                          onClick={() => restoreMessage(action)}
                          disabled={restoring !== null}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 px-2 py-1 text-xs text-emerald-100 disabled:opacity-40"
                        >
                          <RotateCcw className="h-3 w-3" />
                          {restoring === action.gmail_message_id ? 'Restoring…' : 'Restore'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-slate-100">Recent classifications</h2>
            <p className="text-xs text-slate-400">Review candidates can be opened on demand; message bodies are never saved in the history table.</p>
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
                      {(entry.classification_status === 'needs_review' || entry.category === 'NEEDS_REVIEW') && (
                        <button
                          type="button"
                          onClick={() => inspectMessage(entry)}
                          disabled={reviewLoading !== null}
                          className="mt-2 rounded-lg border border-amber-400/30 px-2 py-1 text-xs text-amber-100 disabled:opacity-40"
                        >
                          {reviewLoading === entry.id ? 'Loading message…' : 'View message'}
                        </button>
                      )}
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
        {reviewMessage && (
          <div className="mt-4 rounded-lg border border-amber-400/30 bg-slate-950/70 p-4" aria-live="polite">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">Review message</p>
                <p className="mt-1 text-sm text-slate-200">{reviewMessage.subject}</p>
                <p className="mt-1 text-xs text-slate-500">{reviewMessage.sender}</p>
                {reviewMessage.date && <p className="mt-1 text-xs text-slate-500">{reviewMessage.date}</p>}
              </div>
              <button
                type="button"
                onClick={() => setReviewMessage(null)}
                className="rounded-lg border border-slate-700 px-2 py-1 text-xs text-slate-300"
              >
                Close
              </button>
            </div>
            <div className="mt-3 max-h-[420px] overflow-y-auto rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-6 text-slate-200">
                {reviewMessage.body || 'No readable text body was returned for this message.'}
              </pre>
            </div>
            {reviewMessage.bodyTruncated && (
              <p className="mt-2 text-xs text-amber-200">The displayed text is truncated to 12,000 characters.</p>
            )}
            <p className="mt-2 text-xs text-slate-500">
              Fetched live from Gmail for this review only. KDO does not save this body or change the message.
            </p>
          </div>
        )}
      </section>
    </PageContainer>
  );
}
