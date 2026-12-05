/** Multiply a value in this unit to get inches. */
export const UNITS = {
  in: { label: 'Inch', short: 'in', toIn: 1 },
  ft: { label: 'Feet', short: 'ft', toIn: 12 },
  cm: { label: 'Centimeter', short: 'cm', toIn: 1 / 2.54 },
  mm: { label: 'Millimeter', short: 'mm', toIn: 1 / 25.4 },
} as const

export type Unit = keyof typeof UNITS

export const toInches = (value: number, unit: Unit) => value * UNITS[unit].toIn

/** Convert a value between units, rounded to 6 dp like v1.4. */
export const convertUnit = (value: number, from: Unit, to: Unit) =>
  Number(((value * UNITS[from].toIn) / UNITS[to].toIn).toFixed(6))

export const money = (n: number, dp = 2) => 'RM ' + n.toLocaleString('en-MY', { minimumFractionDigits: dp, maximumFractionDigits: dp })
export const sqft = (n: number) => n.toFixed(2) + ' sqft'

/** Adjust a numeric input string by delta, clamped to min and free of float drift. */
export function stepNumber(raw: string, delta: number, min = 0, integer = false): string {
  const cur = raw.trim() === '' ? 0 : Number(raw)
  const base = Number.isFinite(cur) ? cur : 0
  const next = Math.max(min, base + delta)
  const clean = integer ? Math.round(next) : Math.round(next * 10000) / 10000
  return String(clean)
}
