import { clearCachedPrices } from './prices'

const STAFF_KEY = 'wan-staff-v1'
const NAME_KEY = 'wan-staff-name'
export const STAFF_SESSION_DAYS = 30

interface StaffSession { key: string; expires: number; name?: string }

function read(now: number): StaffSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(STAFF_KEY) ?? 'null') as StaffSession | null
    if (s && typeof s.key === 'string' && s.key && typeof s.expires === 'number' && s.expires > now) return s
    if (s) localStorage.removeItem(STAFF_KEY)
  } catch { /* ignore */ }
  return null
}

/** The saved staff password on this device, or null if none / expired. */
export function loadStaffKey(now = Date.now()): string | null {
  return read(now)?.key ?? null
}

/** Name of the logged-in staff member (also remembered after log out, to prefill the login form). */
export function loadStaffName(): string {
  try { return localStorage.getItem(NAME_KEY) ?? '' } catch { return '' }
}

export function saveStaffKey(key: string, name = '', now = Date.now()) {
  const s: StaffSession = { key, name, expires: now + STAFF_SESSION_DAYS * 24 * 60 * 60 * 1000 }
  try {
    localStorage.setItem(STAFF_KEY, JSON.stringify(s))
    if (name) localStorage.setItem(NAME_KEY, name)
  } catch { /* ignore */ }
}

/** Log out: forget the password and the prices stored on this device (the name stays for next login). */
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
