import fs from 'node:fs';
const event = fs.readFileSync(new URL('../src/lib/commandEventReconciliation.ts', import.meta.url), 'utf8');
const ws = fs.readFileSync(new URL('../src/hooks/useWebSocket.ts', import.meta.url), 'utf8');
const cmd = fs.readFileSync(new URL('../src/lib/controlPlaneCommands.ts', import.meta.url), 'utf8');
const checks = [
  ['event reconciler exists', event.includes('observeCommandResult') && event.includes('awaitCommandResult')],
  ['terminal success requires completed/confirmed', event.includes("tx.verification?.outcome === 'confirmed' && evidence.length > 0") && event.includes("tx.phase === 'completed'")],
  ['terminal failure is explicit', event.includes("tx.phase === 'failed' || tx.phase === 'cancelled'")],
  ['workspace identity is checked', event.includes('item.workspaceId && tx?.workspaceId !== item.workspaceId')],
  ['transaction identity is checked', event.includes('item.transactionId && transactionId !== item.transactionId')],
  ['correlation identity is checked', event.includes('item.correlationId && correlationId !== item.correlationId')],
  ['websocket feeds command.result into reconciler', ws.includes('observeCommandResult(event)')],
  ['command runner uses realtime fast path', cmd.includes('awaitCommandResult({') && cmd.includes('timeoutMs: 2_500')],
  ['REST remains fallback', cmd.includes('reconcileAuthoritativeTransaction(')],
  ['no HTTP-only completion path', !cmd.includes('lifecycle: \'completed\', commandId: def.id, correlationId, transactionId, verification: \'verified\'' )],
];
let failed=0; for (const [name, ok] of checks) { console.log(`${ok?'PASS':'FAIL'} ${name}`); if(!ok) failed++; }
process.exitCode=failed?1:0;
