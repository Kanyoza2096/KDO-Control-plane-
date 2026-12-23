import { api, dispatchGovernedCommand } from './apiClient';
import {
  normalizeCommandDescriptor,
  normalizeCommandDispatch,
  normalizeEvent,
  normalizeJob,
  type KCPGCommandDescriptor,
  type KCPGCommandDispatch,
  type KCPGEventEnvelope,
  type KCPGJobSummary,
} from './kcpgDomainContracts';

export async function listKCPGCommands(): Promise<KCPGCommandDescriptor[]> {
  const raw = await api.getControlCommands();
  const rows: unknown[] = Array.isArray(raw) ? raw : (raw?.commands ?? []);
  return rows.map(normalizeCommandDescriptor).filter((v): v is KCPGCommandDescriptor => v !== null);
}

export async function dispatchKCPGCommand(commandId: string, body?: Record<string, unknown>): Promise<KCPGCommandDispatch> {
  const parsed = normalizeCommandDispatch(await dispatchGovernedCommand(commandId, body));
  if (!parsed) throw new Error('KCPG returned an invalid command response');
  return parsed;
}

export async function getKCPGJob(jobId: string): Promise<KCPGJobSummary | null> {
  const parsed = normalizeJob(await api.getJob(jobId));
  return parsed;
}

export async function getKCPGJobs(): Promise<KCPGJobSummary[]> {
  const raw = await api.getJobs();
  const rows: unknown[] = Array.isArray(raw) ? raw : (raw?.jobs ?? raw?.items ?? raw?.data ?? []);
  return rows.map(normalizeJob).filter((v): v is KCPGJobSummary => v !== null);
}

export function normalizeKCPGEvent<T = unknown>(type: string, payload: unknown): KCPGEventEnvelope<T> | null {
  return normalizeEvent<T>(type, payload);
}
