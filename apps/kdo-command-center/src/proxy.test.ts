import { beforeEach, describe, expect, it, vi } from 'vitest'

interface RequestOptions {
  host?: string
  pathname?: string
  search?: string
  method?: string
  headers?: Record<string, string>
}

function makeRequest({
  host = 'localhost:3000',
  pathname = '/',
  search = '',
  method = 'GET',
  headers = {},
}: RequestOptions = {}) {
  const url = new URL(`http://${host}${pathname}${search}`)
  const nextUrl = Object.assign(url, { clone: () => new URL(url.toString()) })
  return {
    headers: new Headers({ host, ...headers }),
    nextUrl,
    method,
    cookies: { get: () => undefined },
  } as any
}

describe('KDO proxy boundary', () => {
  beforeEach(() => {
    vi.resetModules()
    ;(process.env as Record<string, string | undefined>).NODE_ENV = 'production'
    process.env.MC_ALLOWED_HOSTS = 'localhost,127.0.0.1'
    delete process.env.MC_ALLOW_ANY_HOST
  })

  it('blocks unrelated hosts in production', async () => {
    const { proxy } = await import('./proxy')
    const response = proxy(makeRequest({ host: 'evil.example.com', pathname: '/' }))
    expect(response.status).toBe(403)
  })

  it('answers the container health probe without upstream runtime', async () => {
    const { proxy } = await import('./proxy')
    const response = proxy(makeRequest({ pathname: '/api/health' }))
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      service: 'kdo-command-center',
      upstream_runtime: 'disabled',
    })
  })

  it('answers /api/status?action=health without upstream runtime', async () => {
    const { proxy } = await import('./proxy')
    const response = proxy(makeRequest({ pathname: '/api/status', search: '?action=health' }))
    expect(response.status).toBe(200)
  })

  it('disables every other upstream API route', async () => {
    const { proxy } = await import('./proxy')

    for (const pathname of ['/api/status?action=overview', '/api/auth/session', '/api/tasks', '/api/pty']) {
      const [path, search] = pathname.split('?')
      const response = proxy(makeRequest({
        pathname: path,
        search: search ? `?${search}` : '',
        headers: { 'x-api-key': 'mc_' + 'a1b2c3d4'.repeat(6) },
      }))
      expect(response.status, pathname).toBe(503)
      await expect(response.json(), pathname).resolves.toMatchObject({
        code: 'KDO_UPSTREAM_RUNTIME_DISABLED',
      })
    }
  })

  it('redirects upstream login, setup, and docs to the KDO shell', async () => {
    const { proxy } = await import('./proxy')
    for (const pathname of ['/login', '/setup', '/docs']) {
      const response = proxy(makeRequest({ pathname }))
      expect(response.status, pathname).toBe(307)
      expect(response.headers.get('location'), pathname).toBe('http://localhost:3000/')
    }
  })

  it('serves the KDO shell page', async () => {
    const { proxy } = await import('./proxy')
    const response = proxy(makeRequest({ pathname: '/monitor' }))
    expect(response.status).toBe(200)
  })
})
