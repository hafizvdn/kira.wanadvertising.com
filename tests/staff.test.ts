import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPrices, staffLogin } from '@/lib/prices'
import { clearStaff, deviceLabel, loadStaffCred, loadStaffName, saveStaffCred, STAFF_SESSION_DAYS } from '@/lib/staff'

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

const TOKEN = { kind: 'token' as const, value: 'a'.repeat(64) }

describe('staff session', () => {
  it('remembers the login for 30 days (or the server expiry, if sooner)', () => {
    const now = Date.UTC(2026, 11, 5)
    saveStaffCred(TOKEN, '', undefined, now)
    expect(loadStaffCred(now + 1000)).toEqual(TOKEN)
    expect(loadStaffCred(now + (STAFF_SESSION_DAYS + 1) * 864e5)).toBeNull()
    saveStaffCred(TOKEN, '', now + 864e5, now)
    expect(loadStaffCred(now + 2 * 864e5)).toBeNull()
  })
  it('reads a session saved by the older version (password) as a key login', () => {
    localStorage.setItem('wan-staff-v1', JSON.stringify({ key: 'oldpw', expires: Date.now() + 1e6 }))
    expect(loadStaffCred()).toEqual({ kind: 'key', value: 'oldpw' })
  })
  it('keeps the staff name after log out (prefills the login)', () => {
    saveStaffCred(TOKEN, 'Siti')
    clearStaff()
    expect(loadStaffName()).toBe('Siti')
  })
  it('log out forgets the login and the cached prices', () => {
    saveStaffCred(TOKEN)
    localStorage.setItem('wan-prices-v1', JSON.stringify({ prices: { 'sticker.white': 6 }, updatedAt: 1 }))
    clearStaff()
    expect(loadStaffCred()).toBeNull()
    expect(localStorage.getItem('wan-prices-v1')).toBeNull()
  })
})

describe('staffLogin', () => {
  it('sends password, name, device and login=1; stores prices; returns the token (not the password)', async () => {
    const f = reply({ ok: true, token: 'tok123', expires: 99, prices: { 'sticker.white': 6 } })
    vi.stubGlobal('fetch', f)
    const r = await staffLogin(URL_, 'p@ss', { name: 'Ali', device: 'iPhone · Safari' })
    expect(r).toEqual({ ok: true, cred: { kind: 'token', value: 'tok123' }, expires: 99 })
    const u = new URL(String((f.mock.calls[0] as unknown[])[0]))
    expect(Object.fromEntries(u.searchParams)).toEqual({ login: '1', key: 'p@ss', name: 'Ali', device: 'iPhone · Safari' })
    expect(JSON.parse(localStorage.getItem('wan-prices-v1')!).prices['sticker.white']).toBe(6)
  })
  it('old Apps Script (answers with prices) falls back to a password login', async () => {
    vi.stubGlobal('fetch', reply({ 'sticker.white': 6 }))
    expect(await staffLogin(URL_, 'pw')).toEqual({ ok: true, cred: { kind: 'key', value: 'pw' } })
  })
  it('wrong password and lockout are errors', async () => {
    vi.stubGlobal('fetch', reply({ ok: false, code: 'staff_auth', error: 'Incorrect staff password.' }))
    expect(await staffLogin(URL_, 'x')).toMatchObject({ ok: false, error: 'Incorrect staff password.' })
    vi.stubGlobal('fetch', reply({ ok: false, code: 'locked', error: 'Too many wrong passwords.' }))
    expect(await staffLogin(URL_, 'x')).toMatchObject({ ok: false, locked: true })
  })
  it('offline is reported as offline', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await staffLogin(URL_, 'x')).toMatchObject({ ok: false, offline: true })
  })
})

describe('fetchPrices with a login', () => {
  it('sends the token as ?token= and returns prices', async () => {
    const f = reply({ 'sticker.white': 6 })
    vi.stubGlobal('fetch', f)
    const r = await fetchPrices(URL_, { kind: 'token', value: 'tok' })
    expect(r.source).toBe('sheet')
    expect(r.prices['sticker.white']).toBe(6)
    expect(String((f.mock.calls[0] as unknown[])[0])).toBe(URL_ + '?token=tok')
  })
  it('old password sessions still send ?key=', async () => {
    const f = reply({ 'sticker.white': 6 })
    vi.stubGlobal('fetch', f)
    await fetchPrices(URL_, { kind: 'key', value: 'p@ss word' })
    expect(String((f.mock.calls[0] as unknown[])[0])).toBe(URL_ + '?key=p%40ss+word')
  })
  it.each(['token_invalid', 'login_required', 'staff_auth'])('%s → authFailed (back to the login screen)', async (code) => {
    vi.stubGlobal('fetch', reply({ ok: false, code, error: 'Please log in again.' }))
    const r = await fetchPrices(URL_, TOKEN)
    expect(r.authFailed).toBe(true)
    expect(r.source).toBe('defaults')
  })
  it('network error is not treated as logged out (offline keeps working)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    const r = await fetchPrices(URL_, TOKEN)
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
