export type ThemePreference = 'light' | 'dark' | 'auto'
export type ResolvedTheme = 'light' | 'dark'

// v2: everyone who picked a fixed theme with the old toggle starts on Auto again.
export const THEME_STORAGE_KEY = 'wan-theme-v2'

export const THEME_META_COLOR: Record<ResolvedTheme, string> = {
  light: '#ffcc08',
  dark: '#1d1c19',
}

export function parseTheme(raw: string | null | undefined): ThemePreference {
  return raw === 'light' || raw === 'dark' ? raw : 'auto'
}

/** Night in Malaysia (UTC+8, no daylight saving): 7 pm to 7 am. Keep in sync with index.html. */
export function isMalaysiaNight(now = Date.now()): boolean {
  const h = (new Date(now).getUTCHours() + 8) % 24
  return h >= 19 || h < 7
}

export function resolveTheme(pref: ThemePreference, now = Date.now()): ResolvedTheme {
  if (pref === 'light' || pref === 'dark') return pref
  return isMalaysiaNight(now) ? 'dark' : 'light'
}

export function readStoredTheme(): ThemePreference {
  try {
    return parseTheme(localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return 'auto'
  }
}

export function saveStoredTheme(pref: ThemePreference): void {
  try {
    if (pref === 'auto') localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, pref)
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

export function applyTheme(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.style.colorScheme = resolved
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_META_COLOR[resolved])
}
