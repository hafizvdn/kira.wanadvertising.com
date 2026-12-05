/**
 * Runs the real docs/apps-script.gs against in-memory fakes of the Google services,
 * to check the lockout, the login tokens and the admin actions end to end.
 */
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { beforeEach, describe, expect, it } from 'vitest'

const SRC = readFileSync(new URL('../docs/apps-script.gs', import.meta.url), 'utf8')

type Json = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

function makeScript(passwords = { STAFF_PASSWORD: 'kopi-banner-harimau-77', ADMIN_PASSWORD: 'admin-very-secret-99' }) {
  const props = new Map<string, string>(Object.entries(passwords))
  const cache = new Map<string, string>()
  let clock = Date.UTC(2026, 11, 5, 9)
  const sheets: Record<string, unknown[][]> = {
    Prices: [['calculator', 'key', 'label', 'rate', 'note'], ['sticker', 'white', 'White', 6, '']],
  }
  const sheetApi = (name: string) => {
    const rows = sheets[name]
    return {
      getDataRange: () => ({ getValues: () => rows.map((r) => [...r]) }),
      appendRow: (r: unknown[]) => void rows.push(r),
      setFrozenRows() {},
      getRange: (r: number | string, _c?: number, n = 1) => ({
        setNumberFormat() {},
        getValues: () => rows.slice(Number(r) - 1, Number(r) - 1 + n).map((x) => [...x]),
      }),
      getLastRow: () => rows.length,
      deleteRows: (start: number, n: number) => void rows.splice(start - 1, n),
    }
  }
  const RealDate = Date
  class FakeDate extends RealDate {
    constructor(...a: unknown[]) { if (a.length) super(...(a as [number])); else super(clock) }
    static now() { return clock }
  }
  const g: Json = {
    Date: FakeDate,
    JSON, Math, Number, String, Object, Array, isFinite,
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k: string) => props.get(k) ?? null,
      setProperty: (k: string, v: string) => void props.set(k, v),
      deleteProperty: (k: string) => void props.delete(k),
      getProperties: () => Object.fromEntries(props),
    }) },
    CacheService: { getScriptCache: () => ({
      get: (k: string) => cache.get(k) ?? null,
      put: (k: string, v: string) => void cache.set(k, v),
      remove: (k: string) => void cache.delete(k),
    }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (_a: string, s: string) => [...createHash('sha256').update(s, 'utf8').digest()].map((b) => (b > 127 ? b - 256 : b)),
      getUuid: () => randomUUID(),
    },
    SpreadsheetApp: { getActive: () => ({
      getSheetByName: (n: string) => (sheets[n] ? sheetApi(n) : null),
      insertSheet: (n: string) => { sheets[n] = []; return sheetApi(n) },
    }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t: string) => ({ setMimeType: () => ({ text: t }) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  }
  vm.createContext(g)
  vm.runInContext(SRC, g)
  const get = (p: Json): Json => JSON.parse(g.doGet({ parameter: p }).text)
  const post = (b: Json): Json => JSON.parse(g.doPost({ postData: { contents: JSON.stringify(b) } }).text)
  return {
    get, post, props, sheets,
    advance: (ms: number) => { clock += ms },
    // Cache entries expire in real Apps Script; emulate it for the lock/fail keys.
    expireCache: () => cache.clear(),
    logResults: () => (sheets.Logins ?? []).slice(1).map((r) => r[2]),
  }
}

let s: ReturnType<typeof makeScript>
beforeEach(() => { s = makeScript() })
const STAFF = 'kopi-banner-harimau-77'
const ADMIN = 'admin-very-secret-99'

describe('staff login', () => {
  it('issues a token and the token loads prices; the password itself does not', () => {
    const r = s.get({ login: '1', key: STAFF, name: 'Ali', device: 'iPhone · Safari' })
    expect(r.ok).toBe(true)
    expect(r.token).toMatch(/^[0-9a-f]{64}$/)
    expect(r.prices['sticker.white']).toBe(6)
    expect(s.get({ token: r.token })['sticker.white']).toBe(6)
    expect(s.get({ key: STAFF })).toMatchObject({ ok: false, code: 'login_required' })
    expect(s.get({})).toMatchObject({ ok: false, code: 'login_required' })
    // only the hash of the token is stored
    expect([...s.props.keys()].some((k) => k.includes(r.token))).toBe(false)
    expect(s.logResults()).toEqual(['✅ Success'])
  })
  it('rejects made-up tokens', () => {
    expect(s.get({ token: 'f'.repeat(64) })).toMatchObject({ ok: false, code: 'token_invalid' })
  })
  it('locks password logins after 10 wrong guesses, but logged-in devices keep working', () => {
    const { token } = s.get({ login: '1', key: STAFF, name: 'Ali' })
    for (let i = 0; i < 9; i++) expect(s.get({ login: '1', key: 'guess' + i })).toMatchObject({ code: 'staff_auth' })
    expect(s.get({ login: '1', key: 'guess9' })).toMatchObject({ code: 'staff_auth' })
    // now locked: even the right password is refused, and attempts are not logged any more
    const before = s.logResults().length
    expect(s.get({ login: '1', key: STAFF })).toMatchObject({ ok: false, code: 'locked' })
    for (let i = 0; i < 50; i++) s.get({ login: '1', key: 'flood' + i })
    expect(s.logResults().length).toBe(before)
    expect(s.logResults().filter((r) => r === '❌ Wrong password')).toHaveLength(10)
    expect(s.logResults().at(-1)).toBe('🚫 Locked 15 min')
    expect(s.get({ token })['sticker.white']).toBe(6)
    // after the lock expires, the right password works again
    s.advance(16 * 60_000); s.expireCache()
    expect(s.get({ login: '1', key: STAFF }).ok).toBe(true)
  })
  it('changing STAFF_PASSWORD logs out every staff device', () => {
    const { token } = s.get({ login: '1', key: STAFF })
    s.props.set('STAFF_PASSWORD', 'new-password-2027')
    expect(s.get({ token })).toMatchObject({ code: 'token_invalid' })
  })
  it('tokens expire after 30 days', () => {
    const { token } = s.get({ login: '1', key: STAFF })
    s.advance(31 * 864e5)
    expect(s.get({ token })).toMatchObject({ code: 'token_invalid' })
  })
})

describe('admin', () => {
  it('password only unlocks; everything else needs the admin token', () => {
    const r = s.post({ action: 'login', password: ADMIN, device: 'Mac · Chrome' })
    expect(r.ok).toBe(true)
    expect(r.token).toMatch(/^[0-9a-f]{64}$/)
    expect(s.post({ action: 'list', password: ADMIN })).toMatchObject({ code: 'admin_session' })
    expect(s.post({ action: 'list', token: r.token }).ok).toBe(true)
    // a staff token is not an admin token
    const staff = s.get({ login: '1', key: STAFF }).token
    expect(s.post({ action: 'list', token: staff })).toMatchObject({ code: 'admin_session' })
    expect(s.logResults()).toEqual(['🔑 Admin login', '✅ Success'])
  })
  it('locks after 10 wrong admin passwords and logs them', () => {
    for (let i = 0; i < 10; i++) s.post({ action: 'login', password: 'nope' + i })
    expect(s.post({ action: 'login', password: ADMIN })).toMatchObject({ code: 'locked' })
    expect(s.logResults().filter((r) => r === '❌ Wrong admin password')).toHaveLength(10)
    // the staff login is a separate lock
    expect(s.get({ login: '1', key: STAFF }).ok).toBe(true)
  })
  it('lists logged-in staff devices and logs out one or all', () => {
    const admin = s.post({ action: 'login', password: ADMIN }).token
    const ali = s.get({ login: '1', key: STAFF, name: 'Ali', device: 'iPhone · Safari' }).token
    const siti = s.get({ login: '1', key: STAFF, name: 'Siti', device: 'Android · Chrome' }).token
    const list = s.post({ action: 'sessions', token: admin }).sessions
    expect(list.map((d: Json) => d.name).sort()).toEqual(['Ali', 'Siti'])
    expect(JSON.stringify(list)).not.toContain(ali)
    const aliId = list.find((d: Json) => d.name === 'Ali').id
    expect(s.post({ action: 'revoke', token: admin, id: aliId }).removed).toBe(1)
    expect(s.get({ token: ali })).toMatchObject({ code: 'token_invalid' })
    expect(s.get({ token: siti })['sticker.white']).toBe(6)
    expect(s.post({ action: 'revoke', token: admin, all: true }).removed).toBe(1)
    expect(s.get({ token: siti })).toMatchObject({ code: 'token_invalid' })
    // the admin session itself survives "log out all devices"
    expect(s.post({ action: 'list', token: admin }).ok).toBe(true)
  })
  it('login history marks admin and lockout rows', () => {
    const admin = s.post({ action: 'login', password: ADMIN }).token
    s.get({ login: '1', key: 'wrong', name: 'X' })
    const logins = s.post({ action: 'logins', token: admin }).logins
    expect(logins.map((l: Json) => [l.result, l.ok])).toEqual([['❌ Wrong password', false], ['🔑 Admin login', true]])
  })
})
