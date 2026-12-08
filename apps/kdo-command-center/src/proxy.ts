import crypto from 'node:crypto'
import os from 'node:os'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { buildMissionControlCsp, buildNonceRequestHeaders } from '@/lib/csp'

function envFlag(name: string): boolean {
  const raw = process.env[name]
  if (raw === undefined) return false
  const v = String(raw).trim().toLowerCase()
  return v === '1' || v === 'true' || v === 'yes' || v === 'on'
}

function normalizeHostname(raw: string): string {
  return raw.trim().replace(/^\[|\]$/g, '').split(':')[0].replace(/\.$/, '').toLowerCase()
}

function parseForwardedHost(forwarded: string | null): string[] {
  if (!forwarded) return []
  const hosts: string[] = []
  for (const part of forwarded.split(',')) {
    const match = /(?:^|;)\s*host="?([^";]+)"?/i.exec(part)
    if (match?.[1]) hosts.push(match[1])
  }
  return hosts
}

function getRequestHostCandidates(request: NextRequest): string[] {
  const rawCandidates = [
    ...(request.headers.get('x-forwarded-host') || '').split(','),
    ...(request.headers.get('x-original-host') || '').split(','),
    ...(request.headers.get('x-forwarded-server') || '').split(','),
    ...parseForwardedHost(request.headers.get('forwarded')),
    request.headers.get('host') || '',
    request.nextUrl.host || '',
    request.nextUrl.hostname || '',
  ]

  const candidates = rawCandidates
    .map(normalizeHostname)
    .filter(Boolean)

  return [...new Set(candidates)]
}

function getImplicitAllowedHosts(): string[] {
  const candidates = [
    'localhost',
    '127.0.0.1',
    '::1',
    normalizeHostname(os.hostname()),
  ].filter(Boolean)

  return [...new Set(candidates)]
}

function hostMatches(pattern: string, hostname: string): boolean {
  const p = normalizeHostname(pattern)
  const h = normalizeHostname(hostname)
  if (!p || !h) return false

  // "*.example.com" matches "a.example.com" (but not bare "example.com")
  if (p.startsWith('*.')) {
    const suffix = p.slice(2)
    return h.endsWith(`.${suffix}`)
  }

  // "100.*" matches "100.64.0.1"
  if (p.endsWith('.*')) {
    const prefix = p.slice(0, -1)
    return h.startsWith(prefix)
  }

  return h === p
}

/** Normalize a host:port string by stripping default ports (80 for http, 443 for https). */
function stripDefaultPort(host: string): string {
  const h = host.toLowerCase()
  if (h.endsWith(':443')) return h.slice(0, -4)
  if (h.endsWith(':80')) return h.slice(0, -3)
  return h
}

/**
 * Compare a request host candidate with the Origin host for CSRF validation.
 * Handles port mismatches caused by reverse proxies (e.g. Origin includes :8443
 * but the Host header may have been rewritten or stripped by the proxy).
 */
function hostsMatchForCsrf(requestHost: string, originHost: string): boolean {
  const a = normalizeHostname(requestHost)
  const b = normalizeHostname(originHost)
  if (!a || !b) return false
  // Exact match first
  if (a === b) return true
  // Match after stripping default ports
  return stripDefaultPort(a) === stripDefaultPort(b)
}

function nextResponseWithNonce(request: NextRequest): { response: NextResponse; nonce: string } {
  const nonce = crypto.randomBytes(16).toString('base64')
  const googleEnabled = !!(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID)
  const requestHeaders = buildNonceRequestHeaders({
    headers: request.headers,
    nonce,
    googleEnabled,
  })
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
  // Debug log retained (commented) for future CSP/nonce flow troubleshooting.
  // console.log(`[DEBUG csp] proxy generated nonce for ${request.nextUrl.pathname}: ${nonce.slice(0, 8)}...`)
  return { response, nonce }
}

