import type { Prices } from './prices'

export interface AdminRow {
  calculator: string
  key: string
  label: string
  rate: number | null
  note: string
}

export interface AdminResponse {
  ok: boolean
  rows?: AdminRow[]
  prices?: Prices
  updatedAt?: number
  error?: string
}

export const ADMIN_CATEGORIES = ['banner', 'sticker', 'board', 'signboard', 'quote'] as const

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

export interface AdminSession {
  url: string
  password: string
}

export function loadAdminSession(): AdminSession | null {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null')
    if (parsed && typeof parsed.url === 'string' && typeof parsed.password === 'string') {
      return { url: parsed.url, password: parsed.password }
    }
  } catch { /* ignore */ }
  return null
}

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
    if (!data.ok) return { ok: false, error: data.error || 'Request rejected by Apps Script.' }
    return {
      ...data,
      rows: Array.isArray(data.rows) ? data.rows.map(normalizeRow) : undefined,
    }
  } catch (e) {
    return { ok: false, error: 'Could not reach Apps Script: ' + (e as Error).message }
  }
}

export const adminLogin = (url: string, password: string) =>
  adminPost(url, { action: 'login', password })

export const adminSaveRows = (url: string, password: string, rows: AdminRow[]) =>
  adminPost(url, { action: 'save', password, rows })

export const adminDeleteRow = (url: string, password: string, calculator: string, key: string) =>
  adminPost(url, { action: 'delete', password, calculator, key })
