import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  Command,
  FileJson,
  LockKeyhole,
  OctagonX,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Terminal,
  XCircle,
} from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import {
  assessAdmission,
  getCancellationCommand,
  interpretObjective,
  type GuardianPosture,
  type IntakeCandidate,
  type IntakeGate,
} from '../../lib/commandIntake';
import {
  getGovernedCommand,
  listGovernedCommands,
  runGovernedCommand,
  type CommandRunResult,
  type ControlCommandDefinition,
} from '../../lib/controlPlaneCommands';
import { normalizeCommandDescriptor } from '../../lib/kcpgDomainContracts';
import { admissionFingerprint, buildAdmissionSnapshot } from '../../lib/commandAdmission';
import { getServerGuardian } from '../../lib/serverAuthority';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

type Stage = 'understand' | 'preview' | 'admit' | 'execute' | 'verify';

const STAGES: Array<{ id: Stage; label: string; detail: string }> = [
  { id: 'understand', label: 'Understand', detail: 'Interpret the objective locally' },
  { id: 'preview', label: 'Preview', detail: 'Inspect capability and gates' },
  { id: 'admit', label: 'Admit', detail: 'Explicit governed admission' },
  { id: 'execute', label: 'Execute', detail: 'Dispatch through KCPG' },
  { id: 'verify', label: 'Verify', detail: 'Report observed outcome' },
];

function riskTone(risk: ControlCommandDefinition['risk']) {
  if (risk === 'dangerous') return 'border-rose-400/30 bg-rose-400/[0.06] text-rose-200';
  if (risk === 'caution') return 'border-amber-400/30 bg-amber-400/[0.06] text-amber-200';
  return 'border-cyan-400/25 bg-cyan-400/[0.06] text-cyan-200';
}

function gateTone(status: IntakeGate['status']) {
  if (status === 'pass') return 'border-emerald-400/25 bg-emerald-400/[0.05] text-emerald-200';
  if (status === 'fail') return 'border-rose-400/25 bg-rose-400/[0.05] text-rose-200';
  return 'border-amber-400/25 bg-amber-400/[0.05] text-amber-200';
}

function GateIcon({ status }: { status: IntakeGate['status'] }) {
  if (status === 'pass') return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
  if (status === 'fail') return <XCircle className="h-3.5 w-3.5" aria-hidden="true" />;
  return <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />;
}

function StageRail({ stage }: { stage: Stage }) {
  const current = STAGES.findIndex((item) => item.id === stage);
  return (
    <ol className="grid gap-2 sm:grid-cols-5" aria-label="Command intake stages">
      {STAGES.map((item, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={item.id}
            aria-current={active ? 'step' : undefined}
            className={cn(
              'rounded-xl border px-3 py-2.5 transition',
              active ? 'border-cyan-400/35 bg-cyan-400/[0.07]' : done ? 'border-emerald-400/20 bg-emerald-400/[0.04]' : 'border-white/8 bg-white/[0.02]'
            )}
          >
            <div className="flex items-center gap-2">
              <span className={cn(
                'flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[9px] font-bold',
                active ? 'border-cyan-400/40 text-cyan-200' : done ? 'border-emerald-400/30 text-emerald-200' : 'border-white/10 text-slate-600'
              )}>
                {done ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : index + 1}
              </span>
              <span className={cn('font-mono text-[9px] font-bold uppercase tracking-[0.14em]', active ? 'text-cyan-200' : done ? 'text-emerald-200' : 'text-slate-500')}>
                {item.label}
              </span>
            </div>
            <p className="mt-1 text-[10px] leading-4 text-slate-500">{item.detail}</p>
          </li>
        );
      })}
    </ol>
  );
}

