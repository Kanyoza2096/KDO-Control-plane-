import express, { Request, Response, NextFunction } from 'express';
import { createServer as createHttpServer, IncomingMessage } from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import 'dotenv/config';

const app = express();
const httpServer = createHttpServer(app);
const PORT = Number(process.env.PORT || 3000);
const REAL_BACKEND = process.env.REMOTE_BACKEND_URL?.replace(/\/+$/, '');
const SESSION_TTL_MS = Number(process.env.CONTROL_SESSION_TTL_MS || 8 * 60 * 60 * 1000);
const VALIDATION_PATH = process.env.CONTROL_CREDENTIAL_VALIDATION_PATH || '/api/v1/system/health';
const UPSTREAM_WS_PATH = process.env.REMOTE_BACKEND_WS_PATH || '/socket';
const COOKIE_NAME = 'kdo_cp_session';
const IS_PROD = process.env.NODE_ENV === 'production';
const ROLE = process.env.CONTROL_PLANE_ROLE || 'operator';
const defaultScopes = [
  'control.read', 'control.write', 'engine.read', 'engine.control', 'council.read', 'council.vote',
  'workflow.read', 'workflow.execute', 'security.read', 'security.respond',
  'diagnostics.read', 'diagnostics.execute', 'configuration.read',
];
const SCOPES = (process.env.CONTROL_PLANE_SCOPES || defaultScopes.join(',')).split(',').map(s => s.trim()).filter(Boolean);
if (ROLE === 'admin' && !SCOPES.includes('control.admin')) SCOPES.push('control.admin', 'configuration.write');
if (!SCOPES.includes('control.write') && ROLE === 'admin') SCOPES.push('control.write');

interface Session {
  credential: string;
  createdAt: number;
  expiresAt: number;
  lastUsedAt: number;
  role: string;
  scopes: string[];
}

const SESSION_SECRET = process.env.CONTROL_SESSION_SECRET || (IS_PROD ? '' : 'dev-only-change-me');
if (IS_PROD && SESSION_SECRET.length < 32) throw new Error('CONTROL_SESSION_SECRET must be configured with at least 32 characters in production');
const SESSION_KEY = crypto.createHash('sha256').update(SESSION_SECRET).digest();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.header('Origin');
    const host = req.header('Host');
    if (origin) {
      try {
        const originUrl = new URL(origin);
        if (originUrl.host !== host) return res.status(403).json({ ok: false, error: 'Cross-origin state change rejected' });
      } catch { return res.status(403).json({ ok: false, error: 'Invalid Origin header' }); }
    }
  }
  next();
});
app.use((req, res, next) => {
  res.setHeader('X-Control-Plane-Gateway', 'kdo/2.16.3');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

function parseCookies(req: IncomingMessage): Record<string, string> {
  const raw = req.headers.cookie || '';
  return Object.fromEntries(raw.split(';').map(p => p.trim()).filter(Boolean).map(p => {
    const i = p.indexOf('=');
    return i < 0 ? [p, ''] : [decodeURIComponent(p.slice(0, i)), decodeURIComponent(p.slice(i + 1))];
  }));
}

function encryptSession(session: Session) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', SESSION_KEY, iv);
  const plaintext = Buffer.from(JSON.stringify(session), 'utf8');
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]).toString('base64url');
}

