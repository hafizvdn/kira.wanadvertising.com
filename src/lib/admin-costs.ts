// Staff-only cost columns in the Inkjet Admin (client's Admin: Supplier, Material, Ink / labour, Transport).
// Costs only feed Total cost, Margin % and Profit; no calculator reads them.
import { INKJET_TILES, rowCostMode, type CostMode, type TileRow } from './admin-inkjet-tiles'

export const COST_FIELDS = {
  full: ['supplier', 'material', 'ink', 'transport'],
  material: ['material', 'transport'],
  none: [],
} as const satisfies Record<CostMode, readonly string[]>
export type CostField = (typeof COST_FIELDS)['full'][number]

/** Sheet key prefix of a row's costs: the single key, or the Retail key without ".retail". */
export const rowBase = (r: TileRow) => r.single ?? r.retail!.replace(/\.retail$/, '')
export const costKey = (base: string, f: CostField) => `${base}.cost.${f}`

/** Total cost = sum of the cost boxes that have a value; null when none do (client: acost). */
export function totalCost(values: (number | null | undefined)[]): number | null {
  const v = values.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
  return v.length ? v.reduce((a, b) => a + b, 0) : null
}

/** Margin on the selling price, (price - cost) / price; null without a cost or price (client: amg). */
export const marginOf = (price: number | null | undefined, cost: number | null) =>
  cost === null || !price ? null : (price - cost) / price

/** Client colours: green 30% and above, orange 10 to 30%, red under 10%. */
export const marginTone = (m: number) => (m >= 0.3 ? 'good' : m >= 0.1 ? 'warn' : 'bad')

// --- Prefilled costs (client README §33-35). shortcut: 4ft rolls are 50in wide (matches Magnet RM 1.1819), 10ft rolls taken
// as exactly 10ft; Along's live numbers may differ slightly, edit them in Admin.
const FT_PER_M = 3.28084
const roll = (price: number, widthFt: number, lengthM: number) => price / (widthFt * lengthM * FT_PER_M)
const W4 = 50 / 12
const ROLL_COST: Record<string, number> = {
  tarp340: roll(345.2, 10, 70),
  tarp380: roll(367.6, 10, 50),
  tarp440: roll(445.9, 10, 50),
  tarp510: roll(646.7, 10, 50),
  blackback440: roll(471.8, 10, 50),
  mesh380: roll(629.6, 10, 50),
  syn180: roll(146.4, W4, 50),
  syn210: roll(165.2, W4, 50),
  canvas400: roll(235.9, W4, 30),
}
const MAGNET = roll(484.7, W4, 30)
const r4 = (n: number) => Math.round(n * 10000) / 10000

function defaultsFor(base: string): Partial<Record<CostField, number>> {
  const p = base.split('.')
  const matAndTransport = (m: number) => ({ material: r4(m), transport: r4(m * 0.1) })
  if (p[1] === 'print') {
    if (p[2] === 'solvent720' && p[3] === 'tarp510') return { supplier: 0.82 } // outsourced (README §32-33)
    return ROLL_COST[p[3]] ? matAndTransport(ROLL_COST[p[3]]) : {}
  }
  if (p[1] === 'ws') return ROLL_COST[p[2]] ? matAndTransport(ROLL_COST[p[2]]) : {}
  if (p[1] === 'fabric') return { material: 4 } // supplier price incl. finishing, no transport
  if (p[1] === 'magnetic' && p[2] === 'uv') return matAndTransport(MAGNET) // client sets magnet cost on the UV rows too
  const finishing: Record<string, number> = {
    'inkjet.finish.wood_ft': 0.16, // per ft, average of the 5 wood pieces (0.25 / 1.5ft ... 0.75 / 4ft)
    'inkjet.finish.pipe': 0.26,
    'inkjet.finish.pipe_cap': 0.22, // 2 caps per pipe
    'inkjet.finish.eyelet': 0.032,
    'inkjet.finish.nail_wire': 0.02, // nail 0.02, wire 0.0168: one row prices both
    'inkjet.finish.string_ft': 0.042, // README: 0.105 per ft = cost × 250%
  }
  return base in finishing ? matAndTransport(finishing[base]) : {}
}

/** Every cost key the Inkjet tiles show, with its prefilled value (undefined = empty until Along enters it). */
export const INKJET_COST_KEYS: ReadonlyMap<string, number | undefined> = (() => {
  const out = new Map<string, number | undefined>()
  for (const tile of INKJET_TILES) for (const tab of tile.tabs) for (const panel of tab.panels) for (const g of panel.groups) {
    for (const r of g.rows) {
      const base = rowBase(r)
      const d = defaultsFor(base)
      for (const f of COST_FIELDS[rowCostMode(panel, r)]) out.set(costKey(base, f), d[f])
    }
  }
  return out
})()

/** Cost keys of one tile (for its edited badge). */
export function tileCostKeys(tile: (typeof INKJET_TILES)[number]): string[] {
  const keys: string[] = []
  for (const tab of tile.tabs) for (const panel of tab.panels) for (const g of panel.groups) for (const r of g.rows) {
    for (const f of COST_FIELDS[rowCostMode(panel, r)]) keys.push(costKey(rowBase(r), f))
  }
  return keys
}
