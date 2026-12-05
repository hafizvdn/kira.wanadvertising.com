import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminLogins, summarizeLogins, timeAgo, type LoginEntry } from '@/lib/admin'

const H = 3600_000
const NOW = Date.UTC(2026, 11, 5, 12)
const e = (h: number, name: string, ok: boolean, device = 'iPhone · Safari', result = ok ? '✅ Success' : '❌ Wrong password'): LoginEntry =>
  ({ time: NOW - h * H, name, ok, device, result })

describe('summarizeLogins', () => {
  it('groups by name, keeps the latest successful device and counts failures', () => {
    const { staff, failedLastWeek, lockoutsLastWeek } = summarizeLogins([
      e(1, 'Ali', true, 'Windows · Chrome'),
      e(30, 'ali ', true, 'iPhone · Safari'),
      e(2, 'Siti', false),
      e(3, 'Siti', true, 'Android · Chrome'),
      e(24 * 10, 'Hacker', false),
      e(4, 'Staff login', false, '10 wrong passwords', '🚫 Locked 15 min'),
      e(5, 'Admin', true, 'Mac · Chrome', '🔑 Admin login'),
    ], NOW)
    expect(staff.map((s) => s.name)).toEqual(['Ali', 'Siti', 'Hacker'])
    expect(staff[0]).toMatchObject({ successes: 2, failures: 0, lastDevice: 'Windows · Chrome', lastLogin: NOW - H })
    expect(staff[1]).toMatchObject({ successes: 1, failures: 1, lastDevice: 'Android · Chrome' })
    expect(staff[2]).toMatchObject({ successes: 0, failures: 1, lastLogin: null })
    expect(failedLastWeek).toBe(1) // the 10-day-old failure is not counted
    expect(lockoutsLastWeek).toBe(1) // lockout and admin rows are not shown as people
  })
  it('timeAgo', () => {
    expect(timeAgo(NOW - 20_000, NOW)).toBe('just now')
    expect(timeAgo(NOW - 5 * 60_000, NOW)).toBe('5m ago')
    expect(timeAgo(NOW - 3 * H, NOW)).toBe('3h ago')
    expect(timeAgo(NOW - 50 * H, NOW)).toBe('2d ago')
  })
})

describe('adminLogins', () => {
  afterEach(() => vi.unstubAllGlobals())
  const reply = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body)))

  it('posts action=logins with the admin password', async () => {
    const f = reply({ ok: true, logins: [{ time: NOW, name: 'Ali', ok: true, device: 'Mac · Chrome' }] })
    vi.stubGlobal('fetch', f)
    const res = await adminLogins('https://x/exec', { token: 'admintok' })
    const body = JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body))
    expect(body).toMatchObject({ action: 'logins', token: 'admintok' })
    expect(body.password).toBeUndefined()
    expect(res.logins).toEqual([{ time: NOW, name: 'Ali', ok: true, result: '✅ Success', device: 'Mac · Chrome' }])
  })
  it('asks to update the Apps Script when the action is unknown', async () => {
    vi.stubGlobal('fetch', reply({ ok: false, error: 'Unknown action: logins' }))
    const res = await adminLogins('https://x/exec', { password: 'adminpw' })
    expect(res.ok).toBe(false)
    expect(res.error).toMatch(/latest Apps Script/)
  })
})
