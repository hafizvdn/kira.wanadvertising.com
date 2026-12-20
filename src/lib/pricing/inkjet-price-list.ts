// Inkjet price list: every Inkjet Admin price row, declared once (see CONTEXT.md).
// A row = its Sheet key(s), labels, formula fallback, cost mode and prefilled costs.
// The Admin tiles pick rows by id; the Admin catalog and the cost columns are generated from this list.
// Sheet keys never change name: they are rows in the owner's Google Sheet.
import type { InkjetCustomerType, InkjetPricingConfig } from './inkjet'

export type Bi = { en: string; ms: string }
/** Staff-only cost columns: full = Supplier, Material, Ink, Transport; material = Material + Transport. */
export type CostMode = 'full' | 'material' | 'none'
export type CostField = 'supplier' | 'material' | 'ink' | 'transport'

export interface PriceRow {
  /** Row id; also the prefix of its cost keys (`<id>.cost.<field>`). */
  id: string
  /** Short label in the Admin tile, e.g. "Below 11 sqft". */
  label: Bi
  retail?: string
  agent?: string
  /** One value for Retail and Agent. */
  single?: string
  /** Unit shown in the Admin input when it differs from the catalog unit ('×', '%', 'RM/pipe'). */
  unit?: string
  costs: CostMode
  costDefaults: Partial<Record<CostField, number>>
  /** Generated catalog items only (hand-written rows keep their STATIC_CATALOG item and Sheet label). */
  catalog?: { title: Bi; unit: string }
  /** The old formula's value for each key (generated rows). */
  fallback?: (cfg: InkjetPricingConfig) => Record<string, number>
  /** A Sheet value of 0 is a real price (white space can be free); other rows need > 0. */
  allowZero?: boolean
}

const t = (en: string, ms = en): Bi => ({ en, ms })

export const PRINT_INKS = [
  { code: 'solvent720', name: 'Solvent Ink 720 Dpi' },
  { code: 'solvent1200', name: 'Solvent Ink 1200 Dpi' },
  { code: 'uv1200', name: 'UV Ink 1200 Dpi' },
  { code: 'epson1440', name: 'Epson Ink 1440 Dpi' },
] as const
export const PRINT_MATERIALS = [
  { code: 'tarp340', name: 'Tarpaulin 340gsm' },
  { code: 'tarp380', name: 'Tarpaulin 380gsm' },
  { code: 'tarp440', name: 'Tarpaulin 440gsm' },
  { code: 'tarp510', name: 'Tarpaulin 510gsm' },
  { code: 'blackback440', name: 'Tarpaulin Black Back 440gsm' },
  { code: 'mesh380', name: 'Mesh Vinyl 380gsm' },
  { code: 'syn180', name: 'Synthetic Paper 180micron' },
  { code: 'syn210', name: 'Synthetic Paper 210micron' },
  { code: 'canvas400', name: 'Canvas 400micron' },
] as const
/** White space rows: every print material but Canvas, plus Default (no material picked). */
export const WS_MATERIALS = [
  ...PRINT_MATERIALS.filter((m) => m.code !== 'canvas400'),
  { code: 'default', name: 'Default' },
] as const
export const FABRIC_MATERIALS = ['Pongee', 'Polymesh', 'Trafela'] as const
export const FABRIC_ROWS = FABRIC_MATERIALS.map((name) => ({ code: name.toLowerCase(), name }))
export const MAGNETIC_UV_TIERS = [
  { code: 't1', name: 'Up to 4 sqft' },
  { code: 't2', name: 'Above 4 to 11 sqft' },
  { code: 't3', name: 'Above 11 sqft' },
] as const
const LIGHT_BLANK_MATERIALS = new Set(['Synthetic Paper 180micron', 'Synthetic Paper 210micron', 'Tarpaulin 340gsm'])

export const inkCodeOf: ReadonlyMap<string, string> = new Map(PRINT_INKS.map((i) => [i.name, i.code]))
export const matCodeOf: ReadonlyMap<string, string> = new Map(PRINT_MATERIALS.map((m) => [m.name, m.code]))
const cust = (c: InkjetCustomerType) => (c === 'Agent' ? 'agent' : 'retail')

export const printRowId = (inkCode: string, matCode: string, tier: 'lo' | 'hi') => `inkjet.print.${inkCode}.${matCode}.${tier}`
export const printRateKey = (inkCode: string, matCode: string, tier: 'lo' | 'hi', c: InkjetCustomerType) =>
  `${printRowId(inkCode, matCode, tier)}.${cust(c)}`
export const wsRateKey = (matCode: string, c: InkjetCustomerType) => `inkjet.ws.${matCode}.${cust(c)}`
export const WS_BILLBOARD_FACTOR_KEY = 'inkjet.ws.billboard_factor'
export const fabricRateKey = (code: string, finish: 'cut' | 'sewn') => `inkjet.fabric.${code}.${finish}`
export const magneticUvKey = (tier: string, c: InkjetCustomerType) => `inkjet.magnetic.uv.${tier}.${cust(c)}`

