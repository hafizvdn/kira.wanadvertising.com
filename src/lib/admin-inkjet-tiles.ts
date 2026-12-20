// Inkjet Admin layout, following the client's Admin file: tile → tab → panel → unit group → rows.
// A row is one Retail + Agent pair (or one shared value). Shared rows (e.g. Tarpaulin 340gsm UV) are the same
// Sheet key in every tile they appear in.
// Rows come from the Inkjet price list (src/lib/pricing/inkjet-price-list.ts); this file only places them.
import {
  fabricRateKey, FABRIC_ROWS, hasPriceRow, MAGNETIC_UV_TIERS, priceRow, PRINT_INKS, PRINT_MATERIALS, printRowId,
  WS_BILLBOARD_FACTOR_KEY, WS_MATERIALS, type PriceRow,
} from './pricing/inkjet-price-list'
import { STICKER_SUB_OPTIONS, STICKER_TYPES } from './pricing/inkjet-sticker'

type T = { en: string; ms: string }
export type TileRow = PriceRow
export interface TileGroup { head: T; unit: T; rows: TileRow[] }
export interface TilePanel { id: string; title: T; groups: TileGroup[]; note?: T }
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

const matName = (code: string) => [...PRINT_MATERIALS, ...WS_MATERIALS].find((m) => m.code === code)!.name
const inkName = (code: string) => PRINT_INKS.find((i) => i.code === code)!.name

function printTab(mats: string[], inks: string[]): TileTab {
  const panels = mats.map((m): TilePanel => ({
    id: m,
    title: t(matName(m)),
    groups: inks
      .filter((i) => hasPriceRow(printRowId(i, m, 'lo')))
      .map((i) => ({ head: t(inkName(i)), unit: PER_SQFT, rows: [priceRow(printRowId(i, m, 'lo')), priceRow(printRowId(i, m, 'hi'))] })),
  }))
  return { id: 'print', label: t('1. Print & Materials', '1. Cetakan & Bahan'), panels }
}

function whiteSpacePanel(mats: string[], billboard = false): TilePanel {
  const rows = [...mats, 'default'].map((m) => priceRow(`inkjet.ws.${m}`))
  const groups: TileGroup[] = [{ head: t('White space', 'Ruang putih'), unit: PER_SQFT, rows }]
  if (billboard) {
    groups.push({
      head: t('Billboard', 'Billboard'),
      unit: MULT,
      rows: [priceRow(WS_BILLBOARD_FACTOR_KEY)],
    })
  }
  return { id: 'ws', title: t('White space', 'Ruang putih'), groups }
}

const panel = (id: string, title: T, unit: T, rowIds: string[]): TilePanel =>
  ({ id, title, groups: [{ head: title, unit, rows: rowIds.map(priceRow) }] })

const WOOD = panel('wood', t('Wood', 'Kayu'), PER_FT, ['inkjet.finish.wood_ft'])
const PIPE = panel('pipe', t('PVC Pipe', 'Paip PVC'), PER_FT, ['inkjet.finish.pipe'])
const CAP = panel('cap', t('Cap', 'Penutup'), PER_PC, ['inkjet.finish.pipe_cap'])
const NAIL = panel('nail', t('Nail & Wire', 'Paku & Dawai'), PER_PC, ['inkjet.finish.nail_wire'])
const STRING = panel('string', t('String', 'Tali'), PER_FT, ['inkjet.finish.string_ft'])
const EYELET = panel('eyelet', t('Eyelet', 'Eyelet'), PER_PC, ['inkjet.finish.eyelet'])
const finishTab = (panels: TilePanel[]): TileTab => ({ id: 'finish', label: t('2. Finishing', '2. Kemasan'), panels })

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
    panels: FABRIC_ROWS.map((f) => panel(f.code, t(f.name), PER_SQFT, [fabricRateKey(f.code, 'cut'), fabricRateKey(f.code, 'sewn')])),
  }]),
  tile('magnetic', 'Magnetic Sheet', 'Kepingan Magnet', 'Magnet & UV', 'Magnet & UV', '#475569', [{
    id: 'magnetic',
    label: t('Magnetic Sheet 0.8mm', 'Kepingan Magnet 0.8mm'),
    panels: [
      {
        id: 'magnet',
        title: t('No Print (Magnet Only)', 'Tanpa Cetak (Magnet Sahaja)'),
        note: t('Price = supplier cost × markup, rounded to 5 sen.', 'Harga = kos pembekal × markup, dibundar 5 sen.'),
        groups: [{
          head: t('Magnet', 'Magnet'),
          unit: MULT,
          rows: [priceRow('inkjet.magnetic.cost'), priceRow('inkjet.magnetic.markup')],
        }],
      },
      panel('uv', t('UV Ink 1200 Dpi', 'UV Ink 1200 Dpi'), PER_SQFT, MAGNETIC_UV_TIERS.map((tier) => `inkjet.magnetic.uv.${tier.code}`)),
    ],
  }]),
  tile('general', 'General', 'Umum', 'Design, Tripod, Terms', 'Rekaan, Tripod, Terma', '#6b7280', [
    {
      id: 'design',
      label: t('1. Design', '1. Rekaan'),
      panels: [panel('service', t('Design service', 'Servis rekaan'), PER_ORDER,
        ['w1', 'w4', 'ws', 'wl', 'fd', 'dx'].map((c) => `inkjet.design.${c}`))],
    },
    {
      id: 'addons',
      label: t('2. Add-ons', '2. Tambahan'),
      panels: [
        panel('tripod', t('Tripod Stand', 'Tripod'), PER_PC, ['inkjet.tripod', 'inkjet.tripod.retail_bulk']),
        panel('lopo', t('Pay Later (LO/PO)', 'Bayar Kemudian (LO/PO)'), t('Percent', 'Peratus'), ['inkjet.lopo_pct']),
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

/** Every Sheet key a tile edits (for its filled/total and edited badges). */
export function tileKeys(tileDef: InkjetTile): string[] {
  const keys = new Set<string>()
  for (const tab of tileDef.tabs) for (const p of tab.panels) for (const g of p.groups) for (const r of g.rows) {
    for (const k of [r.retail, r.agent, r.single]) if (k) keys.add(k)
  }
  if (tileDef.id === 'sticker') for (const s of STICKER_TABS) for (const k of s.markup) keys.add(k)
  return [...keys]
}