function CandidateCard({ candidate, selected, onSelect }: { candidate: IntakeCandidate; selected: boolean; onSelect: () => void }) {
  const { command } = candidate;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'w-full rounded-2xl border p-3 text-left transition',
        selected ? 'border-cyan-400/35 bg-cyan-400/[0.06]' : 'border-white/8 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]'
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] text-cyan-300">{command.id}</span>
        <span className={cn('rounded-full border px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.12em]', riskTone(command.risk))}>
          {command.risk}
        </span>
        <span className="ml-auto font-mono text-[9px] text-slate-500">score {candidate.score.toFixed(1)}</span>
      </div>
      <div className="mt-1 text-sm font-semibold text-slate-100">{command.label}</div>
      <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-slate-500">{command.description}</p>
      <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-slate-600">
        <span>role ≥ {command.requiredRole}</span>
        <span>·</span>
        <span>{command.workspaceRequired ? 'workspace required' : 'workspace optional'}</span>
        {candidate.matchedTerms.length > 0 && <><span>·</span><span>matched {candidate.matchedTerms.slice(0, 4).join(', ')}</span></>}
      </div>
    </button>
  );
}

export function CommandIntakePage() {
  const operatorRole = useStore((state) => state.operatorRole);
  const credentialScopes = useStore((state) => state.credentialScopes);
  const credentialStatus = useStore((state) => state.credentialStatus);
  const workspaceId = useStore((state) => state.workspaceId);
  const commandReady = useStore((state) => state.authorityState.commandReady);
  const commandAuthority = useStore((state) => state.authorityState.commandAuthority);
  const autonomyLevel = useStore((state) => state.autonomyLevel);

  const commands = useMemo(() => listGovernedCommands(), []);
  const commandIds = useMemo(() => new Set(commands.map((command) => command.id)), [commands]);
  const [objective, setObjective] = useState('');
  const [candidates, setCandidates] = useState<IntakeCandidate[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paramsText, setParamsText] = useState('{}');
  const [acknowledged, setAcknowledged] = useState(false);
  const [admitted, setAdmitted] = useState(false);
  const [admittedFingerprint, setAdmittedFingerprint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CommandRunResult | null>(null);
  const [stopBusy, setStopBusy] = useState(false);
  const [stopMessage, setStopMessage] = useState<string | null>(null);

  const selected = selectedId ? getGovernedCommand(selectedId) : undefined;
  const cancellationId = selected ? getCancellationCommand(selected.id, (id) => commandIds.has(id)) : null;

  const registryQuery = useBackendQuery(['command-intake-registry'], () => api.getControlCommands(), {
    refetchInterval: 30_000,
    retry: 0,
  });

  // Guardian posture must come from the authoritative authority surface. The
  // cached store default (`locked: false`) is not proof that Guardian is open.
  const guardianQuery = useBackendQuery(['authority', 'guardian'], () => getServerGuardian(), {
    refetchInterval: 30_000,
    retry: 0,
  });
  const guardianPosture: GuardianPosture = (() => {
    if (guardianQuery.isLoading || guardianQuery.isError) return 'unknown';
    const locked = (guardianQuery.data as { locked?: unknown } | undefined)?.locked;
    return typeof locked === 'boolean' ? (locked ? 'locked' : 'unlocked') : 'unknown';
  })();

  const advertised = useMemo(() => {
    const raw: any = registryQuery.data;
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.commands) ? raw.commands : Array.isArray(raw?.data) ? raw.data : [];
    const map = new Map<string, NonNullable<ReturnType<typeof normalizeCommandDescriptor>>>();
    for (const item of list) {
      const normalized = normalizeCommandDescriptor(item);
      if (normalized) map.set(normalized.id, normalized);
    }
    return map;
  }, [registryQuery.data]);

  const advertisementState: 'loading' | 'ready' | 'error' = registryQuery.isError
    ? 'error'
    : registryQuery.isLoading
      ? 'loading'
      : 'ready';

  let params: Record<string, unknown> = {};
  let paramsError: string | null = null;
  try {
    const parsed = JSON.parse(paramsText || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) paramsError = 'Parameters must be a JSON object.';
    else params = parsed as Record<string, unknown>;
  } catch (error) {
    paramsError = error instanceof Error ? error.message : 'Invalid JSON.';
  }

  const admission = selected
    ? assessAdmission(selected, {
        role: operatorRole,
        scopes: credentialScopes,
        workspaceId,
        commandReady,
        commandAuthority,
        guardianPosture,
        autonomyLevel,
        advertisementState,
        advertised: advertised.get(selected.id) ?? null,
        acknowledged,
        now: Date.now(),
      })
    : null;

  // Admission is bound to an immutable snapshot of every previewed input. The
  // digest changes when parameters, workspace, session role/scopes, registry
  // descriptor/freshness, Guardian posture or autonomy change, so an old
  // admission can never authorize a different preview.
  const admissionSnapshot = selected && !paramsError
    ? buildAdmissionSnapshot({
        command: selected,
        params,
        workspaceId,
        role: operatorRole,
        scopes: credentialScopes,
        credentialStatus,
        commandReady,
        commandAuthority,
        advertisementState,
        advertised: advertised.get(selected.id) ?? null,
        guardianPosture,
        autonomyLevel,
        acknowledged,
      })
    : null;
  const admissionFingerprintValue = admissionSnapshot ? admissionFingerprint(admissionSnapshot) : null;
  const admissionCurrent = admitted
    && Boolean(admission?.eligible)
    && admittedFingerprint !== null
    && admittedFingerprint === admissionFingerprintValue;

  const stage: Stage = result
    ? 'verify'
    : busy
      ? 'execute'
      : admissionCurrent
        ? 'execute'
        : !selected
          ? 'understand'
          : admission?.eligible
            ? 'admit'
            : 'preview';

  // Any change to an admission-relevant input, or a registry refresh that
  // changes the descriptor, invalidates the local admission. The operator must
  // review and re-admit; nothing is dispatched.
  useEffect(() => {
    if (admitted && (!admission?.eligible || admittedFingerprint !== admissionFingerprintValue)) {
      setAdmitted(false);
      setAdmittedFingerprint(null);
    }
  }, [admitted, admission?.eligible, admittedFingerprint, admissionFingerprintValue]);

  const interpret = () => {
    setResult(null);
    setSelectedId(null);
    setAcknowledged(false);
    setAdmitted(false);
    setAdmittedFingerprint(null);
    setParamsText('{}');
    setStopMessage(null);
    setCandidates(interpretObjective(objective, commands));
  };

  const select = (candidate: IntakeCandidate) => {
    setSelectedId(candidate.command.id);
    setAcknowledged(false);
    setAdmitted(false);
    setAdmittedFingerprint(null);
    setParamsText('{}');
    setResult(null);
    setStopMessage(null);
  };

  const reset = () => {
    setObjective('');
    setCandidates(null);
    setSelectedId(null);
    setAcknowledged(false);
    setAdmitted(false);
    setAdmittedFingerprint(null);
    setParamsText('{}');
    setResult(null);
    setStopMessage(null);
  };

  const recordAdmission = () => {
    if (!selected || !admission?.eligible || paramsError || !admissionFingerprintValue) return;
    setAdmitted(true);
    setAdmittedFingerprint(admissionFingerprintValue);
  };

  const execute = async () => {
    if (!selected || !admission?.eligible || !admissionCurrent || paramsError) return;
    // Recompute the snapshot immediately before dispatch. A context change
    // between admission and execution must force a new explicit admission.
    const dispatchSnapshot = buildAdmissionSnapshot({
      command: selected,
      params,
      workspaceId,
      role: operatorRole,
      scopes: credentialScopes,
      credentialStatus,
      commandReady,
      commandAuthority,
      advertisementState,
      advertised: advertised.get(selected.id) ?? null,
      guardianPosture,
      autonomyLevel,
      acknowledged,
    });
    const dispatchFingerprint = admissionFingerprint(dispatchSnapshot);
    if (!admittedFingerprint || dispatchFingerprint !== admittedFingerprint) {
      setAdmitted(false);
      setAdmittedFingerprint(null);
      setResult({
        ok: false,
        message: `${selected.id}: the admission preview is stale. Parameters or authority context changed after admission; review and re-admit before dispatching. Nothing was sent to KCPG.`,
        lifecycle: 'failed',
        commandId: selected.id,
        verification: 'not_supported',
      });
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const response = await runGovernedCommand(selected.id, params);
      setResult(response);
    } catch (error) {
      setResult({
        ok: false,
        message: error instanceof Error ? error.message : 'Governed dispatch failed before an authoritative result was returned.',
        lifecycle: 'failed',
        commandId: selected.id,
        verification: 'not_supported',
      });
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    if (!cancellationId) {
      setStopMessage('STOP UNAVAILABLE — the registry exposes no cancellation contract for this command. Do not retry; reconcile the transaction instead.');
      return;
    }
    setStopBusy(true);
    try {
      const response = await runGovernedCommand(cancellationId, {});
      setStopMessage(`${cancellationId}: ${response.message} (${response.lifecycle}${response.verification ? ` · ${response.verification}` : ''})`);
    } catch (error) {
      setStopMessage(`${cancellationId}: ${error instanceof Error ? error.message : 'cancellation failed'}`);
    } finally {
      setStopBusy(false);
    }
  };

  return (
    <PageContainer>
      <div className="space-y-4">
        <header className="rounded-3xl border border-cyan-400/15 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.10),transparent_55%)] p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                <Command className="h-4 w-4" aria-hidden="true" /> Governed command intake
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">State the objective. Inspect the gates. Admit explicitly.</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                This is a deterministic intake surface, not a conversational agent. Interpretation is keyword matching over the registered governed command registry. No model is called, no command is invented, and nothing is dispatched before every admission gate passes.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 font-mono text-[9px] uppercase tracking-[0.12em]">
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-400">{commands.length} governed commands</span>
              <span className="rounded-full border border-cyan-400/20 bg-cyan-400/[0.05] px-2.5 py-1 text-cyan-200">KCPG authority</span>
              <span className={cn(
                'rounded-full border px-2.5 py-1',
                guardianPosture === 'unlocked' ? 'border-cyan-400/20 bg-cyan-400/[0.05] text-cyan-200'
                  : guardianPosture === 'locked' ? 'border-rose-400/25 bg-rose-400/[0.05] text-rose-200'
                    : 'border-amber-400/25 bg-amber-400/[0.05] text-amber-200'
              )}>
                Guardian {guardianPosture}
              </span>
            </div>
          </div>
        </header>

        <StageRail stage={stage} />

        <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
          <section className="space-y-3 rounded-3xl border border-white/8 bg-[#070d19]/80 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">1 · Understand</h2>
              <span className="font-mono text-[9px] text-slate-600">local interpretation · no model</span>
            </div>
            <label className="block">
              <span className="text-xs text-slate-400">Objective</span>
              <textarea
                value={objective}
                onChange={(event) => setObjective(event.target.value)}
                rows={3}
                placeholder="e.g. Run a Guardian scan, create a draft post, or start the Director runtime"
                className="mt-1 w-full resize-y rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40 focus:ring-2 focus:ring-cyan-400/10"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="cyber" onClick={interpret} disabled={!objective.trim()} leftIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Interpret objective
              </Button>
              <Button size="sm" variant="ghost" onClick={reset} leftIcon={<RotateCcw className="h-3.5 w-3.5" />}>Reset</Button>
            </div>

            {candidates && (
              <div className="space-y-2">
                <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">
                  {candidates.length ? `${candidates.length} registered candidate(s) · deterministic score` : 'No registered governed command matches'}
                </div>
                {candidates.length === 0 && (
                  <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3 text-[11px] leading-5 text-amber-100/80">
                    Nothing can be admitted from this objective. Try a concrete action that exists in the registry, or inspect the full command list in the preview column.
                  </div>
                )}
                {candidates.map((candidate) => (
                  <CandidateCard key={candidate.command.id} candidate={candidate} selected={candidate.command.id === selectedId} onSelect={() => select(candidate)} />
                ))}
              </div>
            )}

            {!candidates && (
              <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3 text-[11px] leading-5 text-slate-500">
                Start with an outcome. The intake will show only commands the governed registry actually exposes, with their real risk, role and scope requirements.
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-3xl border border-white/8 bg-[#070d19]/80 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">2 · Preview and admission</h2>
              {selected && <span className={cn('rounded-full border px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.12em]', riskTone(selected.risk))}>{selected.risk}</span>}
            </div>

            {!selected && (
              <div className="rounded-2xl border border-dashed border-white/10 p-5 text-center">
                <FileJson className="mx-auto h-6 w-6 text-slate-600" aria-hidden="true" />
                <p className="mt-2 text-sm text-slate-400">No command selected</p>
                <p className="mt-1 text-[11px] leading-5 text-slate-600">Interpret an objective and choose a candidate. Preview never dispatches.</p>
              </div>
            )}

            {selected && (
              <div className="space-y-3">
                <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] text-cyan-300">{selected.id}</span>
                    <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-slate-500">role ≥ {selected.requiredRole}</span>
                    <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-slate-500">{selected.workspaceRequired ? 'workspace required' : 'workspace optional'}</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-100">{selected.label}</div>
                  <p className="mt-1 text-[11px] leading-5 text-slate-500">{selected.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selected.scopes.map((scope) => <span key={scope} className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[8px] text-slate-400">{scope}</span>)}
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs text-slate-400">Parameters · JSON object</span>
                  <textarea
                    value={paramsText}
                    onChange={(event) => setParamsText(event.target.value)}
                    rows={4}
                    spellCheck={false}
                    aria-invalid={Boolean(paramsError)}
                    className={cn(
                      'mt-1 w-full resize-y rounded-xl border bg-black/25 px-3 py-2 font-mono text-[11px] text-slate-200 outline-none transition',
                      paramsError ? 'border-rose-400/40' : 'border-white/10 focus:border-cyan-400/40 focus:ring-2 focus:ring-cyan-400/10'
                    )}
                  />
                  {paramsError ? (
                    <span className="mt-1 block text-[10px] text-rose-300">Invalid JSON: {paramsError}</span>
                  ) : (
                    <span className="mt-1 block text-[10px] text-slate-600">Only fields required by the gateway command contract. Unknown fields are not invented by the UI.</span>
                  )}
                </label>

                <div className="space-y-1.5" aria-live="polite">
                  <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">Admission gates · preview parity with governed dispatch</div>
                  {admission?.gates.map((gate) => (
                    <div key={gate.id} className={cn('flex items-start gap-2 rounded-lg border px-2.5 py-2', gateTone(gate.status))}>
                      <GateIcon status={gate.status} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-semibold">{gate.label}</span>
                          {gate.blocking && gate.status === 'unknown' && <span className="rounded border border-current/30 px-1 py-0.5 font-mono text-[8px] uppercase tracking-[0.08em]">fail closed</span>}
                        </div>
                        <div className="text-[10px] leading-4 opacity-80">{gate.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-cyan-400/15 bg-cyan-400/[0.03] px-2.5 py-2 text-[10px] leading-4 text-cyan-100/80">
                  Preview and admission are local. Dispatch is executed only by <code className="font-mono">runGovernedCommand</code>, which revalidates the authoritative session, role, scopes, workspace, Guardian posture, live KCPG advertisement and autonomy policy before sending anything.
                </div>

                {selected.risk !== 'safe' && (
                  <label className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-2.5 text-[11px] leading-5 text-amber-100/80">
                    <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-cyan-400" />
                    <span>I understand this is a <strong>{selected.risk}</strong> governed action. Dispatch acknowledgement is not proof of completion.</span>
                  </label>
                )}

                {admitted && (
                  <div className="rounded-lg border border-cyan-400/20 bg-cyan-400/[0.04] px-2.5 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-cyan-200" role="status">
                    Admission recorded locally · bound to preview {admittedFingerprint ? admittedFingerprint.slice(0, 12) : '—'} · NOT DISPATCHED
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {!admitted ? (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={recordAdmission}
                      disabled={!admission?.eligible || Boolean(paramsError) || busy}
                      leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                    >
                      {admission?.eligible ? 'Admit for dispatch' : 'Admission blocked'}
                    </Button>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant={selected.risk === 'dangerous' ? 'danger' : 'primary'}
                        onClick={execute}
                        disabled={!admissionCurrent || busy}
                        loading={busy}
                        leftIcon={<Play className="h-3.5 w-3.5" />}
                      >
                        {busy ? 'Dispatching…' : 'Execute through KCPG'}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => { setAdmitted(false); setAdmittedFingerprint(null); }} disabled={busy} leftIcon={<RotateCcw className="h-3.5 w-3.5" />}>Re-admit</Button>
                    </>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={stop}
                    disabled={!cancellationId || stopBusy}
                    loading={stopBusy}
                    title={cancellationId ? `Dispatch ${cancellationId}` : 'No cancellation contract is registered for this command'}
                    leftIcon={cancellationId ? <Square className="h-3.5 w-3.5" /> : <OctagonX className="h-3.5 w-3.5" />}
                  >
                    {cancellationId ? 'STOP' : 'STOP unavailable'}
                  </Button>
                  <span className="font-mono text-[9px] text-slate-600">
                    {cancellationId ? `real cancellation: ${cancellationId}` : 'no cancellation contract'}
                  </span>
                </div>
                {stopMessage && (
                  <div className="rounded-lg border border-slate-600/40 bg-slate-500/[0.05] px-2.5 py-2 text-[10px] leading-4 text-slate-300">{stopMessage}</div>
                )}
              </div>
            )}
          </section>
        </div>

        {result && (
          <section className="rounded-3xl border border-white/8 bg-[#070d19]/80 p-4 sm:p-5" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">3 · Verify</h2>
              <span className={cn(
                'rounded-full border px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.12em]',
                result.verification === 'verified' ? 'border-emerald-400/25 bg-emerald-400/[0.05] text-emerald-200' :
                result.lifecycle === 'completed' ? 'border-cyan-400/25 bg-cyan-400/[0.05] text-cyan-200' :
                result.lifecycle === 'cancelled' ? 'border-slate-500/30 bg-slate-500/[0.05] text-slate-300' :
                'border-rose-400/25 bg-rose-400/[0.05] text-rose-200'
              )}>
                {result.lifecycle}
              </span>
              <span className="font-mono text-[9px] text-slate-500">verification: {result.verification || 'not_supported'}</span>
              <span className="font-mono text-[9px] text-slate-600">green is reserved for verified outcomes</span>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-2xl border border-white/8 bg-black/20 p-3">
                <div className="text-sm font-semibold text-slate-100">{result.message}</div>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">
                  {result.verification === 'verified'
                    ? 'KCPG returned explicit verification evidence.'
                    : 'Dispatch acknowledgement is not proof of completion. Treat the outcome as pending or uncertain until authoritative evidence is observed.'}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 font-mono text-[9px] text-slate-500">
                  <span>command {result.commandId}</span>
                  {result.transactionId && <span>transaction {result.transactionId}</span>}
                  {result.correlationId && <span>correlation {result.correlationId}</span>}
                </div>
              </div>
              <div className="space-y-2 rounded-2xl border border-white/8 bg-black/20 p-3">
                <div className="flex items-center gap-2 text-[10px] text-slate-400"><ShieldCheck className="h-3.5 w-3.5 text-cyan-300" /> Authority remained KCPG-side</div>
                <div className="flex items-center gap-2 text-[10px] text-slate-400"><LockKeyhole className="h-3.5 w-3.5 text-cyan-300" /> No retry is automatic</div>
                <div className="flex items-center gap-2 text-[10px] text-slate-400"><Terminal className="h-3.5 w-3.5 text-cyan-300" /> Reconcile before retrying an uncertain outcome</div>
                <Button size="sm" variant="secondary" onClick={reset} leftIcon={<RotateCcw className="h-3.5 w-3.5" />}>New intake</Button>
              </div>
            </div>
          </section>
        )}

        {registryQuery.isError && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-3 text-[11px] leading-5 text-amber-100/80">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>The live KCPG command registry could not be read. Intake remains available for inspection, but admission is blocked until the gateway advertises the command.</span>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
