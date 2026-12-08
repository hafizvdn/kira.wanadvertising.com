import type { Prices } from './prices'

export interface AdminRow {
  calculator: string
  key: string
  label: string
  rate: number | null
  note: string
}

export interface LoginEntry {
  time: number
  name: string
  ok: boolean
  /** The Result column, e.g. "✅ Success", "❌ Wrong password", "🔑 Admin login", "🚫 Locked 15 min". */
  result: string
  device: string
}

export interface StaffSessionInfo {
  id: string
  name: string
  device: string
  created: number
  expires: number
}

export interface AdminResponse {
  ok: boolean
  code?: string
  token?: string
  expires?: number
  logins?: LoginEntry[]
  sessions?: StaffSessionInfo[]
  removed?: number
  rows?: AdminRow[]
  prices?: Prices
  updatedAt?: number
  error?: string
}

export const ADMIN_CATEGORIES = ['inkjet', 'sticker', 'board', 'signboard', 'essentials', 'quote', 'banner'] as const

const SESSION_KEY = 'wan-admin-session-v1'

export function rowFullKey(row: Pick<AdminRow, 'calculator' | 'key'>): string {
  const c = row.calculator.trim().toLowerCase()
  const k = row.key.trim()
  if (!k) return ''
  return c && !k.startsWith(c + '.') ? `${c}.${k}` : k
}

export function normalizeRow(raw: Partial<AdminRow>): AdminRow {
  const rate = raw.rate === null || raw.rate === undefined || String(raw.rate).trim() === ''
    ? null
    : Number(raw.rate)
  return {
    calculator: String(raw.calculator ?? '').trim().toLowerCase(),
    key: String(raw.key ?? '').trim(),
    label: String(raw.label ?? '').trim(),
    rate: rate !== null && Number.isFinite(rate) ? rate : null,
    note: String(raw.note ?? '').trim(),
  }
}

export function parseRateInput(raw: string): { valid: boolean; value: number | null } {
  const s = raw.trim()
  if (s === '') return { valid: true, value: null }
  const n = Number(s)
  if (!Number.isFinite(n) || n < 0) return { valid: false, value: null }
  return { valid: true, value: n }
}

export function diffRows(original: AdminRow[], draft: AdminRow[]): AdminRow[] {
  const byId = new Map(original.map((r) => [rowFullKey(r), r]))
  return draft.filter((row) => {
    const prev = byId.get(rowFullKey(row))
    if (!prev) return true
    return prev.rate !== row.rate || prev.label !== row.label || prev.note !== row.note
  })
}

/** How admin requests prove themselves: a 12-hour token (current script) or the password (old script). */
export interface AdminAuth {
  token?: string
  password?: string
}

export interface AdminSession extends AdminAuth {
  url: string
}

export function loadAdminSession(): AdminSession | null {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null')
    if (parsed && typeof parsed.url === 'string') {
      if (typeof parsed.token === 'string' && parsed.token) return { url: parsed.url, token: parsed.token }
      if (typeof parsed.password === 'string' && parsed.password) return { url: parsed.url, password: parsed.password }
    }
  } catch { /* ignore */ }
  return null
}

/** Token if we have one; otherwise the password (only an old script accepts that for non-login actions). */
const authFields = (auth: AdminAuth) => (auth.token ? { token: auth.token } : { password: auth.password ?? '' })

export function saveAdminSession(session: AdminSession | null): void {
  try {
    if (!session) sessionStorage.removeItem(SESSION_KEY)
    else sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch { /* ignore */ }
}

async function adminPost(url: string, payload: Record<string, unknown>): Promise<AdminResponse> {
  const endpoint = url.trim()
  if (!endpoint) {
    return { ok: false, error: 'No Apps Script URL configured. Set VITE_PRICES_URL or enter your /exec URL.' }
  }
  try {
    // Use text/plain so the browser sends a CORS simple request without OPTIONS preflight
    // (Google Apps Script web apps do not support CORS preflight).
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    })
    const text = await res.text()
    let data: AdminResponse
    try {
      data = JSON.parse(text) as AdminResponse
    } catch {
      return {
        ok: false,
        error: res.ok
          ? 'Unexpected response from Apps Script. Make sure you deployed docs/apps-script.gs as a Web App (Anyone).'
          : `HTTP ${res.status} from Apps Script endpoint.`,
      }
    }
    if (!data.ok) return { ok: false, code: data.code, error: data.error || 'Request rejected by Apps Script.' }
    return {
      ...data,
      rows: Array.isArray(data.rows) ? data.rows.map(normalizeRow) : undefined,
    }
  } catch (e) {
    return { ok: false, error: 'Could not reach Apps Script: ' + (e as Error).message }
  }
}

