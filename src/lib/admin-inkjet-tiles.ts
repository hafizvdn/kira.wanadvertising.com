// Inkjet Admin layout, following the client's Admin file: tile → tab → panel → unit group → rows.
// A row is one Retail + Agent pair (or one shared value). Shared rows (e.g. Tarpaulin 340gsm UV) are the same
// Sheet key in every tile they appear in.
import {
  fabricRateKey, FABRIC_ROWS, MAGNETIC_UV_TIERS, magneticUvKey, PRINT_INKS, PRINT_MATERIALS, printRateKey,
  resolveInkjetConfig, WS_BILLBOARD_FACTOR_KEY, WS_MATERIALS, wsRateKey,
} from './pricing/inkjet'
import { STICKER_SUB_OPTIONS, STICKER_TYPES } from './pricing/inkjet-sticker'

type T = { en: string; ms: string }
export interface TileRow { label: T; retail?: string; agent?: string; /** one value for Retail and Agent */ single?: string; unit?: string }
export interface TileGroup { head: T; unit: T; rows: TileRow[] }
/** Cost columns (staff only, for margin): full = Supplier, Material, Ink, Transport; material = Material + Transport. */
export type CostMode = 'full' | 'material' | 'none'
export interface TilePanel { id: string; title: T; groups: TileGroup[]; note?: T; costs?: CostMode }
export interface TileTab { id: string; label: T; panels: TilePanel[] }
export interface InkjetTile { id: string; name: T; sub: T; color: string; tabs: TileTab[] }

const t = (en: string, ms = en): T => ({ en, ms })
const PER_SQFT = t('Per sqft', 'Per kps')
const PER_FT = t('Per ft', 'Per kaki')
const PER_PC = t('Per pc', 'Per unit')
const MULT = t('Multiplier', 'Gandaan')
const PER_ORDER = t('Per order', 'Per tempahan')

const AT4 = ['tarp340', 'tarp380', 'tarp440', 'tarp510']
const BB = 'blackback440', MESH = 'mesh380', SYN = ['syn180', 'syn210'], CANVAS = 'canvas400'
const I720 = 'solvent720', I1200 = 'solvent1200', IUV = 'uv1200', IEPS = 'epson1440'

const VALID = new Set(Object.keys(resolveInkjetConfig().rows))
const matName = (code: string) => [...PRINT_MATERIALS, ...WS_MATERIALS].find((m) => m.code === code)!.name
const inkName = (code: string) => PRINT_INKS.find((i) => i.code === code)!.name

function printTab(mats: string[], inks: string[]): TileTab {
  const panels = mats.map((m): TilePanel => ({
    id: m,
    title: t(matName(m)),
    groups: inks
      .filter((i) => VALID.has(printRateKey(i, m, 'lo', 'Retail')))
      .map((i) => ({
        head: t(inkName(i)),
        unit: PER_SQFT,
        rows: (['lo', 'hi'] as const).map((tier) => ({
          label: tier === 'lo' ? t('Below 11 sqft', 'Bawah 11 kps') : t('11 sqft and above', '11 kps dan ke atas'),
          retail: printRateKey(i, m, tier, 'Retail'),
          agent: printRateKey(i, m, tier, 'Agent'),
        })),
      })),
  }))
  return { id: 'print', label: t('1. Print & Materials', '1. Cetakan & Bahan'), panels }
}

function whiteSpacePanel(mats: string[], billboard = false): TilePanel {
  const rows: TileRow[] = [...mats, 'default'].map((m) => ({
    label: m === 'default' ? t('Default (no material)', 'Lalai (tiada bahan)') : t(matName(m)),
    retail: wsRateKey(m, 'Retail'),
    agent: wsRateKey(m, 'Agent'),
  }))
  const groups: TileGroup[] = [{ head: t('White space', 'Ruang putih'), unit: PER_SQFT, rows }]
  if (billboard) {
    groups.push({
      head: t('Billboard', 'Billboard'),
      unit: MULT,
      rows: [{ label: t('White space × factor', 'Ruang putih × faktor'), single: WS_BILLBOARD_FACTOR_KEY, unit: '×' }],
    })
  }
  return { id: 'ws', title: t('White space', 'Ruang putih'), groups }
}

