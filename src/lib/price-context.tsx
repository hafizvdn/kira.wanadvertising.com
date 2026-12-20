import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { StaffCred } from './staff'
import { cachePrices, fetchPrices, loadCached, loadOverrides, saveOverrides, type Prices, type PriceState } from './prices'

interface Ctx extends PriceState {
  loading: boolean
  refresh: () => Promise<void>
  applyPrices: (prices: Prices, updatedAt?: number) => void
  overrides: Record<string, string>
  setOverride: (key: string, value: string | undefined) => void
  clearOverrides: () => void
}

const PriceContext = createContext<Ctx | null>(null)

export function PricesProvider({ children, cred, onAuthFailed }: {
  children: ReactNode
  /** This device's login, sent to the price sheet (null when staff login is bypassed). */
  cred: StaffCred | null
  /** Called when the sheet rejects the password (e.g. it was changed). */
  onAuthFailed: (message: string) => void
}) {
  const [state, setState] = useState<PriceState>(loadCached)
  const [loading, setLoading] = useState(false)
  const [overrides, setOverrides] = useState<Record<string, string>>(loadOverrides)

  const refresh = useCallback(async () => {
    setLoading(true)
    const next = await fetchPrices(undefined, cred)
    setLoading(false)
    if (next.authFailed && cred) { onAuthFailed(next.error ?? 'Please log in again.'); return }
    setState(next)
  }, [cred, onAuthFailed])

  useEffect(() => { void refresh() }, [refresh])

  const applyPrices = useCallback((prices: Prices, updatedAt?: number) => {
    setState(cachePrices(prices, updatedAt))
  }, [])

  const setOverride = useCallback((key: string, value: string | undefined) => {
    setOverrides((o) => {
      const n = { ...o }
      if (value === undefined) delete n[key]
      else n[key] = value
      saveOverrides(n)
      return n
    })
  }, [])

  const clearOverrides = useCallback(() => {
    setOverrides({})
    saveOverrides({})
  }, [])

  const value = useMemo(
    () => ({ ...state, loading, refresh, applyPrices, overrides, setOverride, clearOverrides }),
    [state, loading, refresh, applyPrices, overrides, setOverride, clearOverrides],
  )
  return <PriceContext.Provider value={value}>{children}</PriceContext.Provider>
}

export function usePrices() {
  const c = useContext(PriceContext)
  if (!c) throw new Error('usePrices outside PricesProvider')
  return c
}

export interface Rate {
  key: string
  sheet: number | null
  text: string
  value: number | null
  overridden: boolean
  editable: boolean
  setText: (t: string) => void
  setOverridden: (on: boolean) => void
}

/** A rate that comes from the sheet but can be overridden by staff (remembered on this device). */
export function useRate(key: string): Rate {
  const { prices, overrides, setOverride } = usePrices()
  const sheet = prices[key] ?? null
  const ov = overrides[key]
  const overridden = ov !== undefined && sheet !== null
  const editable = sheet === null || overridden
  const text = ov ?? (sheet === null ? '' : String(sheet))
  const n = text.trim() === '' ? NaN : Number(text)
  return {
    key, sheet, text, overridden, editable,
    value: editable ? (Number.isFinite(n) && n >= 0 ? n : null) : sheet,
    setText: (t) => setOverride(key, t),
    setOverridden: (on) => setOverride(key, on ? String(sheet ?? '') : undefined),
  }
}

/** Positive number from the sheet (markups, validity days); blank or 0 uses the fallback. */
export function usePrice(key: string, fallback: number): number {
  const v = usePrices().prices[key]
  return typeof v === 'number' && v > 0 ? v : fallback
}
