import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useStore } from '../../store/useStore';
import {
  PUBLISH_HANDOFF_REASON_MAX,
  PUBLISH_HANDOFF_REASON_MIN,
  PUBLISH_HANDOFF_ROUTE,
  PUBLISH_HANDOFF_SCOPE,
  grantDirectorPublishHandoff,
  normalizePublishHandoffReason,
  type PublishHandoffGrantOutcome,
} from '../../lib/directorPublishHandoff';

export function PublishHandoffConfirmation({
  reason,
  onReasonChange,
  onConfirm,
  onCancel,
  busy,
  reasonValid,
  workspaceId,
}: {
  reason: string;
  onReasonChange: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  busy: boolean;
  reasonValid: boolean;
  workspaceId: string;
}) {
  return (
    <div role="alertdialog" aria-modal="true" aria-label="Confirm Director publish-handoff grant" className="mt-3 rounded-xl border border-fuchsia-400/25 bg-slate-900 p-3">
      <div className="text-xs font-semibold text-slate-100">Confirm Director publish-handoff grant</div>
      <div className="mt-2 space-y-1 text-[10px] leading-relaxed text-slate-400">
        <p>Exact scope added: <code className="text-fuchsia-100">{PUBLISH_HANDOFF_SCOPE}</code> on the existing workspace Director identity.</p>
        <p>Limit: one mission-bound Action Kernel handoff route, <code>{PUBLISH_HANDOFF_ROUTE}</code>. No other route accepts this scope.</p>
        <p>This action grants no unrestricted execution. It does not start a mission, schedule, publish or real post. Nothing is published by granting this authority.</p>
        <p>Existing scopes are validated server-side and the grant is written with an audit event. No key or session is created or replaced.</p>
      </div>
      <label className="mt-3 block text-[10px] text-slate-300">
        Audited reason for the authority grant
        <input
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
          minLength={PUBLISH_HANDOFF_REASON_MIN}
          maxLength={PUBLISH_HANDOFF_REASON_MAX}
          disabled={busy}
          className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-fuchsia-400/40 disabled:opacity-50"
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy || !reasonValid || !workspaceId}
          className="inline-flex items-center gap-2 rounded-lg bg-fuchsia-500/15 px-3 py-2 text-xs font-semibold text-fuchsia-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <ShieldCheck className="h-3.5 w-3.5"/>}
          {busy ? 'Requesting grant…' : 'Confirm grant'}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 disabled:opacity-40">Cancel</button>
      </div>
      <div className="mt-2 text-[9px] text-slate-500">The backend derives the Director identity from the verified session; this panel never sends a token, agent ID or workspace override.</div>
    </div>
  );
}

