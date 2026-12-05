import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPrices } from '@/lib/prices'
import { clearStaff, deviceLabel, loadStaffKey, loadStaffName, saveStaffKey, STAFF_SESSION_DAYS } from '@/lib/staff'

const URL_ = 'https://script.google.com/macros/s/TEST/exec'

function memoryStorage() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  }
}

beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()))
afterEach(() => vi.unstubAllGlobals())

const reply = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }))

describe('staff session', () => {
  it('remembers the password for 30 days', () => {
    const now = Date.UTC(2026, 11, 5)
    saveStaffKey('secret', now)
    expect(loadStaffKey(now + 1000)).toBe('secret')
    expect(loadStaffKey(now + (STAFF_SESSION_DAYS + 1) * 864e5)).toBeNull()
  })
  it('keeps the staff name after log out (prefills the login)', () => {
    saveStaffKey('secret', 'Siti')
    clearStaff()
    expect(loadStaffName()).toBe('Siti')
  })
  it('log out forgets the password and the cached prices', () => {
    saveStaffKey('secret')
    localStorage.setItem('wan-prices-v1', JSON.stringify({ prices: { 'sticker.white': 6 }, updatedAt: 1 }))
    clearStaff()
    expect(loadStaffKey()).toBeNull()
    expect(localStorage.getItem('wan-prices-v1')).toBeNull()
  })
})

describe('fetchPrices with staff password', () => {
  it('sends the password as ?key= and returns prices', async () => {
    const f = reply({ 'sticker.white': 6 })
    vi.stubGlobal('fetch', f)
    const r = await fetchPrices(URL_, 'p@ss word')
    expect(r.source).toBe('sheet')
    expect(r.prices['sticker.white']).toBe(6)
    expect(String((f.mock.calls[0] as unknown[])[0])).toBe(URL_ + '?key=p%40ss+word')
  })
  it('login sends name, device and login=1 for the Logins tab', async () => {
    const f = reply({ 'sticker.white': 6 })
    vi.stubGlobal('fetch', f)
    await fetchPrices(URL_, 'secret', { name: 'Ali', device: 'iPhone · Safari', login: true })
    const u = new URL(String((f.mock.calls[0] as unknown[])[0]))
    expect(Object.fromEntries(u.searchParams)).toEqual({ key: 'secret', name: 'Ali', device: 'iPhone · Safari', login: '1' })
  })
  it('wrong password → authFailed, no prices', async () => {
    vi.stubGlobal('fetch', reply({ ok: false, code: 'staff_auth', error: 'Incorrect staff password.' }))
    const r = await fetchPrices(URL_, 'nope')
    expect(r.authFailed).toBe(true)
    expect(r.source).toBe('defaults')
    expect(r.error).toMatch(/Incorrect/)
  })
  it('network error is not treated as a wrong password (offline keeps working)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    const r = await fetchPrices(URL_, 'secret')
    expect(r.authFailed).toBeFalsy()
    expect(r.error).toMatch(/Could not reach/)
  })
})

describe('deviceLabel', () => {
  it.each([
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', 'iPhone · Safari'],
    ['Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/117.0 Mobile Safari/537.36', 'Android · Samsung Internet'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0', 'Windows · Edge'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Mac · Chrome'],
  ])('%s', (ua, label) => expect(deviceLabel(ua)).toBe(label))
})