function addSecurityHeaders(response: NextResponse, _request: NextRequest, nonce?: string): NextResponse {
  const requestId = crypto.randomUUID()
  response.headers.set('X-Request-Id', requestId)
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')

  const googleEnabled = !!(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID)
  const effectiveNonce = nonce || crypto.randomBytes(16).toString('base64')
  response.headers.set('Content-Security-Policy', buildMissionControlCsp({ nonce: effectiveNonce, googleEnabled }))

  return response
}

export function proxy(request: NextRequest) {
  // Network access control.
  // In production: default-deny unless explicitly allowed.
  // In dev/test: allow all hosts unless overridden.
  const requestHosts = getRequestHostCandidates(request)
  const allowAnyHost = envFlag('MC_ALLOW_ANY_HOST')
  const allowedPatterns = String(process.env.MC_ALLOWED_HOSTS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const implicitAllowedHosts = getImplicitAllowedHosts()

  // Production must fail closed: when MC_ALLOW_ANY_HOST is not set,
  // only implicit local hosts plus any explicit MC_ALLOWED_HOSTS patterns are allowed.
  // Non-production keeps current looser behavior (allow all unless MC_ALLOWED_HOSTS is set).
  const isProduction = process.env.NODE_ENV === 'production'
  const enforceAllowlist = isProduction ? !allowAnyHost : allowedPatterns.length > 0
  const isAllowedHost = !enforceAllowlist
    || requestHosts.some((hostName) =>
      implicitAllowedHosts.some((candidate) => hostMatches(candidate, hostName))
      || allowedPatterns.some((pattern) => hostMatches(pattern, hostName))
    )

  if (!isAllowedHost) {
    return addSecurityHeaders(new NextResponse('Forbidden', { status: 403 }), request)
  }

  const { pathname } = request.nextUrl

  // CSRF Origin validation for mutating requests
  const method = request.method.toUpperCase()
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    const origin = request.headers.get('origin')
    if (origin) {
      let originHost: string
      try { originHost = new URL(origin).host } catch { originHost = '' }
      if (originHost && !requestHosts.some((h) => hostsMatchForCsrf(h, originHost))) {
        return addSecurityHeaders(NextResponse.json({ error: 'CSRF origin mismatch' }, { status: 403 }), request)
      }
    }
  }

  // Upstream login/setup/docs must not be reachable: this app is not an
  // authentication authority and exposes no upstream API documentation.
  if (pathname === '/login' || pathname === '/setup' || pathname === '/docs') {
    const home = request.nextUrl.clone()
    home.pathname = '/'
    home.search = ''
    return addSecurityHeaders(NextResponse.redirect(home), request)
  }

  // Container health probes are answered here without touching any upstream
  // route handler or local database.
  const isHealthProbe = pathname === '/api/health'
    || (pathname === '/api/status' && request.nextUrl.searchParams.get('action') === 'health')
  if (isHealthProbe) {
    return addSecurityHeaders(
      NextResponse.json({ ok: true, service: 'kdo-command-center', upstream_runtime: 'disabled' }),
      request,
    )
  }

  // KDO mode: the upstream local API surface is disabled.
  // KCPG is the only browser-facing authority boundary. No upstream SQLite,
  // agent runtime, gateway, terminal/node-pty, filesystem, or exec API is served.
  if (pathname.startsWith('/api/')) {
    return addSecurityHeaders(
      NextResponse.json(
        {
          ok: false,
          code: 'KDO_UPSTREAM_RUNTIME_DISABLED',
          error: 'The upstream local API runtime is disabled in KDO Command Center.',
        },
        { status: 503 },
      ),
      request,
    )
  }

  // Page routes render the KDO adapter shell. Authentication is projected from
  // KCPG by the browser adapter. This app is not an authentication authority
  // and never redirects to an upstream login.
  const { response, nonce } = nextResponseWithNonce(request)
  return addSecurityHeaders(response, request, nonce)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|brand/).*)']
}
