import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  applyTheme, parseTheme, readStoredTheme, resolveTheme, saveStoredTheme, skinOf, THEME_STORAGE_KEY,
  type ResolvedTheme, type ThemePreference,
} from './theme'

interface ThemeCtx {
  preference: ThemePreference
  theme: ResolvedTheme
  setTheme: (next: ThemePreference) => void
}

const ThemeContext = createContext<ThemeCtx | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>(readStoredTheme)
  const [now, setNow] = useState(Date.now)

  const theme = resolveTheme(preference, now)

  useEffect(() => {
    applyTheme(theme, skinOf(preference))
  }, [theme, preference])

  // Auto switches at 7 pm / 7 am Malaysia time while the app stays open.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) setPreference(parseTheme(e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setTheme = useCallback((next: ThemePreference) => {
    setPreference(next)
    saveStoredTheme(next)
  }, [])

  const value = useMemo(() => ({ preference, theme, setTheme }), [preference, theme, setTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme outside ThemeProvider')
  return ctx
}
