import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPrices } from '@/lib/prices'
import { clearStaff, loadStaffKey, saveStaffKey, STAFF_SESSION_DAYS } from '@/lib/staff'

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