function decryptSession(value: string): Session | null {
  try {
    const raw = Buffer.from(value, 'base64url');
    if (raw.length < 28) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const ciphertext = raw.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', SESSION_KEY, iv);
    decipher.setAuthTag(tag);
    const session = JSON.parse(Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')) as Session;
    if (!session || typeof session.credential !== 'string' || session.expiresAt <= Date.now()) return null;
    return session;
  } catch { return null; }
}

function getSession(req: IncomingMessage): Session | null {
  const value = parseCookies(req)[COOKIE_NAME];
  if (!value) return null;
  return decryptSession(value);
}

function setSessionCookie(res: Response, session: Session) {
  const flags = [
    `${COOKIE_NAME}=${encodeURIComponent(encryptSession(session))}`,
    'Path=/',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (IS_PROD) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

function clearSessionCookie(res: Response) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${IS_PROD ? '; Secure' : ''}`);
}

function rateLimit(key: string, limit = 120, windowMs = 60_000) {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

function correlationId(req: Request) {
  const supplied = req.header('X-Correlation-ID');
  return supplied && supplied.length <= 128 ? supplied : crypto.randomUUID();
}

function scopeFor(req: Request) {
  if (req.method === 'GET' || req.method === 'HEAD') return 'control.read';
  const path = req.path;
  if (path.includes('/council/vote')) return 'council.vote';
  if (path.includes('/council/authorize') || path.includes('/council/quarantine')) return 'control.admin';
  if (path.startsWith('/guardian') || path.startsWith('/security')) return 'security.respond';
  if (path.startsWith('/workflow')) return 'workflow.execute';
  if (path.startsWith('/engine') || path.includes('/models/')) return 'engine.control';
  if (path.startsWith('/meta/heal') || path.startsWith('/diagnostics')) return 'diagnostics.execute';
  if (path.startsWith('/keys') || path.startsWith('/configuration')) return 'configuration.write';
  if (path.startsWith('/switch')) return 'control.admin';
  return 'control.write';
}

function requireSession(req: Request, res: Response, next: NextFunction) {
  if (req.path === '/auth/session') return next();
  if (!rateLimit(`${req.ip}:${req.method}`)) return res.status(429).json({ ok: false, error: 'Rate limit exceeded' });
  const session = getSession(req);
  if (!session) return res.status(401).json({ ok: false, error: 'Control Plane session required' });
  const required = scopeFor(req);
  if (!session.scopes.includes(required) && !session.scopes.includes('*')) {
    return res.status(403).json({ ok: false, error: `Missing scope: ${required}` });
  }
  (req as any).controlSession = session;
  res.setHeader('X-Correlation-ID', correlationId(req));
  next();
}

async function validateCredential(credential: string) {
  if (!REAL_BACKEND) throw new Error('REMOTE_BACKEND_URL is not configured');
  const response = await fetch(`${REAL_BACKEND}${VALIDATION_PATH}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${credential}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Credential rejected by backend (HTTP ${response.status})`);
  return true;
}

// Session bootstrap: the raw credential is accepted only for this exchange, then discarded by the browser.
app.post('/api/v1/auth/session', async (req, res) => {
  if (!rateLimit(`auth:${req.ip}`, 10, 60_000)) return res.status(429).json({ ok: false, error: 'Too many authentication attempts' });
  const credential = typeof req.body?.credential === 'string' ? req.body.credential.trim() : '';
  if (!credential) return res.status(400).json({ ok: false, error: 'credential is required' });
  try {
    await validateCredential(credential);
    const now = Date.now();
    const session: Session = { credential, createdAt: now, expiresAt: now + SESSION_TTL_MS, lastUsedAt: now, role: ROLE, scopes: SCOPES };
    setSessionCookie(res, session);
    return res.json({ ok: true, status: 'active', role: ROLE, scopes: SCOPES, expires_at: new Date(now + SESSION_TTL_MS).toISOString() });
  } catch (error: any) {
    return res.status(401).json({ ok: false, error: error?.message || 'Credential validation failed' });
  }
});

app.get('/api/v1/auth/session', (req, res) => {
  const session = getSession(req);
  if (!session) return res.status(401).json({ ok: false, status: 'disconnected' });
  return res.json({ ok: true, status: 'active', role: session.role, scopes: session.scopes, created_at: new Date(session.createdAt).toISOString(), expires_at: new Date(session.expiresAt).toISOString(), last_used_at: new Date(session.lastUsedAt).toISOString() });
});

app.delete('/api/v1/auth/session', (req, res) => {

  clearSessionCookie(res);
  return res.json({ ok: true, status: 'disconnected' });
});

// Readiness endpoint intentionally does not pretend the remote engine is healthy.
app.get('/healthz', (_req, res) => res.json({ ok: true, service: 'kdo-control-plane-gateway', version: '2.16.3' }));
app.get('/readyz', (_req, res) => res.status(REAL_BACKEND ? 200 : 503).json({ ok: Boolean(REAL_BACKEND), backend_configured: Boolean(REAL_BACKEND) }));

// Single Control Plane API boundary. The browser never supplies the upstream credential.
app.use(['/api/v1', '/director'], requireSession, async (req: Request, res: Response) => {
  if (!REAL_BACKEND) return res.status(503).json({ ok: false, error: 'REMOTE_BACKEND_URL is not configured' });
  const session = (req as any).controlSession as Session;
  const targetUrl = `${REAL_BACKEND}${req.originalUrl}`;
  const headers: Record<string, string> = {
    Accept: req.headers.accept || 'application/json',
    Authorization: `Bearer ${session.credential}`,
    'X-Control-Plane': 'kdo',
    'X-Correlation-ID': correlationId(req),
  };
  if (req.headers['x-workspace-id']) headers['X-Workspace-ID'] = String(req.headers['x-workspace-id']);
  if (req.headers['content-type']) headers['Content-Type'] = String(req.headers['content-type']);

  try {
    const fetchOptions: RequestInit = { method: req.method, headers, signal: AbortSignal.timeout(60_000) };
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.body && Object.keys(req.body).length) {
      fetchOptions.body = JSON.stringify(req.body);
    }
    const response = await fetch(targetUrl, fetchOptions);
    res.status(response.status);
    response.headers.forEach((value, key) => {
      if (!['set-cookie', 'content-encoding', 'transfer-encoding'].includes(key.toLowerCase())) res.setHeader(key, value);
    });
    const body = await response.arrayBuffer();
    return res.send(Buffer.from(body));
  } catch (error: any) {
    return res.status(502).json({ ok: false, error: 'Backend unavailable', detail: error?.name === 'TimeoutError' ? 'Upstream timeout' : error?.message || 'upstream request failed', correlation_id: correlationId(req) });
  }
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 1_000_000 });

httpServer.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (url.pathname !== '/socket') return socket.destroy();
  const session = getSession(req);
  if (!session || !REAL_BACKEND) return socket.destroy();
  wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req, session));
});

wss.on('connection', (client: WebSocket, req: IncomingMessage, session: Session) => {
  const upstreamUrl = REAL_BACKEND!.replace(/^http/i, 'ws') + UPSTREAM_WS_PATH;
  const upstream = new WebSocket(upstreamUrl, { headers: { Authorization: `Bearer ${session.credential}`, 'X-Control-Plane': 'kdo', 'X-Workspace-ID': String(req.headers['x-workspace-id'] || '') } });
  let authenticated = false;
  let closed = false;

  const fail = (message: string) => {
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ type: 'error', error: message }));
  };

  upstream.on('open', () => {
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ type: 'connected', gateway: true, authenticated: true }));
  });
  upstream.on('message', data => { if (client.readyState === WebSocket.OPEN) client.send(data.toString()); });
  upstream.on('close', () => { if (!closed && client.readyState === WebSocket.OPEN) client.close(1011, 'Upstream closed'); });
  upstream.on('error', () => fail('Upstream realtime connection failed'));

  client.on('message', raw => {
    if (raw.length > 1_000_000) return fail('Message too large');
    let message: any;
    try { message = JSON.parse(raw.toString()); } catch { return fail('Invalid JSON frame'); }
    if (message.type === 'auth') {
      authenticated = true;
      if (upstream.readyState === WebSocket.OPEN) upstream.send(JSON.stringify({ type: 'auth', authenticated_by_gateway: true }));
      return;
    }
    if (!authenticated) return fail('Authenticate before subscribing or sending commands');
    if (message.type === 'subscribe' && message.topic && typeof message.topic !== 'string') return fail('Invalid subscription topic');
    if (upstream.readyState === WebSocket.OPEN) upstream.send(JSON.stringify(message));
  });
  client.on('close', () => { closed = true; if (upstream.readyState === WebSocket.OPEN) upstream.close(); });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath, { maxAge: '1h' }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path === '/socket') return next();
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Control Plane Gateway 2.16.3 listening on :${PORT}`);
    console.log(`Remote backend: ${REAL_BACKEND ? 'configured' : 'NOT CONFIGURED'}`);
  });
}

startServer().catch(error => { console.error(error); process.exit(1); });
