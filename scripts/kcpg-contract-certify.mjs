import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = [
  'src/lib/kcpgEndpoint.ts',
  'src/lib/kcpgTransport.ts',
  'src/lib/apiClient.ts',
  'src/hooks/useWebSocket.ts',
  'src/lib/controlPlaneCommands.ts',
];
const failures = [];
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing ${file}`);

const api = fs.readFileSync(path.join(root, 'src/lib/apiClient.ts'), 'utf8');
const store = fs.readFileSync(path.join(root, 'src/store/useStore.ts'), 'utf8');
const transport = fs.readFileSync(path.join(root, 'src/lib/kcpgTransport.ts'), 'utf8');

if (!api.includes('X-Correlation-ID')) failures.push('REST correlation header missing');
if (!api.includes('X-Workspace-ID')) failures.push('workspace header missing');
if (!api.includes('isAllowedKCPGUrl')) failures.push('REST endpoint allowlist missing');
if (/localStorage\.getItem\(['"](rest|ws)_endpoint/.test(store)) failures.push('mutable endpoint localStorage read remains');
if (/localStorage\.setItem\(['"](rest|ws)_endpoint/.test(store)) failures.push('mutable endpoint localStorage write remains');
if (!transport.includes("io(") || !transport.includes("'/dashboard'")) failures.push('KCPG Socket.IO dashboard namespace missing');
if (!transport.includes("path: '/socket.io'")) failures.push('KCPG Socket.IO path missing');
if (!transport.includes('auth: { token }')) failures.push('Socket.IO session-token handshake missing');

if (failures.length) {
  console.error('KCPG contract certification FAILED');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log('KCPG contract certification PASSED');
console.log('PASS deployment-controlled REST origin');
console.log('PASS workspace + correlation propagation');
console.log('PASS Socket.IO /dashboard + /socket.io');
console.log('PASS session-token handshake');
console.log('PASS no mutable endpoint localStorage');
