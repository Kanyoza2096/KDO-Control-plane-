import { useMemo, useState } from 'react';
import { ArrowRight, Command, Search, Terminal } from 'lucide-react';
import { cn } from '../../lib/utils';
import { interpretObjective, type IntakeCandidate } from '../../lib/commandIntake';
import { listGovernedCommands, type ControlCommandDefinition } from '../../lib/controlPlaneCommands';

const EXAMPLES = [
  'Review the approval queue',
  'Inspect a failed execution',
  'Run a Guardian scan',
];

function riskClass(risk: ControlCommandDefinition['risk']): string {
  if (risk === 'dangerous') return 'is-dangerous';
  if (risk === 'caution') return 'is-caution';
  return 'is-safe';
}

/**
 * A deliberately small natural-language command area. Interpretation is local
 * keyword matching over the registered governed command registry; no model is
 * called and no command is dispatched from this component.
 */
export function OperationalCommandComposer({
  onOpenIntake,
  commands = listGovernedCommands(),
  disabled = false,
}: {
  onOpenIntake: (objective: string) => void;
  commands?: readonly ControlCommandDefinition[];
  disabled?: boolean;
}) {
  const [objective, setObjective] = useState('');
  const [candidates, setCandidates] = useState<IntakeCandidate[] | null>(null);
  const trimmed = objective.trim();
  const top = useMemo(() => (candidates ?? []).slice(0, 3), [candidates]);

  const interpret = () => {
    if (!trimmed) return;
    setCandidates(interpretObjective(trimmed, commands));
  };

  return (
    <section className="kdo-attention-command" aria-label="Natural-language command area">
      <div className="kdo-attention-command__head">
        <div>
          <span className="kdo-attention-command__eyebrow">
            <Command aria-hidden="true" />
            OPERATIONAL COMMAND
          </span>
          <h3>State the objective. Inspect the registered command. Admit it separately.</h3>
        </div>
        <span className="kdo-attention-command__boundary">
          <Terminal aria-hidden="true" />
          No model · no dispatch
        </span>
      </div>

      <form
        className="kdo-attention-command__form"
        onSubmit={(event) => {
          event.preventDefault();
          interpret();
        }}
      >
        <label className="sr-only" htmlFor="kdo-attention-objective">Operational objective</label>
        <div className="kdo-attention-command__input">
          <Search aria-hidden="true" />
          <input
            id="kdo-attention-objective"
            value={objective}
            onChange={(event) => {
              setObjective(event.target.value);
              if (!event.target.value.trim()) setCandidates(null);
            }}
            placeholder="e.g. inspect the approval queue, review a failed execution, run a Guardian scan…"
            autoComplete="off"
            disabled={disabled}
          />
        </div>
        <button type="submit" className="kdo-attention-command__submit" disabled={disabled || !trimmed}>
          Interpret objective
          <ArrowRight aria-hidden="true" />
        </button>
      </form>

      {!candidates && (
        <div className="kdo-attention-command__examples">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setObjective(example);
                setCandidates(interpretObjective(example, commands));
              }}
              disabled={disabled}
            >
              {example}
            </button>
          ))}
          <span>Interpretation is deterministic keyword matching over the existing KDO command registry.</span>
        </div>
      )}

      {candidates && (
        <div className="kdo-attention-command__results" aria-live="polite">
          {top.length === 0 ? (
            <div className="kdo-attention-command__empty">
              No registered governed command matches this objective. Nothing can be admitted and nothing will be
              dispatched.
            </div>
          ) : (
            <>
              <div className="kdo-attention-command__results-head">
                <span>{top.length} registered candidate{top.length === 1 ? '' : 's'}</span>
                <span>Open Command Intake to review admission gates and execute separately.</span>
              </div>
              <ul>
                {top.map((candidate) => (
                  <li key={candidate.command.id}>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="kdo-attention-command__id">{candidate.command.id}</span>
                        <span className={cn('kdo-attention-command__risk', riskClass(candidate.command.risk))}>
                          {candidate.command.risk}
                        </span>
                        <span className="kdo-attention-command__role">role ≥ {candidate.command.requiredRole}</span>
                      </div>
                      <p>{candidate.command.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="kdo-attention-command__open"
                onClick={() => onOpenIntake(trimmed)}
                disabled={disabled}
              >
                Open in Command Intake
                <ArrowRight aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
