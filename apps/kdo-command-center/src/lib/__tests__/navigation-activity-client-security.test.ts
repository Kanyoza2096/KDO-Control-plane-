import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

describe('Navigation and activity client security contract', () => {
  it('routes targeted internal requests through the shared API client', () => {
    const navSource = readFileSync(
      join(process.cwd(), 'src/components/layout/nav-rail.tsx'),
      'utf8',
    )
    const activitySource = readFileSync(
      join(process.cwd(), 'src/components/panels/activity-feed-panel.tsx'),
      'utf8',
    )

    // KDO is the sole auth authority: the nav must not carry upstream logout
    // or settings mutations.
    expect(navSource).not.toContain('/api/auth/logout')
    expect(navSource).not.toContain('/api/settings')
    expect(navSource).not.toMatch(/fetch\(['"]\/api\//)

    expect(activitySource).toContain(
      "apiFetch<{ sessions?: SessionInfo[] }>('/api/sessions')",
    )
    expect(activitySource).not.toMatch(/fetch\(['"]\/api\/sessions/)
    expect(activitySource).toContain('/* silent */')
  })
})
