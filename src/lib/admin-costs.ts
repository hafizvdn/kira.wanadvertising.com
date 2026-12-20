// Staff-only cost columns in the Inkjet Admin (client's Admin: Supplier, Material, Ink / labour, Transport).
// Costs only feed Total cost, Margin % and Profit; no calculator reads them.
// Each row's cost mode and prefilled costs are declared in the Inkjet price list.
import { INKJET_TILES } from './admin-inkjet-tiles'
import type { CostField, CostMode } from './pricing/inkjet-price-list'

export const COST_FIELDS = {
  full: ['supplier', 'material', 'ink', 'transport'],
  material: ['material', 'transport'],
  none: [],
} as const satisfies Record<CostMode, readonly CostField[]>

/** Cost key of a price row (row id = key prefix). */
export const costKey = (base: string, f: CostField) => `${base}.cost.${f}`

/** Total cost = sum of the cost boxes that have a value; null when none do (client: acost). */
export function totalCost(values: (number | null | undefined)[]): number | null {
  const v = values.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
  return v.length ? v.reduce((a, b) => a + b, 0) : null
}

/** Margin on the selling price, (price - cost) / price; null without a cost or price (client: amg). */
export const marginOf = (price: number | null | undefined, cost: number | null) =>
  cost === null || !price ? null : (price - cost) / price

/** Price that gives margin `pct` on `cost` (client Admin: cost / (1 - m); under RM 1 rounds to 3 decimals, else 2). */
export function priceForMargin(cost: number, pct: number): number | null {
  if (!(cost > 0) || !Number.isFinite(pct) || pct < 0 || pct >= 100) return null
  const v = cost / (1 - pct / 100)
  const k = v < 1 ? 1000 : 100
  return Math.round(v * k) / k
}

/** Client colours: green 30% and above, orange 10 to 30%, red under 10%. */
export const marginTone = (m: number) => (m >= 0.3 ? 'good' : m >= 0.1 ? 'warn' : 'bad')

/** Every cost key the Inkjet tiles show, with its prefilled value (undefined = empty until Along enters it). */
export const INKJET_COST_KEYS: ReadonlyMap<string, number | undefined> = (() => {
  const out = new Map<string, number | undefined>()
  for (const tile of INKJET_TILES) for (const tab of tile.tabs) for (const panel of tab.panels) for (const g of panel.groups) {
    for (const r of g.rows) for (const f of COST_FIELDS[r.costs]) out.set(costKey(r.id, f), r.costDefaults[f])
  }
  return out
})()

/** Cost keys of one tile (for its edited badge). */
export function tileCostKeys(tile: (typeof INKJET_TILES)[number]): string[] {
  const keys: string[] = []
  for (const tab of tile.tabs) for (const panel of tab.panels) for (const g of panel.groups) for (const r of g.rows) {
    for (const f of COST_FIELDS[r.costs]) keys.push(costKey(r.id, f))
  }
  return keys
}