const pair = (label: T, base: string): TileRow => ({ label, retail: `${base}.retail`, agent: `${base}.agent` })
const one = (label: T, key: string, unit?: string): TileRow => ({ label, single: key, unit })
const panel = (id: string, title: T, unit: T, rows: TileRow[]): TilePanel => ({ id, title, groups: [{ head: title, unit, rows }] })

const WOOD = panel('wood', t('Wood', 'Kayu'), PER_FT, [pair(t('Wood rod (min 2ft)', 'Kayu (min 2 kaki)'), 'inkjet.finish.wood_ft')])
const PIPE = panel('pipe', t('PVC Pipe', 'Paip PVC'), PER_FT, [pair(t('PVC pipe (min 2ft)', 'Paip PVC (min 2 kaki)'), 'inkjet.finish.pipe')])
const CAP = panel('cap', t('Cap', 'Penutup'), PER_PC, [{ ...pair(t('PVC pipe caps (2 per pipe)', 'Penutup paip PVC (2 setiap paip)'), 'inkjet.finish.pipe_cap'), unit: 'RM/pipe' }])
const NAIL = panel('nail', t('Nail & Wire', 'Paku & Dawai'), PER_PC, [one(t('Nail & wire', 'Paku & dawai'), 'inkjet.finish.nail_wire')])
const STRING = panel('string', t('String', 'Tali'), PER_FT, [one(t('String', 'Tali'), 'inkjet.finish.string_ft')])
const EYELET = panel('eyelet', t('Eyelet', 'Eyelet'), PER_PC, [one(t('Eyelet', 'Eyelet'), 'inkjet.finish.eyelet')])
const finishTab = (panels: TilePanel[]): TileTab => ({ id: 'finish', label: t('2. Finishing', '2. Kemasan'), panels: panels.map((p) => ({ ...p, costs: 'material' })) })

const tile = (id: string, en: string, ms: string, subEn: string, subMs: string, color: string, tabs: TileTab[]): InkjetTile =>
  ({ id, name: t(en, ms), sub: t(subEn, subMs), color, tabs })

