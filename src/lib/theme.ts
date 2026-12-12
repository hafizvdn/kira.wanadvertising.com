/** Colour sets layered on Light or Dark; the value is the base mode each one builds on. */
export const THEME_SKINS = { sand: 'light', ivory: 'light', midnight: 'dark', contrast: 'dark' } as const
export type ThemeSkin = keyof typeof THEME_SKINS
export type ThemePreference = 'light' | 'dark' | 'auto' | ThemeSkin
/** The base mode: drives the `dark` class, so `dark:` styles work for every theme. */
export type ResolvedTheme = 'light' | 'dark'

const isSkin = (v: unknown): v is ThemeSkin => typeof v === 'string' && Object.hasOwn(THEME_SKINS, v)
export const skinOf = (pref: ThemePreference): ThemeSkin | null => (isSkin(pref) ? pref : null)

// v2: everyone who picked a fixed theme with the old toggle starts on Auto again.
export const THEME_STORAGE_KEY = 'wan-theme-v2'

export const THEME_META_COLOR: Record<ResolvedTheme, string> = {
  light: '#ffcc08',
  dark: '#1d1c19',
}

const SKIN_META_COLOR: Record<ThemeSkin, string> = {
  sand: '#ffcc08',
  ivory: '#d97757',
  midnight: '#111a2e',
  contrast: '#000000',
}

export function parseTheme(raw: string | null | undefined): ThemePreference {
  return raw === 'light' || raw === 'dark' || isSkin(raw) ? raw : 'auto'
}

/** Night in Malaysia (UTC+8, no daylight saving): 7 pm to 7 am. Keep in sync with index.html. */
export function isMalaysiaNight(now = Date.now()): boolean {
  const h = (new Date(now).getUTCHours() + 8) % 24
  return h >= 19 || h < 7
}

export function resolveTheme(pref: ThemePreference, now = Date.now()): ResolvedTheme {
  if (isSkin(pref)) return THEME_SKINS[pref]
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

export function applyTheme(resolved: ResolvedTheme, skin: ThemeSkin | null = null): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.style.colorScheme = resolved
  for (const s of Object.keys(THEME_SKINS)) root.classList.toggle(`theme-${s}`, s === skin)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', skin ? SKIN_META_COLOR[skin] : THEME_META_COLOR[resolved])
}
