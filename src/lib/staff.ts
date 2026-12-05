import { clearCachedPrices } from './prices'

const STAFF_KEY = 'wan-staff-v1'
const NAME_KEY = 'wan-staff-name'
export const STAFF_SESSION_DAYS = 30

/**
 * How this device proves it is logged in:
 * - token: a random per-device token issued by the Apps Script at login (the password is not stored).
 * - key:   the staff password itself (only with an old Apps Script that does not issue tokens yet).
 */
export interface StaffCred { kind: 'token' | 'key'; value: string }

interface StaffSession { kind?: 'token' | 'key'; value?: string; key?: string; expires: number; name?: string }

function read(now: number): StaffCred | null {
  try {
    const s = JSON.parse(localStorage.getItem(STAFF_KEY) ?? 'null') as StaffSession | null
    if (s && typeof s.expires === 'number' && s.expires > now) {
      if ((s.kind === 'token' || s.kind === 'key') && typeof s.value === 'string' && s.value) return { kind: s.kind, value: s.value }
      if (typeof s.key === 'string' && s.key) return { kind: 'key', value: s.key } // saved by an older version
    }
    if (s) localStorage.removeItem(STAFF_KEY)
  } catch { /* ignore */ }
  return null
}

/** This device's login (token or, with an old script, the password), or null if none / expired. */
export function loadStaffCred(now = Date.now()): StaffCred | null {
  return read(now)
}

/** Name of the logged-in staff member (also remembered after log out, to prefill the login form). */
export function loadStaffName(): string {
  try { return localStorage.getItem(NAME_KEY) ?? '' } catch { return '' }
}

export function saveStaffCred(cred: StaffCred, name = '', expires?: number, now = Date.now()) {
  const max = now + STAFF_SESSION_DAYS * 24 * 60 * 60 * 1000
  const s: StaffSession = { kind: cred.kind, value: cred.value, name, expires: expires && expires > now ? Math.min(expires, max) : max }
  try {
    localStorage.setItem(STAFF_KEY, JSON.stringify(s))
    if (name) localStorage.setItem(NAME_KEY, name)
  } catch { /* ignore */ }
}

/** Log out: forget the login and the prices stored on this device (the name stays for next login). */
export function clearStaff() {
  try { localStorage.removeItem(STAFF_KEY) } catch { /* ignore */ }
  clearCachedPrices()
}

/** Short, human device label for the login log, e.g. "iPhone · Safari", "Windows · Chrome". */
export function deviceLabel(ua: string): string {
  const os =
    /iPhone/.test(ua) ? 'iPhone' :
    /iPad/.test(ua) ? 'iPad' :
    /Android/.test(ua) ? 'Android' :
    /Windows/.test(ua) ? 'Windows' :
    /Mac OS X|Macintosh/.test(ua) ? 'Mac' :
    /CrOS/.test(ua) ? 'Chromebook' :
    /Linux/.test(ua) ? 'Linux' : 'Other'
  const browser =
    /Edg\//.test(ua) ? 'Edge' :
    /SamsungBrowser/.test(ua) ? 'Samsung Internet' :
    /OPR\/|Opera/.test(ua) ? 'Opera' :
    /Firefox|FxiOS/.test(ua) ? 'Firefox' :
    /CriOS|Chrome\//.test(ua) ? 'Chrome' :
    /Safari\//.test(ua) ? 'Safari' : 'Browser'
  return `${os} · ${browser}`
}

export const currentDevice = () => (typeof navigator === 'undefined' ? '' : deviceLabel(navigator.userAgent))