/** The old formula's price for one print row, or null when the ink can't print on that material. */
function formulaPrintRate(cfg: InkjetPricingConfig, c: InkjetCustomerType, ink: string, mat: string, small: boolean): number | null {
  let retail: number
  if (ink === 'UV Ink 1200 Dpi' && mat === 'Canvas 400micron') {
    retail = cfg.canvas
  } else {
    if (ink.startsWith('Solvent') && mat.startsWith('Synthetic')) return null
    const pair = cfg.base[ink]
    const addon = cfg.matAddon[mat]
    if (!pair || addon === undefined) return null
    retail = +((small ? pair[0] : pair[1]) + addon).toFixed(2)
  }
  if (c === 'Retail') return retail
  return Math.max(0, +(retail - (small ? cfg.agentDiscLo : cfg.agentDiscHi)).toFixed(2))
}
// Which inks print on which material (same answer as formulaPrintRate being non-null; tests check it).
const printable = (ink: string, mat: string) =>
  (ink === 'UV Ink 1200 Dpi' && mat === 'Canvas 400micron')
  || (mat !== 'Canvas 400micron' && !(ink.startsWith('Solvent') && mat.startsWith('Synthetic')))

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
const matAndTransport = (m: number | undefined) => (m === undefined ? {} : { material: r4(m), transport: r4(m * 0.1) })

// --- The rows ---
type Extra = Partial<Omit<PriceRow, 'id' | 'label'>>
const pair = (id: string, label: Bi, extra: Extra = {}): PriceRow =>
  ({ id, label, retail: `${id}.retail`, agent: `${id}.agent`, costs: 'full', costDefaults: {}, ...extra })
const one = (id: string, label: Bi, extra: Extra = {}): PriceRow =>
  ({ id, label, single: id, costs: 'full', costDefaults: {}, ...extra })
const sqft = (en: string, ms: string) => ({ title: { en, ms }, unit: 'RM/sqft' })

const PRINT_ROWS: PriceRow[] = PRINT_INKS.flatMap((ink) => PRINT_MATERIALS.flatMap((mat) =>
  !printable(ink.name, mat.name) ? [] : (['lo', 'hi'] as const).map((tier) => {
    const id = printRowId(ink.code, mat.code, tier)
    const name = tier === 'lo' ? t('Below 11 sqft', 'Bawah 11 kps') : t('11 sqft and above', '11 kps dan ke atas')
    const head = `${mat.name} · ${ink.name}`
    return pair(id, name, {
      catalog: sqft(`${head} · ${name.en}`, `${head} · ${name.ms}`),
      costDefaults: ink.code === 'solvent720' && mat.code === 'tarp510'
        ? { supplier: 0.82 } // outsourced (README §32-33)
        : matAndTransport(ROLL_COST[mat.code]),
      fallback: (cfg) => ({
        [`${id}.retail`]: formulaPrintRate(cfg, 'Retail', ink.name, mat.name, tier === 'lo')!,
        [`${id}.agent`]: formulaPrintRate(cfg, 'Agent', ink.name, mat.name, tier === 'lo')!,
      }),
    })
  })))

const WS_ROWS: PriceRow[] = WS_MATERIALS.map((m) =>
  pair(`inkjet.ws.${m.code}`, m.code === 'default' ? t('Default (no material)', 'Lalai (tiada bahan)') : t(m.name), {
    catalog: sqft(`White Space · ${m.name}`, `Ruang Putih · ${m.name}`),
    costs: 'material',
    costDefaults: matAndTransport(ROLL_COST[m.code]),
    allowZero: true,
    fallback: (cfg) => {
      const retail = m.code === 'default' || LIGHT_BLANK_MATERIALS.has(m.name) ? cfg.blankLight : cfg.blankStd
      return { [wsRateKey(m.code, 'Retail')]: retail, [wsRateKey(m.code, 'Agent')]: Math.max(0, +(retail - 0.1).toFixed(2)) }
    },
  }))

const WS_FACTOR_ROW = one(WS_BILLBOARD_FACTOR_KEY, t('White space × factor', 'Ruang putih × faktor'), {
  catalog: { title: t('Billboard White Space Factor', 'Faktor Ruang Putih Billboard'), unit: 'x' },
  unit: '×', costs: 'none', allowZero: true, fallback: () => ({ [WS_BILLBOARD_FACTOR_KEY]: 0.7 }),
})

