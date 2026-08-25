export type LockdownMode = 'NORMAL' | 'ELEVATED' | 'FULL_LOCKDOWN';

export interface ReflexTrigger {
  id: string;
  ruleName: string;
  triggerEvent: string;
  actionTaken: string;
  latencyMs: number;
  timestamp: string;
  status: 'executed' | 'intercepted' | 'bypassed';
}

export interface BlockedAction {
  id: string;
  actor: string;
  endpoint: string;
  reason: string;
  blockedAt: string;
  riskScore: number;
}

export interface InstantResponseItem {
  id: string;
  time: string;
  event: string;
  subsystem: string;
  reactionTime: string;
}
