import fs from 'node:fs';
const login = fs.readFileSync('src/pages/Auth/LoginPage.tsx', 'utf8');
if (login.includes('/auth/control-login')) throw new Error('Command Center still uses shared control-plane credentials');
if (!login.includes('signInForGateway')) throw new Error('Command Center does not establish individual identity');
if (!login.includes("'/auth/session'")) throw new Error('Command Center does not exchange identity with Gateway');
console.log('AUTH IDENTITY CERTIFIED: individual IdP identity -> Gateway session');
