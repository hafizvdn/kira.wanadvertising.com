import { clearCachedPrices } from './prices'

const STAFF_KEY = 'wan-staff-v1'
export const STAFF_SESSION_DAYS = 30

interface StaffSession { key: string; expires: number }

/** The saved staff password on this device, or null if none / expired. */
export function loadStaffKey(now = Date.now()): string | null {
  try {
    const s = JSON.parse(localStorage.getItem(STAFF_KEY) ?? 'null') as StaffSession | null
    if (s && typeof s.key === 'string' && s.key && typeof s.expires === 'number' && s.expires > now) return s.key
    if (s) localStorage.removeItem(STAFF_KEY)
  } catch { /* ignore */ }
  return null
}

export function saveStaffKey(key: string, now = Date.now()) {
  const s: StaffSession = { key, expires: now + STAFF_SESSION_DAYS * 24 * 60 * 60 * 1000 }
  try { localStorage.setItem(STAFF_KEY, JSON.stringify(s)) } catch { /* ignore */ }
}

/** Log out: forget the password and the prices stored on this device. */
export function clearStaff() {
  try { localStorage.removeItem(STAFF_KEY) } catch { /* ignore */ }
  clearCachedPrices()
}