/** Unlock with the admin password. The current script answers with a token used for everything after. */
export const adminLogin = (url: string, password: string, device = '') =>
  adminPost(url, { action: 'login', password, device })

/** Reload rows with an existing session (token, or password with an old script). */
export const adminList = (url: string, auth: AdminAuth) =>
  auth.token ? adminPost(url, { action: 'list', ...authFields(auth) }) : adminLogin(url, auth.password ?? '')

export const adminSaveRows = (url: string, auth: AdminAuth, rows: AdminRow[]) =>
  adminPost(url, { action: 'save', ...authFields(auth), rows })

export const adminDeleteRow = (url: string, auth: AdminAuth, calculator: string, key: string) =>
  adminPost(url, { action: 'delete', ...authFields(auth), calculator, key })

const NEEDS_NEW_SCRIPT = 'This needs the latest Apps Script. Paste docs/apps-script.gs and deploy a New version.'

/** Logged-in staff devices. */
export async function adminSessions(url: string, auth: AdminAuth): Promise<AdminResponse> {
  const res = await adminPost(url, { action: 'sessions', ...authFields(auth) })
  if (!res.ok) return /unknown action/i.test(res.error ?? '') ? { ok: false, error: NEEDS_NEW_SCRIPT } : res
  if (!Array.isArray(res.sessions)) return { ok: false, error: NEEDS_NEW_SCRIPT }
  return res
}

/** Log out one staff device (id) or every staff device (all). */
export const adminRevoke = (url: string, auth: AdminAuth, target: { id: string } | { all: true }) =>
  adminPost(url, { action: 'revoke', ...authFields(auth), ...target })

export async function adminLogins(url: string, auth: AdminAuth, limit = 200): Promise<AdminResponse> {
  const res = await adminPost(url, { action: 'logins', ...authFields(auth), limit })
  if (!res.ok) {
    if (/unknown action/i.test(res.error ?? '')) {
      return { ok: false, error: 'Login history needs the latest Apps Script. Paste docs/apps-script.gs and deploy a New version.' }
    }
    return res
  }
  if (!Array.isArray(res.logins)) {
    return { ok: false, error: 'Login history needs the latest Apps Script. Paste docs/apps-script.gs and deploy a New version.' }
  }
  return { ...res, logins: res.logins.map((l) => ({
    time: Number(l.time) || 0,
    name: String(l.name ?? ''),
    ok: Boolean(l.ok),
    result: String(l.result ?? (l.ok ? '✅ Success' : '❌ Wrong password')),
    device: String(l.device ?? ''),
  })) }
}

export interface StaffSummary {
  name: string
  lastLogin: number | null
  lastDevice: string
  successes: number
  failures: number
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

/** Groups login entries by name (case-insensitive) and counts recent wrong passwords. */
export const isLockout = (e: LoginEntry) => e.result.startsWith('🚫')
export const isAdminEntry = (e: LoginEntry) => /admin/i.test(e.result)

export function summarizeLogins(entries: LoginEntry[], now = Date.now()): { staff: StaffSummary[]; failedLastWeek: number; lockoutsLastWeek: number } {
  const byName = new Map<string, StaffSummary>()
  let failedLastWeek = 0
  let lockoutsLastWeek = 0
  for (const e of entries) {
    const recent = now - e.time <= WEEK_MS
    if (isLockout(e)) { if (recent) lockoutsLastWeek++; continue }
    if (!e.ok && recent) failedLastWeek++
    if (isAdminEntry(e)) continue
    const id = e.name.trim().toLowerCase()
    let s = byName.get(id)
    if (!s) {
      s = { name: e.name.trim() || '(no name)', lastLogin: null, lastDevice: '', successes: 0, failures: 0 }
      byName.set(id, s)
    }
    if (e.ok) {
      s.successes++
      if (s.lastLogin === null || e.time > s.lastLogin) { s.lastLogin = e.time; s.lastDevice = e.device }
    } else {
      s.failures++
    }
  }
  const staff = [...byName.values()].sort((a, b) => (b.lastLogin ?? -1) - (a.lastLogin ?? -1))
  return { staff, failedLastWeek, lockoutsLastWeek }
}

export function timeAgo(t: number, now = Date.now()): string {
  const m = Math.round((now - t) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  return d < 30 ? `${d}d ago` : new Date(t).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
}
