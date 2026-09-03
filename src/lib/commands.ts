/**
 * Frontend command surface mirrors the KCPG authoritative allowlist.
 * The UI must never advertise an action the gateway cannot execute.
 */
import type { RiskLevel, ControlCommand } from '../types';
import { CONTROL_COMMANDS, runControlCommand, type ControlCommandDefinition, type CommandRunResult } from './controlPlaneCommands';

export interface ExecutableCommand extends ControlCommand {
  label: string;
  description?: string;
  group: 'navigate' | 'observe' | 'govern' | 'emergency';
  execute: () => Promise<CommandRunResult>;
}

const groupFor = (risk: ControlCommandDefinition['risk']) => risk === 'dangerous' ? 'emergency' : risk === 'safe' ? 'observe' : 'govern';

export const GOVERNED_COMMANDS: ExecutableCommand[] = CONTROL_COMMANDS.map((c) => ({
  id: c.id,
  label: c.label,
  description: c.description,
  group: groupFor(c.risk),
  risk: c.risk,
  requiredRole: c.requiredRole === 'owner' ? 'admin' : c.requiredRole,
  policy: c.id,
  requiresApproval: c.risk !== 'safe',
  requiresCouncil: false,
  reversible: c.id !== 'director.hands',
  dryRunSupported: c.id === 'publish.dry_run',
  execute: () => runControlCommand(c),
}));

export function riskBadge(risk: RiskLevel): { label: string; tone: 'emerald' | 'amber' | 'rose' | 'slate' } {
  switch (risk) {
    case 'safe': return { label: 'SAFE', tone: 'emerald' };
    case 'caution': return { label: 'CAUTION', tone: 'amber' };
    case 'dangerous': return { label: 'DANGEROUS', tone: 'rose' };
    default: return { label: 'UNKNOWN', tone: 'slate' };
  }
}

export async function runGovernedCommand(command: ExecutableCommand): Promise<CommandRunResult> {
  return command.execute();
}