export function PublishHandoffAuthorityView({
  workspaceId,
  isOwner,
  sessionActive,
}: {
  workspaceId: string;
  isOwner: boolean;
  sessionActive: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState(
    'Authorize only the single mission-bound Action Kernel publish handoff for the existing workspace Director identity.',
  );
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<PublishHandoffGrantOutcome | null>(null);

  const reasonValid = normalizePublishHandoffReason(reason) !== null;
  const alreadySettled = outcome?.state === 'granted' || outcome?.state === 'already_declared';

  const submit = async () => {
    if (!isOwner || !sessionActive || !workspaceId || busy || alreadySettled || !reasonValid) return;
    setBusy(true);
    setOutcome(null);
    const result = await grantDirectorPublishHandoff({ reason, workspaceId });
    setOutcome(result);
    setBusy(false);
    if (result.state === 'granted') setConfirming(false);
  };

  return (
    <div className="mt-4 rounded-xl border border-fuchsia-400/20 bg-fuchsia-500/[.025] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-fuchsia-200/80">Director publish-handoff authority</div>
          <div className="mt-1 text-xs font-semibold text-slate-100">Grant the production Director its narrow handoff scope</div>
          <p className="mt-1 max-w-3xl text-[10px] leading-relaxed text-slate-400">
            Owner-only and audit-recorded. Adds only <code>{PUBLISH_HANDOFF_SCOPE}</code> to the existing workspace Director identity, limited by backend route policy to <code>{PUBLISH_HANDOFF_ROUTE}</code>. It grants no unrestricted execution, no mission or schedule creation and no permission to publish a real post.
          </p>
        </div>
        <span className="rounded-full border border-fuchsia-400/20 px-2 py-1 text-[9px] text-fuchsia-200">SINGLE ROUTE · NO PUBLISH</span>
      </div>

      {!isOwner && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[.04] p-3 text-[10px] leading-relaxed text-amber-100">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0"/>
          Owner role required to grant Director publish-handoff authority. The backend revalidates the signed human workspace identity and rejects non-owner/admin sessions.
        </div>
      )}

      {isOwner && !sessionActive && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[.04] p-3 text-[10px] leading-relaxed text-amber-100">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0"/>
          The workspace session is not currently active. Sign in again before granting authority; no request is sent from an unauthenticated session.
        </div>
      )}

      {isOwner && sessionActive && !confirming && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[9px] text-slate-500">Workspace · {workspaceId || 'Not selected'} · uses the current authenticated KCPG session</span>
          <button
            type="button"
            onClick={() => { setOutcome(null); setConfirming(true); }}
            disabled={!workspaceId || busy || alreadySettled}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-fuchsia-300/25 bg-fuchsia-400/10 px-4 py-2 text-[10px] font-semibold text-fuchsia-100 hover:bg-fuchsia-400/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShieldCheck className="h-3.5 w-3.5"/>
            {outcome?.state === 'granted' ? 'Publish-handoff authority granted' : outcome?.state === 'already_declared' ? 'Verify existing publish-handoff grant' : 'Grant Director Publish Handoff'}
          </button>
        </div>
      )}

      {isOwner && sessionActive && confirming && (
        <PublishHandoffConfirmation
          reason={reason}
          onReasonChange={setReason}
          onConfirm={() => void submit()}
          onCancel={() => setConfirming(false)}
          busy={busy}
          reasonValid={reasonValid}
          workspaceId={workspaceId}
        />
      )}

      {outcome?.state === 'granted' && (
        <div role="status" className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[10px] leading-relaxed text-emerald-100">
          <div className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-3.5 w-3.5"/>Grant confirmed by the backend</div>
          <p className="mt-1">{outcome.message}</p>
          <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
            <div className="min-w-0"><dt className="text-emerald-200/60">Director identity</dt><dd className="break-all font-mono text-emerald-50">{outcome.agentId ?? 'not supplied'}</dd></div>
            <div className="min-w-0"><dt className="text-emerald-200/60">Workspace</dt><dd className="break-all font-mono text-emerald-50">{workspaceId}</dd></div>
            <div className="min-w-0"><dt className="text-emerald-200/60">Granted scopes</dt><dd className="break-words font-mono text-emerald-50">{outcome.scopes.join(', ') || 'not supplied'}</dd></div>
            <div className="min-w-0"><dt className="text-emerald-200/60">Actor</dt><dd className="break-all font-mono text-emerald-50">{outcome.actor ?? 'not supplied'}</dd></div>
            {outcome.audit && Object.entries(outcome.audit).map(([label, value]) => (
              <div key={label} className="min-w-0"><dt className="text-emerald-200/60">{label}</dt><dd className="break-all font-mono text-emerald-50">{value}</dd></div>
            ))}
          </dl>
          {!outcome.audit && <p className="mt-2 text-emerald-100/70">Audit event reference was not returned by this endpoint. The backend records the grant with the verified actor and reason.</p>}
          <p className="mt-2 text-emerald-100/80">No mission, schedule, publish or real post was started by this action.</p>
        </div>
      )}

      {outcome && outcome.state === 'already_declared' && (
        <div role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/[.04] p-3 text-[10px] leading-relaxed text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>
          <div>
            <div className="font-semibold">Verification needed — no new grant reported</div>
            <p className="mt-1">{outcome.message}</p>
            <p className="mt-1">Repeat grants are disabled in this session. Check the Director identity registry and its live permission grant before relying on the scope.</p>
          </div>
        </div>
      )}

      {outcome && outcome.state === 'verification_needed' && (
        <div role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/[.04] p-3 text-[10px] leading-relaxed text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>
          <div>
            <div className="font-semibold">Verification needed — grant not confirmed</div>
            <p className="mt-1">{outcome.message}</p>
          </div>
        </div>
      )}

      {outcome && !['granted', 'already_declared', 'verification_needed'].includes(outcome.state) && (
        <div role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[10px] leading-relaxed text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>{outcome.message}
        </div>
      )}

      <div className="mt-3 border-t border-white/5 pt-2 text-[9px] leading-relaxed text-slate-500">
        Authority source: backend Director workload identity endpoint through the authenticated KCPG gateway. This panel performs no direct database write, stores no token and cannot publish, schedule or execute anything.
      </div>
    </div>
  );
}

export function DirectorPublishHandoffPanel() {
  const workspaceId = useStore((state) => state.workspaceId);
  const operatorRole = useStore((state) => state.operatorRole);
  const credentialStatus = useStore((state) => state.credentialStatus);
  return (
    <PublishHandoffAuthorityView
      workspaceId={workspaceId}
      isOwner={String(operatorRole ?? '').toLowerCase() === 'owner'}
      sessionActive={credentialStatus === 'active'}
    />
  );
}

export default DirectorPublishHandoffPanel;