export const INKJET_TILES: readonly InkjetTile[] = [
  tile('bunting', 'Bunting', 'Bunting', 'Print, Materials, Finishing', 'Cetakan, Bahan, Kemasan', '#0284c7', [
    printTab([...AT4, ...SYN], [I720, IUV, IEPS]),
    finishTab([whiteSpacePanel([...AT4, ...SYN]), WOOD, PIPE, CAP, NAIL, EYELET]),
  ]),
  tile('banner', 'Banner', 'Banner', 'Print, Materials, Finishing', 'Cetakan, Bahan, Kemasan', '#f97316', [
    printTab([...AT4, BB, MESH], [I720, IUV]),
    finishTab([whiteSpacePanel([...AT4, BB, MESH]), STRING, EYELET]),
  ]),
  tile('backdrop', 'Backdrop', 'Backdrop', 'Print, White Space', 'Cetakan, Ruang Putih', '#8b5cf6', [
    printTab([...AT4, BB], [IUV, I720, I1200]),
    finishTab([whiteSpacePanel([...AT4, BB])]),
  ]),
  tile('billboard', 'Billboard', 'Billboard', 'Print, White Space', 'Cetakan, Ruang Putih', '#ef4444', [
    printTab([...AT4, BB], [IUV, I720, I1200]),
    finishTab([whiteSpacePanel([...AT4, BB], true)]),
  ]),
  tile('zigzag', 'Zigzag Banner', 'Zigzag Banner', 'Print, Finishing', 'Cetakan, Kemasan', '#14b8a6', [
    printTab([...AT4, BB, MESH], [IUV, I720, I1200]),
    finishTab([whiteSpacePanel([...AT4, BB, MESH]), STRING, EYELET]),
  ]),
  tile('poster', 'Poster', 'Poster', 'Synthetic & Canvas', 'Sintetik & Kanvas', '#ec4899', [
    printTab([...SYN, CANVAS], [IUV, IEPS]),
  ]),
  // Sticker sits here in the client's order; its tabs are built from STICKER_TABS (view only + markups).
  tile('sticker', 'Sticker', 'Sticker', 'All sticker types', 'Semua jenis sticker', '#16a34a', []),
  tile('fabric', 'Fabric', 'Kain', 'Fabric', 'Kain', '#a16207', [{
    id: 'fabric',
    label: t('Fabric', 'Kain'),
    panels: FABRIC_ROWS.map((f) => ({ costs: 'material' as const, ...panel(f.code, t(f.name), PER_SQFT, [
      one(t('Cut To Size', 'Potong Ikut Saiz'), fabricRateKey(f.code, 'cut')),
      one(t('Other finishing (sewn)', 'Kemasan lain (jahit)'), fabricRateKey(f.code, 'sewn')),
    ]) })),
  }]),
  tile('magnetic', 'Magnetic Sheet', 'Kepingan Magnet', 'Magnet & UV', 'Magnet & UV', '#475569', [{
    id: 'magnetic',
    label: t('Magnetic Sheet 0.8mm', 'Kepingan Magnet 0.8mm'),
    panels: [
      {
        id: 'magnet',
        costs: 'none',
        title: t('No Print (Magnet Only)', 'Tanpa Cetak (Magnet Sahaja)'),
        note: t('Price = supplier cost × markup, rounded to 5 sen.', 'Harga = kos pembekal × markup, dibundar 5 sen.'),
        groups: [{
          head: t('Magnet', 'Magnet'),
          unit: MULT,
          rows: [
            one(t('Supplier cost', 'Kos pembekal'), 'inkjet.magnetic.cost'),
            { label: t('Markup', 'Markup'), retail: 'inkjet.magnetic.retail_mult', agent: 'inkjet.magnetic.agent_mult' },
          ],
        }],
      },
      panel('uv', t('UV Ink 1200 Dpi', 'UV Ink 1200 Dpi'), PER_SQFT, MAGNETIC_UV_TIERS.map((tier) => ({
        label: t(`UV white sticker on top · ${tier.name}`),
        retail: magneticUvKey(tier.code, 'Retail'),
        agent: magneticUvKey(tier.code, 'Agent'),
      }))),
    ],
  }]),
  tile('general', 'General', 'Umum', 'Design, Tripod, Terms', 'Rekaan, Tripod, Terma', '#6b7280', [
    {
      id: 'design',
      label: t('1. Design', '1. Rekaan'),
      panels: [panel('service', t('Design service', 'Servis rekaan'), PER_ORDER,
        (['w1', 'w4', 'ws', 'wl', 'fd', 'dx'] as const).map((c) => one(t(''), `inkjet.design.${c}`)))],
    },
    {
      id: 'addons',
      label: t('2. Add-ons', '2. Tambahan'),
      panels: [
        panel('tripod', t('Tripod Stand', 'Tripod'), PER_PC, [
          { label: t('Tripod (1–3 pcs)'), retail: 'inkjet.tripod.retail', agent: 'inkjet.tripod.agent' },
          one(t('Tripod (4+ pcs, Retail)', 'Tripod (4+ unit, Retail)'), 'inkjet.tripod.retail_bulk'),
        ]),
        panel('lopo', t('Pay Later (LO/PO)', 'Bayar Kemudian (LO/PO)'), t('Percent', 'Peratus'), [
          one(t('Credit surcharge', 'Caj kredit'), 'inkjet.lopo_pct', '%'),
        ]),
      ],
    },
  ]),
]

/** Sticker tile tabs: the client's sticker types and their options. View only; markups are the editable part. */
export const STICKER_TABS = STICKER_TYPES.map((type) => ({
  id: type,
  label: type.replace(' Sticker', ''),
  options: STICKER_SUB_OPTIONS[type] ?? [type],
  markup: type === 'Label Sticker'
    ? ['inkjet.sticker.mk_retail_mult', 'inkjet.sticker.uv_retail_mult']
    : ['inkjet.sticker.sheet_retail_mult'],
}))

/** Cost columns a row gets: none for multipliers and percentages. */
export const rowCostMode = (p: TilePanel, r: TileRow): CostMode =>
  r.unit === '×' || r.unit === '%' ? 'none' : (p.costs ?? 'full')

/** Every Sheet key a tile edits (for its filled/total and edited badges). */
export function tileKeys(tileDef: InkjetTile): string[] {
  const keys = new Set<string>()
  for (const tab of tileDef.tabs) for (const p of tab.panels) for (const g of p.groups) for (const r of g.rows) {
    for (const k of [r.retail, r.agent, r.single]) if (k) keys.add(k)
  }
  if (tileDef.id === 'sticker') for (const s of STICKER_TABS) for (const k of s.markup) keys.add(k)
  return [...keys]
}