const FABRIC_PRICE_ROWS: PriceRow[] = FABRIC_ROWS.flatMap((f) => [
  one(fabricRateKey(f.code, 'cut'), t('Cut To Size', 'Potong Ikut Saiz'), {
    catalog: sqft(`${f.name} · Cut To Size`, `${f.name} · Potong Ikut Saiz`),
    costs: 'material', costDefaults: { material: 4 }, // supplier price incl. finishing, no transport
    fallback: (cfg) => ({ [fabricRateKey(f.code, 'cut')]: cfg.fabricCut }),
  }),
  one(fabricRateKey(f.code, 'sewn'), t('Other finishing (sewn)', 'Kemasan lain (jahit)'), {
    catalog: sqft(`${f.name} · Other finishing`, `${f.name} · Kemasan lain`),
    costs: 'material', costDefaults: { material: 4 },
    fallback: (cfg) => ({ [fabricRateKey(f.code, 'sewn')]: cfg.fabricSewn }),
  }),
])

const MAGNETIC_UV_ROWS: PriceRow[] = MAGNETIC_UV_TIERS.map((tier, i) =>
  pair(`inkjet.magnetic.uv.${tier.code}`, t(`UV white sticker on top · ${tier.name}`), {
    catalog: sqft(`Magnetic UV Add-on · ${tier.name}`, `Tambahan UV Magnet · ${tier.name}`),
    costDefaults: matAndTransport(MAGNET), // client sets the magnet cost on the UV rows too
    fallback: () => ({ [magneticUvKey(tier.code, 'Retail')]: [6, 5.5, 5][i], [magneticUvKey(tier.code, 'Agent')]: [3.7, 3.6, 3.5][i] }),
  }))

// Hand-written rows: their catalog items stay in STATIC_CATALOG, so their Sheet labels don't change.
const finish = (cost: number): Extra => ({ costs: 'material', costDefaults: matAndTransport(cost) })
const HAND_ROWS: PriceRow[] = [
  pair('inkjet.finish.wood_ft', t('Wood rod (min 2ft)', 'Kayu (min 2 kaki)'), finish(0.16)), // per ft, average of the 5 wood pieces
  pair('inkjet.finish.pipe', t('PVC pipe (min 2ft)', 'Paip PVC (min 2 kaki)'), finish(0.26)),
  pair('inkjet.finish.pipe_cap', t('PVC pipe caps (2 per pipe)', 'Penutup paip PVC (2 setiap paip)'), { ...finish(0.22), unit: 'RM/pipe' }),
  one('inkjet.finish.nail_wire', t('Nail & wire', 'Paku & dawai'), finish(0.02)), // nail 0.02, wire 0.0168: one row prices both
  one('inkjet.finish.string_ft', t('String', 'Tali'), finish(0.042)), // README: 0.105 per ft = cost × 250%
  one('inkjet.finish.eyelet', t('Eyelet', 'Eyelet'), finish(0.032)),
  one('inkjet.magnetic.cost', t('Supplier cost', 'Kos pembekal'), { costs: 'none' }),
  { id: 'inkjet.magnetic.markup', label: t('Markup', 'Markup'), retail: 'inkjet.magnetic.retail_mult', agent: 'inkjet.magnetic.agent_mult', costs: 'none', costDefaults: {} },
  ...(['w1', 'w4', 'ws', 'wl', 'fd', 'dx'] as const).map((c) => one(`inkjet.design.${c}`, t(''))),
  pair('inkjet.tripod', t('Tripod (1–3 pcs)')),
  one('inkjet.tripod.retail_bulk', t('Tripod (4+ pcs, Retail)', 'Tripod (4+ unit, Retail)')),
  one('inkjet.lopo_pct', t('Credit surcharge', 'Caj kredit'), { unit: '%', costs: 'none' }),
]

export const INKJET_PRICE_ROWS: readonly PriceRow[] = [
  ...PRINT_ROWS, ...WS_ROWS, WS_FACTOR_ROW, ...FABRIC_PRICE_ROWS, ...MAGNETIC_UV_ROWS, ...HAND_ROWS,
]
const BY_ID: ReadonlyMap<string, PriceRow> = new Map(INKJET_PRICE_ROWS.map((r) => [r.id, r]))
export const hasPriceRow = (id: string) => BY_ID.has(id)
export function priceRow(id: string): PriceRow {
  const r = BY_ID.get(id)
  if (!r) throw new Error(`Unknown Inkjet price row: ${id}`)
  return r
}

/** Fallback value of every generated Sheet key, from the legacy formula keys in cfg. */
export function inkjetRowDefaults(cfg: InkjetPricingConfig): Record<string, number> {
  return Object.assign({}, ...INKJET_PRICE_ROWS.map((r) => r.fallback?.(cfg) ?? {}))
}
const ZERO_OK = new Set(INKJET_PRICE_ROWS.filter((r) => r.allowZero).flatMap((r) => [r.retail, r.agent, r.single]))
/** Whether a Sheet value of 0 is a real price for this key (else it falls back to the formula). */
export const allowsZero = (key: string) => ZERO_OK.has(key)
