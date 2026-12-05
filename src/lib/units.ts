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
