import type { StaffCred } from './staff'
import defaults from './defaults.json'

export type Prices = Record<string, number | null>

const CACHE_KEY = 'wan-prices-v1'
const OVERRIDE_KEY = 'wan-rate-overrides-v1'
/** WAN price sheet (Google Apps Script web app). VITE_PRICES_URL overrides it, e.g. for testing another sheet. */
export const DEFAULT_PRICES_URL =
  'https://script.google.com/macros/s/AKfycbyRPP3ULbA0XKmVLMySsMKAHoIGot-NVAZRdkcd1W_7sYjliUWMSVq8zXd8178vJNoz6Q/exec'
export const PRICES_URL: string = import.meta.env.VITE_PRICES_URL || DEFAULT_PRICES_URL

export const DEFAULT_PRICES: Prices = Object.fromEntries(
  Object.entries(defaults).filter(([k]) => !k.startsWith('_')) as [string, number | null][],
)

export interface PriceState {
  prices: Prices
  source: 'sheet' | 'cache' | 'defaults'
  updatedAt: number | null
  error?: string
  /** True when the sheet rejected the staff password (wrong, changed, or not set up). */
  authFailed?: boolean
}

const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined) return null
  const s = String(v).replace(/RM/i, '').replace(/,/g, '').trim()
  if (s === '' || s === '-') return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/** Minimal CSV parser (handles quoted fields). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  return rows
}

/**
 * Accepts either:
 *  - CSV / table rows with header `calculator,key,label,rate,...` (or `key,rate`)
 *  - JSON from Apps Script: `{ "sticker.white": 6, ... }` or `[{calculator,key,rate}, ...]`
 */
export function parsePrices(body: string): Prices {
  const out: Prices = {}
  const trimmed = body.trim()
  const fromRows = (rows: Record<string, unknown>[]) => {
    for (const r of rows) {
      const lower = Object.fromEntries(Object.entries(r).map(([k, v]) => [k.trim().toLowerCase(), v]))
      const key = String(lower.key ?? '').trim()
      if (!key) continue
      const cal = String(lower.calculator ?? '').trim().toLowerCase()
      const full = cal && !key.startsWith(cal + '.') ? `${cal}.${key}` : key
      out[full] = toNum(lower.rate ?? lower.value)
    }
  }
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const data = JSON.parse(trimmed)
    if (Array.isArray(data)) fromRows(data)
    else if (Array.isArray(data.rows)) fromRows(data.rows)
    else for (const [k, v] of Object.entries(data)) out[k] = toNum(v)
    return out
  }
  const [header, ...rest] = parseCsv(trimmed)
  const cols = header.map((h) => h.trim().toLowerCase())
  fromRows(rest.map((r) => Object.fromEntries(cols.map((c, i) => [c, r[i]]))))
  return out
}

export function loadCached(): PriceState {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null')
    if (c?.prices) return { prices: { ...DEFAULT_PRICES, ...c.prices }, source: 'cache', updatedAt: c.updatedAt }
  } catch { /* ignore */ }
  return { prices: DEFAULT_PRICES, source: 'defaults', updatedAt: null }
}

export function cachePrices(prices: Prices, updatedAt = Date.now()): PriceState {
  const merged = { ...DEFAULT_PRICES, ...prices }
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ prices: merged, updatedAt })) } catch { /* ignore */ }
  return { prices: merged, source: 'sheet', updatedAt }
}

export function clearCachedPrices() {
  try { localStorage.removeItem(CACHE_KEY) } catch { /* ignore */ }
}

export interface StaffInfo {
  /** Staff name typed at login (shown in the Logins tab). */
  name?: string
  /** Short device label, e.g. "iPhone · Safari". */
  device?: string
}

/** Sheet answers that mean "this device is not logged in (any more)". */
const AUTH_CODES = new Set(['staff_auth', 'staff_not_set', 'token_invalid', 'login_required'])

/** Loads prices with this device's login token (or, with an old Apps Script, the staff password). */
export async function fetchPrices(url = PRICES_URL, cred: StaffCred | null = null): Promise<PriceState> {
  if (!url) return { ...loadCached(), error: 'No price sheet connected (VITE_PRICES_URL not set)' }
  try {
    const u = new URL(url)
    if (cred) u.searchParams.set(cred.kind === 'token' ? 'token' : 'key', cred.value)
    const res = await fetch(u.toString(), { cache: 'no-store' })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const text = await res.text()
    if (text.trim().startsWith('{')) {
      const data = JSON.parse(text)
      if (data && data.ok === false) {
        return { ...loadCached(), authFailed: AUTH_CODES.has(data.code), error: String(data.error || 'Price sheet error') }
      }
    }
    return cachePrices(parsePrices(text))
  } catch (e) {
    return { ...loadCached(), error: 'Could not reach price sheet: ' + (e as Error).message }
  }
}

export type StaffLoginResult =
  | { ok: true; cred: StaffCred; expires?: number }
  | { ok: false; error: string; locked?: boolean; offline?: boolean }

/**
 * Staff login: the Apps Script checks the password (with a lockout after repeated wrong guesses),
 * logs it in the "Logins" tab and returns a per-device token plus the prices.
 */
export async function staffLogin(url = PRICES_URL, password: string, info: StaffInfo = {}): Promise<StaffLoginResult> {
  if (!url) return { ok: false, error: 'No price sheet connected (VITE_PRICES_URL not set)' }
  try {
    const u = new URL(url)
    u.searchParams.set('login', '1')
    u.searchParams.set('key', password)
    if (info.name) u.searchParams.set('name', info.name)
    if (info.device) u.searchParams.set('device', info.device)
    const res = await fetch(u.toString(), { cache: 'no-store' })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const text = await res.text()
    const data = text.trim().startsWith('{') ? JSON.parse(text) : null
    if (data && data.ok === false) {
      return { ok: false, error: String(data.error || 'Incorrect staff password.'), locked: data.code === 'locked' }
    }
    if (data && data.ok === true && typeof data.token === 'string' && data.token) {
      cachePrices(parsePrices(JSON.stringify(data.prices ?? {})))
      return { ok: true, cred: { kind: 'token', value: data.token }, expires: Number(data.expires) || undefined }
    }
    // Old Apps Script (no tokens yet): it answered with the prices themselves.
    cachePrices(parsePrices(text))
    return { ok: true, cred: { kind: 'key', value: password } }
  } catch (e) {
    return { ok: false, offline: true, error: 'Could not reach the price sheet. Check your internet and try again. (' + (e as Error).message + ')' }
  }
}

export const priceKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

/** Staff overrides remembered per device (like v1.4 board rates). */
export function loadOverrides(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(OVERRIDE_KEY) ?? '{}') } catch { return {} }
}
export function saveOverrides(o: Record<string, string>) {
  try { localStorage.setItem(OVERRIDE_KEY, JSON.stringify(o)) } catch { /* ignore */ }
}
