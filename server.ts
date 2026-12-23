import express from 'express';
import path from 'node:path';
import { createServer as createHttpServer } from 'node:http';
import { createServer as createViteServer } from 'vite';
import 'dotenv/config';

const app = express();
const httpServer = createHttpServer(app);
const PORT = Number(process.env.PORT || 3000);
const VERSION = process.env.KDO_VERSION || '2.35.0';
const IS_PROD = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.use((_, res, next) => {
  res.setHeader('X-Control-Plane-Version', VERSION);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // Strict CSP in production. In dev, Vite injects an inline React-refresh
  // preamble and drives HMR over a websocket, so we must allow inline/eval
  // scripts and ws: there — otherwise the dev server serves a blank page.
  const csp = IS_PROD
    ? "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; connect-src 'self' https: wss:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'"
    : "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; connect-src 'self' https: wss: ws:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval'";
  res.setHeader('Content-Security-Policy', csp);
  next();
});

async function start() {
  if (!IS_PROD) {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const dist = path.resolve(process.cwd(), 'dist');
    app.use(express.static(dist, { index: 'index.html', etag: true }));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[KDO Control Center] listening on :${PORT} v${VERSION} — gateway-only data plane`);
  });
}

start().catch((error) => {
  console.error('[KDO Control Center] startup failed:', error);
  process.exit(1);
});
