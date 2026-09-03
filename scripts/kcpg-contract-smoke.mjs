import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const checks = [
  ['Socket.IO client dependency', fs.readFileSync(path.join(root, 'package.json'), 'utf8').includes('socket.io-client')],
  ['KCPG transport module', fs.existsSync(path.join(root, 'src/lib/kcpgTransport.ts'))],
  ['KCPG realtime hook', fs.existsSync(path.join(root, 'src/hooks/useWebSocket.ts'))],
  ['No direct Python URL in frontend transport', !fs.readFileSync(path.join(root, 'src/lib/kcpgTransport.ts'), 'utf8').match(/python|REMOTE_BACKEND/i)],
  ['Dashboard namespace configured', fs.readFileSync(path.join(root, 'src/lib/kcpgTransport.ts'), 'utf8').includes("'/dashboard'" )],
  ['Socket.IO path configured', fs.readFileSync(path.join(root, 'src/lib/kcpgTransport.ts'), 'utf8').includes("path: '/socket.io'" )],
  ['Handshake token uses in-memory Supabase session', fs.readFileSync(path.join(root, 'src/lib/kcpgTransport.ts'), 'utf8').includes('supabase.auth.getSession()')],
];
let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failed++;
}
process.exitCode = failed ? 1 : 0;
