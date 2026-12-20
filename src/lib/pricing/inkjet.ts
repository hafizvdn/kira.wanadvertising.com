/**
 * Pure WAN ADVERTISING Inkjet Printing Calculator engine (v2).
 * Faithful port of wan-inkjet-calculator (1).html + README1212.md covering all
 * 9 live categories (Bunting, Banner, Backdrop, Billboard, Zigzag Banner,
 * Poster, Sticker 6-type suite, Fabric, Magnetic Sheet), Poster ready sizes &
 * Canvas rounding, Installation add-on, universal 10-sen floor rounding,
 * payment deposit notice, lead time extraction, and minimum-order board geometry.
 */

import { asObject, localEntry } from '../local-store'
import type { Prices } from '../prices'
import { DEFAULT_LOPO_PCT, orderTotal } from './order-total'
import {
  billedRollWidthIn, calcSheetCapacity, calcStickerRatePerSqft, classifyStickerMode, computePanelSplit,
  DEFAULT_STICKER_MARKUPS, formatStdSheet, getAvailableStdSheets, getStickerFinishings, getStickerMaterialNote,
  getStickerMaterials, getStickerPrintTypes, getStickerSubDesc, getStickerSubFieldMeta, INKJET_LABEL_SHEETS,
  NOTE_DIGITAL_UV, NOTE_INKJET_LABEL, pickBestStandardSheet, roundStickerDimIn,
  type MkLaminate, type PanelSplit, type SheetCapacity, type StickerMarkupConfig, type StickerMode,
  type StickerSubFieldMeta, type StickerTypeName,
} from './inkjet-sticker'

export * from './inkjet-sticker'

export type InkjetCategoryName =
  | 'Bunting'
  | 'Banner'
  | 'Backdrop'
  | 'Billboard'
  | 'Zigzag Banner'
  | 'Poster'
  | 'Sticker'
  | 'Fabric'
  | 'Magnetic Sheet'

export type InkjetCategorySlug =
  | 'bunting'
  | 'banner'
  | 'backdrop'
  | 'billboard'
  | 'zigzag_banner'
  | 'poster'
  | 'sticker'
  | 'fabric'
  | 'magnetic_sheet'

export type InkjetCustomerType = 'Retail' | 'Agent'
export type InkjetPaymentTerm = 'cash' | 'lo'
export type InkjetOrientation = '' | 'Landscape' | 'Portrait'
export type InkjetDesignCode = '' | 'No' | 'W1' | 'W4' | 'WS' | 'WL' | 'FD' | 'DX' | 'CU'
export type PosterReadySizeCode = '' | 'A4' | 'A3' | 'A2' | 'A1' | 'A0'

export interface InkjetCategoryDef {
  slug: InkjetCategorySlug
  name: InkjetCategoryName
  live: boolean
  accentHex: string
  fromRate: { en: string; ms: string }
  desc: { en: string; ms: string }
  tags: readonly string[]
  defaultOrientation: 'Landscape' | 'Portrait'
}

export const INKJET_CATEGORIES: readonly InkjetCategoryDef[] = [
  {
    slug: 'bunting',
    name: 'Bunting',
    live: true,
    accentHex: '#0ea5e9',
    fromRate: { en: 'From RM 1.60 / sqft', ms: 'Dari RM 1.60 / kps' },
    desc: {
      en: 'Vertical display with Wood, PVC pipe, Pocket & Tripod stand',
      ms: 'Paparan menegak dengan Kayu, Paip PVC, Poket & Tripod',
    },
    tags: ['Solvent / UV / Epson', 'Wood · PVC · Tripod'],
    defaultOrientation: 'Portrait',
  },
  {
    slug: 'banner',
    name: 'Banner',
    live: true,
    accentHex: '#0284c7',
    fromRate: { en: 'From RM 1.60 / sqft', ms: 'Dari RM 1.60 / kps' },
    desc: {
      en: 'Outdoor tarpaulin & mesh with 1″ Fold, Eyelets & 4mm String',
      ms: 'Tarpaulin & mesh luar dengan Lipatan 1″, Eyelet & Tali 4mm',
    },
    tags: ['Tarpaulin 340–510gsm', 'Eyelets · String'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'backdrop',
    name: 'Backdrop',
    live: true,
    accentHex: '#2563eb',
    fromRate: { en: 'From RM 1.60 / sqft', ms: 'Dari RM 1.60 / kps' },
    desc: {
      en: 'Event & stage backdrop with all-round 3″–6″ White Space or Pocket',
      ms: 'Backdrop majlis dengan Ruang Putih atau Poket 3″–6″ keliling',
    },
    tags: ['UV / Solvent', '3″–6″ WS / Pocket'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'billboard',
    name: 'Billboard',
    live: true,
    accentHex: '#0d9488',
    fromRate: { en: 'From RM 1.60 / sqft', ms: 'Dari RM 1.60 / kps' },
    desc: {
      en: 'Large outdoor structure with 6″/12″ White Space + Pocket (30% off blank)',
      ms: 'Struktur besar luar dengan Ruang Putih 6″/12″ + Poket',
    },
    tags: ['Blank Rate × 0.7', '6″/12″ WS + Pocket'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'zigzag_banner',
    name: 'Zigzag Banner',
    live: true,
    accentHex: '#0891b2',
    fromRate: { en: 'From RM 1.60 / sqft', ms: 'Dari RM 1.60 / kps' },
    desc: {
      en: 'Tensioned perimeter banner with 1 Eyelet every 6″–60″',
      ms: 'Banner tegang dengan 1 Eyelet setiap 6″–60″ keliling',
    },
    tags: ['Auto Eyelet Spacing', '6″–60″ Perimeter'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'poster',
    name: 'Poster',
    live: true,
    accentHex: '#6366f1',
    fromRate: { en: 'From RM 4.50 / sqft', ms: 'Dari RM 4.50 / kps' },
    desc: {
      en: 'High-res UV & Epson print on Synthetic Paper or Canvas with A4–A0 ready sizes',
      ms: 'Cetakan UV & Epson pada Kertas Sintetik / Kanvas dengan saiz sedia A4–A0',
    },
    tags: ['A4–A0 Ready Sizes', 'Synthetic · Canvas'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'sticker',
    name: 'Sticker',
    live: true,
    accentHex: '#d97706',
    fromRate: { en: '6 sticker types', ms: '6 jenis stiker' },
    desc: {
      en: 'Label, Wall, Window (OWV/Clear/Frosted), Floor, Vehicle & Roadtax',
      ms: 'Label, Dinding, Cermin (OWV/Clear/Frosted), Lantai, Kenderaan & Roadtax',
    },
    tags: ['Sheet & Roll', 'Plot Cut · Panels'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'fabric',
    name: 'Fabric',
    live: true,
    accentHex: '#7c3aed',
    fromRate: { en: 'From RM 7.00 / sqft', ms: 'Dari RM 7.00 / kps' },
    desc: {
      en: 'Pongee, Polymesh & Trafela flags with stitching, left pocket & 2 tails',
      ms: 'Bendera Pongee, Polymesh & Trafela dengan jahitan, poket kiri & 2 tali',
    },
    tags: ['Pongee · Polymesh', 'Pocket + 2 Tails'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'magnetic_sheet',
    name: 'Magnetic Sheet',
    live: true,
    accentHex: '#475569',
    fromRate: { en: 'From RM 4.60 / sqft', ms: 'Dari RM 4.60 / kps' },
    desc: {
      en: '0.8mm magnetic sheet — plain magnet or with UV 1200 Dpi white sticker',
      ms: 'Kepingan magnet 0.8mm — kosong atau dengan stiker putih UV 1200 Dpi',
    },
    tags: ['0.8mm · 48″ Roll', 'Magnet Only / UV'],
    defaultOrientation: 'Landscape',
  },
] as const

export const LIVE_INKJET_CATEGORIES = INKJET_CATEGORIES.filter((c) => c.live)

export function getInkjetCategoryBySlug(slug: string | null | undefined): InkjetCategoryDef | undefined {
  if (!slug) return undefined
  return INKJET_CATEGORIES.find((c) => c.slug === slug)
}

export function getInkjetCategoryByName(name: string): InkjetCategoryDef | undefined {
  return INKJET_CATEGORIES.find((c) => c.name === name)
}

export interface InkjetUnitOption {
  value: string
  label: string
  abbr: string
  inchesPerUnit: number
}

export const INKJET_UNITS: readonly InkjetUnitOption[] = [
  { value: '1', label: 'Inch', abbr: 'in', inchesPerUnit: 1 },
  { value: '12', label: 'Feet', abbr: 'ft', inchesPerUnit: 12 },
  { value: '0.3937007874', label: 'CM', abbr: 'cm', inchesPerUnit: 0.3937007874 },
  { value: '0.03937007874', label: 'MM', abbr: 'mm', inchesPerUnit: 0.03937007874 },
]

export const POSTER_READY_SIZES: readonly { code: Exclude<PosterReadySizeCode, ''>; wMm: number; hMm: number }[] = [
  { code: 'A4', wMm: 210, hMm: 297 },
  { code: 'A3', wMm: 297, hMm: 420 },
  { code: 'A2', wMm: 420, hMm: 594 },
  { code: 'A1', wMm: 594, hMm: 841 },
  { code: 'A0', wMm: 841, hMm: 1189 },
]

export const INKJET_MIN_IN = 12
export const INKJET_WS_LABEL = 'Top & Bottom 3in White Space'
export const INKJET_FOLD_LABEL = 'All Round 1in Fold'
export const INKJET_CUSTOM_EYE_STRING = 'Custom Eyelet with String'
export const INKJET_CUSTOM_EYE_ONLY = 'Custom Eyelet Only'

export const PRINT_TYPE_NOTES: Record<string, string> = {
  'UV Ink with Varnish 1200 dpi': 'Colour lasts around 24 months. For indoor and outdoor use.',
  'Eco Solvent Ink 1440 Dpi': 'Colour lasts around 8 months. For indoor and outdoor use.',
  'Solvent Ink 720 Dpi': 'Colour lasts around 3 months. For outdoor use.',
  'Solvent Ink 1200 Dpi': 'Colour lasts around 6 months. For outdoor use.',
  'UV Ink 1200 Dpi': 'Colour lasts around 24 months. For indoor and outdoor use.',
  'Epson Ink 1440 Dpi': 'Colour lasts around 24 months. For indoor and outdoor use.',
}

// Per user confirmation (/grill-me Q2): keep Solvent Ink 1200 Dpi available on Bunting & Banner too.
const ALL_PRINT_TYPES = [
  'Solvent Ink 720 Dpi',
  'UV Ink 1200 Dpi',
  'Epson Ink 1440 Dpi',
  'Solvent Ink 1200 Dpi',
] as const

const BD_PRINT_TYPES = ['UV Ink 1200 Dpi', 'Solvent Ink 720 Dpi', 'Solvent Ink 1200 Dpi'] as const
const BANNER_PRINT_TYPES = ['Solvent Ink 720 Dpi', 'UV Ink 1200 Dpi', 'Solvent Ink 1200 Dpi'] as const
const POSTER_PRINT_TYPES = ['UV Ink 1200 Dpi', 'Epson Ink 1440 Dpi'] as const
const MAGNETIC_PRINT_TYPES = ['No Print (Magnet Only)', 'UV Ink 1200 Dpi'] as const

const BANNER_MATERIALS = [
  'Tarpaulin 340gsm',
  'Tarpaulin 380gsm',
  'Tarpaulin 440gsm',
  'Tarpaulin 510gsm',
  'Tarpaulin Black Back 440gsm',
  'Mesh Vinyl 380gsm',
] as const

const FABRIC_MATERIALS = ['Pongee', 'Polymesh', 'Trafela'] as const
const FABRIC_FINISHING_LIST = [
  'Cut To Size',
  'All Round Stitching',
  '1in Pocket Left',
  '2in Pocket Left',
  '1in Pocket Left + 2 Tails',
  '2in Pocket Left + 2 Tails',
] as const

const BUNTING_FINISHING_LIST = [
  'Cut To Size',
  'Wood Only',
  'Wood & Nail',
  'Wood, Nail & Wire',
  'PVC Pipe',
  'PVC Pipe Cut Shape (Swallowtail)',
  'PVC Pipe Cut Shape (Pointed)',
  '4 Eyelet Only',
  'Top & Bottom 3in Pocket',
  'Top & Bottom 4in Pocket',
  'Top & Bottom 5in Pocket',
  'Top & Bottom 6in Pocket',
  INKJET_WS_LABEL,
] as const

const SYNTHETIC_ALLOWED_FINISHES: readonly string[] = [
  'Cut To Size',
  'PVC Pipe',
  'PVC Pipe Cut Shape (Swallowtail)',
  'PVC Pipe Cut Shape (Pointed)',
  '4 Eyelet Only',
  'Top & Bottom 3in Pocket',
  'Top & Bottom 4in Pocket',
  'Top & Bottom 5in Pocket',
  'Top & Bottom 6in Pocket',
  INKJET_WS_LABEL,
]

const BANNER_FINISHING_LIST = [
  'Cut To Size',
  INKJET_FOLD_LABEL,
  '4 Eyelet Only',
  INKJET_CUSTOM_EYE_ONLY,
  '4 Eyelet Only + String 4mm',
  '4 Eyelet with String',
  INKJET_CUSTOM_EYE_STRING,
] as const

const BACKDROP_FINISHING_LIST = [
  'Cut To Size',
  ...[3, 4, 5, 6].map((d) => `All Round ${d}in White Space`),
  ...[3, 4, 5, 6].map((d) => `All Round ${d}in Pocket`),
]

const BILLBOARD_FINISHING_LIST = [
  'Print Only',
  'All Round 6in White Space + 3in Pocket',
  'All Round 12in White Space + 6in Pocket',
] as const

const ZIGZAG_FINISHING_LIST = [6, 7, 8, 9, 10, 11, 12, 18, 24, 30, 36, 42, 48, 54, 60].map(
  (n) => `All Round ${n}in 1 Eyelet`,
)

const FINISH_PARTS_MAP: Record<string, readonly ('wood' | 'nail' | 'wire' | 'pipe')[]> = {
  'Wood Only': ['wood'],
  'Wood & Nail': ['wood', 'nail'],
  'Wood, Nail & Wire': ['wood', 'nail', 'wire'],
  'PVC Pipe': ['pipe'],
  'PVC Pipe Cut Shape (Swallowtail)': ['pipe'],
  'PVC Pipe Cut Shape (Pointed)': ['pipe'],
}

export const WOOD_LENGTHS = [1.5, 2, 2.5, 3, 4] as const
export const PIPE_LENGTHS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 10] as const

/** Built-in default values for every Admin/Google Sheet inkjet.* key. */
export const INKJET_DEFAULT_RATES = {
  'inkjet.rate.solvent720.lo': 2.0,
  'inkjet.rate.solvent720.hi': 1.6,
  'inkjet.rate.solvent1200.lo': 2.2,
  'inkjet.rate.solvent1200.hi': 1.8,
  'inkjet.rate.uv1200.lo': 3.9,
  'inkjet.rate.uv1200.hi': 3.5,
  'inkjet.rate.epson1440.lo': 4.9,
  'inkjet.rate.epson1440.hi': 4.5,
  'inkjet.rate.canvas': 7.0,
  'inkjet.mat.tarp380': 0.4,
  'inkjet.mat.tarp440': 0.7,
  'inkjet.mat.tarp510': 1.0,
  'inkjet.mat.blackback440': 1.0,
  'inkjet.mat.mesh380': 0.7,
  'inkjet.mat.syn180': 1.3,
  'inkjet.mat.syn210': 1.6,
  'inkjet.agent_disc.lo': 0.8,
  'inkjet.agent_disc.hi': 0.5,
  'inkjet.lopo_pct': DEFAULT_LOPO_PCT,
  'inkjet.finish.eyelet': 0.4,
  'inkjet.finish.string_ft': 0.105,
  'inkjet.finish.nail_wire': 0.1,
  'inkjet.finish.wood_ft.retail': 0.5,
  'inkjet.finish.wood_ft.agent': 0.35,
  'inkjet.finish.pipe.retail': 0.8,
  'inkjet.finish.pipe.agent': 0.7,
  'inkjet.finish.pipe_cap.retail': 0.6,
  'inkjet.finish.pipe_cap.agent': 0.5,
  'inkjet.finish.blank_std': 0.5,
  'inkjet.finish.blank_light': 0.4,
  'inkjet.tripod.retail': 35,
  'inkjet.tripod.retail_bulk': 30,
  'inkjet.tripod.agent': 25,
  'inkjet.design.w1': 4,
  'inkjet.design.w4': 6,
  'inkjet.design.ws': 10,
  'inkjet.design.wl': 15,
  'inkjet.design.fd': 25,
  'inkjet.design.dx': 5,
  // New v2 high-level Admin levers (Fabric, Magnetic Sheet & Sticker markups)
  'inkjet.fabric.cut': 7.0,
  'inkjet.fabric.sewn': 7.5,
  'inkjet.magnetic.cost': 2.1,
  'inkjet.magnetic.retail_mult': 2.2,
  'inkjet.magnetic.agent_mult': 1.9,
  'inkjet.sticker.mk_retail_mult': DEFAULT_STICKER_MARKUPS.mkRetail,
  'inkjet.sticker.uv_retail_mult': DEFAULT_STICKER_MARKUPS.uvRetail,
  'inkjet.sticker.sheet_retail_mult': DEFAULT_STICKER_MARKUPS.sheetRetail,
} as const

export type InkjetRateKey = keyof typeof INKJET_DEFAULT_RATES

export interface InkjetPricingConfig {
  base: Record<string, [number, number]>
  canvas: number
  matAddon: Record<string, number>
  agentDiscLo: number
  agentDiscHi: number
  lopoPct: number
  eyelet: number
  stringFt: number
  nailWire: number
  woodFt: Record<InkjetCustomerType, number>
  pipeFt: Record<InkjetCustomerType, number>
  /** 2 end caps, charged once per pipe */
  pipeCap: Record<InkjetCustomerType, number>
  blankStd: number
  blankLight: number
  tripodRetail: number
  tripodRetailBulk: number
  tripodAgent: number
  design: Record<Exclude<InkjetDesignCode, ''>, number>
  fabricCut: number
  fabricSewn: number
  magneticCost: number
  magneticRetailMult: number
  magneticAgentMult: number
  stickerMarkups: StickerMarkupConfig
  /** Every per-row Admin price (print, white space, fabric, magnetic UV), Sheet value or its formula fallback. */
  rows: Record<string, number>
}

// Print rates, Fabric/Magnetic prices and markups can't be 0: a typo there would price whole jobs at RM 0.
const MUST_BE_POSITIVE = /^inkjet\.(rate|fabric|magnetic)\.|_mult$/

function sheetNum(prices: Prices | undefined, key: InkjetRateKey): number {
  const v = prices?.[key]
  const ok = typeof v === 'number' && Number.isFinite(v) && (MUST_BE_POSITIVE.test(key) ? v > 0 : v >= 0)
  return ok ? v : INKJET_DEFAULT_RATES[key]
}

export function resolveInkjetConfig(prices?: Prices): InkjetPricingConfig {
  const cfg: InkjetPricingConfig = {
    base: {
      'Solvent Ink 720 Dpi': [sheetNum(prices, 'inkjet.rate.solvent720.lo'), sheetNum(prices, 'inkjet.rate.solvent720.hi')],
      'Solvent Ink 1200 Dpi': [sheetNum(prices, 'inkjet.rate.solvent1200.lo'), sheetNum(prices, 'inkjet.rate.solvent1200.hi')],
      'UV Ink 1200 Dpi': [sheetNum(prices, 'inkjet.rate.uv1200.lo'), sheetNum(prices, 'inkjet.rate.uv1200.hi')],
      'Epson Ink 1440 Dpi': [sheetNum(prices, 'inkjet.rate.epson1440.lo'), sheetNum(prices, 'inkjet.rate.epson1440.hi')],
    },
    canvas: sheetNum(prices, 'inkjet.rate.canvas'),
    matAddon: {
      'Tarpaulin 340gsm': 0,
      'Tarpaulin 380gsm': sheetNum(prices, 'inkjet.mat.tarp380'),
      'Tarpaulin 440gsm': sheetNum(prices, 'inkjet.mat.tarp440'),
      'Tarpaulin 510gsm': sheetNum(prices, 'inkjet.mat.tarp510'),
      'Tarpaulin Black Back 440gsm': sheetNum(prices, 'inkjet.mat.blackback440'),
      'Mesh Vinyl 380gsm': sheetNum(prices, 'inkjet.mat.mesh380'),
      'Synthetic Paper 180micron': sheetNum(prices, 'inkjet.mat.syn180'),
      'Synthetic Paper 210micron': sheetNum(prices, 'inkjet.mat.syn210'),
    },
    agentDiscLo: sheetNum(prices, 'inkjet.agent_disc.lo'),
    agentDiscHi: sheetNum(prices, 'inkjet.agent_disc.hi'),
    lopoPct: sheetNum(prices, 'inkjet.lopo_pct'),
    eyelet: sheetNum(prices, 'inkjet.finish.eyelet'),
    stringFt: sheetNum(prices, 'inkjet.finish.string_ft'),
    nailWire: sheetNum(prices, 'inkjet.finish.nail_wire'),
    woodFt: {
      Retail: sheetNum(prices, 'inkjet.finish.wood_ft.retail'),
      Agent: sheetNum(prices, 'inkjet.finish.wood_ft.agent'),
    },
    pipeFt: {
      Retail: sheetNum(prices, 'inkjet.finish.pipe.retail'),
      Agent: sheetNum(prices, 'inkjet.finish.pipe.agent'),
    },
    pipeCap: {
      Retail: sheetNum(prices, 'inkjet.finish.pipe_cap.retail'),
      Agent: sheetNum(prices, 'inkjet.finish.pipe_cap.agent'),
    },
    blankStd: sheetNum(prices, 'inkjet.finish.blank_std'),
    blankLight: sheetNum(prices, 'inkjet.finish.blank_light'),
    tripodRetail: sheetNum(prices, 'inkjet.tripod.retail'),
    tripodRetailBulk: sheetNum(prices, 'inkjet.tripod.retail_bulk'),
    tripodAgent: sheetNum(prices, 'inkjet.tripod.agent'),
    design: {
      No: 0,
      W1: sheetNum(prices, 'inkjet.design.w1'),
      W4: sheetNum(prices, 'inkjet.design.w4'),
      WS: sheetNum(prices, 'inkjet.design.ws'),
      WL: sheetNum(prices, 'inkjet.design.wl'),
      FD: sheetNum(prices, 'inkjet.design.fd'),
      DX: sheetNum(prices, 'inkjet.design.dx'),
      CU: 0,
    },
    fabricCut: sheetNum(prices, 'inkjet.fabric.cut'),
    fabricSewn: sheetNum(prices, 'inkjet.fabric.sewn'),
    magneticCost: sheetNum(prices, 'inkjet.magnetic.cost'),
    magneticRetailMult: sheetNum(prices, 'inkjet.magnetic.retail_mult'),
    magneticAgentMult: sheetNum(prices, 'inkjet.magnetic.agent_mult'),
    stickerMarkups: {
      mkRetail: sheetNum(prices, 'inkjet.sticker.mk_retail_mult'),
      uvRetail: sheetNum(prices, 'inkjet.sticker.uv_retail_mult'),
      sheetRetail: sheetNum(prices, 'inkjet.sticker.sheet_retail_mult'),
    },
    rows: {},
  }
  cfg.rows = Object.fromEntries(
    Object.entries(inkjetRowDefaults(cfg)).map(([k, d]) => {
      const v = prices?.[k]
      // White space may be RM 0 (free); every other per-row price must be > 0
      const ok = typeof v === 'number' && Number.isFinite(v) && (k.startsWith('inkjet.ws.') ? v >= 0 : v > 0)
      return [k, ok ? v : d]
    }),
  )
  return cfg
}

// --- Per-row Admin prices (client price list layout). Each key defaults to the old formula, so nothing moves. ---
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
export const FABRIC_ROWS = FABRIC_MATERIALS.map((name) => ({ code: name.toLowerCase(), name }))
export const MAGNETIC_UV_TIERS = [
  { code: 't1', name: 'Up to 4 sqft' },
  { code: 't2', name: 'Above 4 to 11 sqft' },
  { code: 't3', name: 'Above 11 sqft' },
] as const

const inkCodeOf = new Map<string, string>(PRINT_INKS.map((i) => [i.name, i.code]))
const matCodeOf = new Map<string, string>(PRINT_MATERIALS.map((m) => [m.name, m.code]))
const cust = (c: InkjetCustomerType) => (c === 'Agent' ? 'agent' : 'retail')

export const printRateKey = (inkCode: string, matCode: string, tier: 'lo' | 'hi', c: InkjetCustomerType) =>
  `inkjet.print.${inkCode}.${matCode}.${tier}.${cust(c)}`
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

/** Fallback value of every per-row key, from the legacy formula keys in cfg. */
export function inkjetRowDefaults(cfg: InkjetPricingConfig): Record<string, number> {
  const out: Record<string, number> = {}
  const both = ['Retail', 'Agent'] as const
  for (const ink of PRINT_INKS) for (const mat of PRINT_MATERIALS) for (const tier of ['lo', 'hi'] as const) for (const c of both) {
    const v = formulaPrintRate(cfg, c, ink.name, mat.name, tier === 'lo')
    if (v !== null) out[printRateKey(ink.code, mat.code, tier, c)] = v
  }
  for (const m of WS_MATERIALS) {
    const retail = m.code === 'default' || LIGHT_BLANK_MATERIALS.has(m.name) ? cfg.blankLight : cfg.blankStd
    out[wsRateKey(m.code, 'Retail')] = retail
    out[wsRateKey(m.code, 'Agent')] = Math.max(0, +(retail - 0.1).toFixed(2))
  }
  out[WS_BILLBOARD_FACTOR_KEY] = 0.7
  for (const f of FABRIC_ROWS) {
    out[fabricRateKey(f.code, 'cut')] = cfg.fabricCut
    out[fabricRateKey(f.code, 'sewn')] = cfg.fabricSewn
  }
  const uv = { Retail: [6, 5.5, 5], Agent: [3.7, 3.6, 3.5] }
  MAGNETIC_UV_TIERS.forEach((t, i) => {
    for (const c of both) out[magneticUvKey(t.code, c)] = uv[c][i]
  })
  return out
}

export const DESIGN_TIERS: readonly {
  code: Exclude<InkjetDesignCode, ''>
  chip: string
  fee: number
  label: string
  note: string
}[] = [
  { code: 'No', chip: 'No', fee: 0, label: 'Not required', note: 'Customer sends a print-ready file. No design charge.' },
  { code: 'W1', chip: 'RM 4', fee: 4, label: 'Wording only, 1C (Black)', note: 'Wording only, 1C (Black).' },
  { code: 'W4', chip: 'RM 6', fee: 6, label: 'Wording only, 4C (CMYK)', note: 'Wording only, 4C (CMYK). Example: Untuk Disewa, Sila Hubungi, Kini Dibuka.' },
  { code: 'WS', chip: 'RM 10', fee: 10, label: 'Wording, shaping, resizing, 4C (CMYK)', note: 'Wording, shaping, resizing to fit the print size and 4C (CMYK).' },
  { code: 'WL', chip: 'RM 15', fee: 15, label: 'Wording, shaping, logo inserted, resizing, 4C (CMYK)', note: 'Wording, shaping, logo inserted, resizing to fit the print size and 4C (CMYK). The designer might charge more: choose Custom to enter a custom price.' },
  { code: 'FD', chip: 'RM 25', fee: 25, label: 'Full design', note: 'Full design: layout from scratch, more than one logo or image, product photo editing, or many elements. The designer might charge more: choose Custom to enter a custom price.' },
  { code: 'DX', chip: 'RM 5', fee: 5, label: 'Adding die cut files and process', note: 'Adding die cut files and process. RM 5.00.' },
  { code: 'CU', chip: 'Custom', fee: 0, label: 'Custom design project', note: 'Custom design project from scratch, quoted by the designer. Enter the agreed price below and a short brief.' },
]

export const DESIGN_BY_CODE = Object.fromEntries(DESIGN_TIERS.map((d) => [d.code, d])) as Record<
  Exclude<InkjetDesignCode, ''>,
  (typeof DESIGN_TIERS)[number]
>

const LIGHT_BLANK_MATERIALS = new Set([
  'Synthetic Paper 180micron',
  'Synthetic Paper 210micron',
  'Tarpaulin 340gsm',
])

export function inkjetRateOf(
  customerType: InkjetCustomerType,
  printType: string,
  material: string,
  totalArea: number,
  prices?: Prices,
): number | null {
  const ink = inkCodeOf.get(printType)
  const mat = matCodeOf.get(material)
  if (!ink || !mat) return null
  return resolveInkjetConfig(prices).rows[printRateKey(ink, mat, totalArea < 11 ? 'lo' : 'hi', customerType)] ?? null
}

// --- Category / Finishing predicates matching wan-inkjet-calculator (1).html ---
export const isBackdropOrBillboard = (c: string) => c === 'Backdrop' || c === 'Billboard'
export const isZigzag = (c: string) => c === 'Zigzag Banner'
export const isBannerFamily = (c: string) => c === 'Banner' || isBackdropOrBillboard(c) || isZigzag(c)
export const isCustomEyelet = (f: string) => f === INKJET_CUSTOM_EYE_STRING || f === INKJET_CUSTOM_EYE_ONLY

export function allRoundWhiteSpaceIn(f: string): number {
  const m = /^All Round (\d+)in White Space(?: \+ \din Pocket)?$/.exec(f)
  return m ? Number(m[1]) : 0
}

export function allRoundPocketIn(f: string): number {
  const m = /^All Round (\d)in Pocket$/.exec(f)
  return m ? Number(m[1]) : 0
}

export function combinedPocketIn(f: string): number {
  const m = /\+ (\d)in Pocket/.exec(f)
  return m ? Number(m[1]) : 0
}

export function zigzagSpacingIn(f: string): number {
  const m = /^All Round (\d+)in 1 Eyelet$/.exec(f)
  return m ? Number(m[1]) : 0
}

export function isEyeletFinish(f: string): boolean {
  return f.startsWith('4 Eyelet') || zigzagSpacingIn(f) > 0 || isCustomEyelet(f)
}

export function pickWoodLength(widthFt: number): number | null {
  return WOOD_LENGTHS.find((x) => x >= widthFt - 1e-9) ?? null
}

export function pickPipeLength(widthFt: number): number | null {
  return PIPE_LENGTHS.find((x) => x >= widthFt - 1e-9) ?? null
}

export function getPrintTypeOptions(category: InkjetCategoryName | '', stickerMode?: StickerMode): readonly string[] {
  if (category === 'Magnetic Sheet') return MAGNETIC_PRINT_TYPES
  if (category === 'Fabric') return []
  if (category === 'Sticker' && stickerMode) return getStickerPrintTypes(stickerMode)
  if (category === 'Poster') return POSTER_PRINT_TYPES
  if (isBackdropOrBillboard(category) || isZigzag(category)) return BD_PRINT_TYPES
  if (category === 'Banner') return BANNER_PRINT_TYPES
  return ALL_PRINT_TYPES
}

export interface InkjetOptionItem {
  value: string
  label: string
  disabled?: boolean
}

export function getMaterialOptions(
  category: InkjetCategoryName | '',
  printType: string,
  stickerMode?: StickerMode,
): { options: InkjetOptionItem[]; note: string } {
  if (category === 'Magnetic Sheet') {
    return { options: [{ value: 'Magnetic Sheet 0.8mm', label: 'Magnetic Sheet 0.8mm' }], note: '' }
  }
  if (category === 'Fabric') {
    return {
      options: FABRIC_MATERIALS.map((v) => ({ value: v, label: v })),
      note: 'One side printing only, 2-3 working days.',
    }
  }
  if (category === 'Sticker' && stickerMode) {
    const list = getStickerMaterials(stickerMode, printType)
    return { options: list.map((v) => ({ value: v, label: v })), note: '' }
  }
  if (category === 'Poster') {
    const isEpson = printType.startsWith('Epson')
    const list = isEpson
      ? ['Synthetic Paper 180micron', 'Synthetic Paper 210micron']
      : ['Synthetic Paper 180micron', 'Synthetic Paper 210micron', 'Canvas 400micron']
    return {
      options: list.map((v) => ({ value: v, label: v })),
      note: isEpson ? 'Canvas 400micron is for UV Ink only.' : '',
    }
  }
  if (isBannerFamily(category)) {
    const bd = isBackdropOrBillboard(category)
    const zg = isZigzag(category)
    const uv = (bd || zg) && printType.startsWith('UV')
    let list: string[] = zg
      ? (uv ? BANNER_MATERIALS.slice(1) : [...BANNER_MATERIALS])
      : bd
        ? (uv
            ? [...BANNER_MATERIALS.slice(1, 4), 'Tarpaulin Black Back 440gsm']
            : [...BANNER_MATERIALS.slice(0, 4), 'Tarpaulin Black Back 440gsm'])
        : [...BANNER_MATERIALS]
    if (bd) list = list.filter((x) => x !== 'Mesh Vinyl 380gsm')
    return {
      options: list.map((v) => ({ value: v, label: v })),
      note: uv ? 'Tarpaulin 340gsm is for Solvent Ink only.' : '',
    }
  }
  // Bunting (and default)
  const isSolvent = printType === 'Solvent Ink 720 Dpi' || printType === 'Solvent Ink 1200 Dpi'
  const solList = ['Tarpaulin 340gsm', 'Tarpaulin 380gsm', 'Tarpaulin 440gsm', 'Tarpaulin 510gsm']
  const uvList = [
    'Tarpaulin 380gsm', 'Tarpaulin 440gsm', 'Tarpaulin 510gsm',
    'Synthetic Paper 180micron', 'Synthetic Paper 210micron',
  ]
  const active = !printType || isSolvent ? solList : uvList
  const options: InkjetOptionItem[] = active.map((v) => ({ value: v, label: v }))
  if (!printType || isSolvent) {
    for (const sp of ['Synthetic Paper 180micron', 'Synthetic Paper 210micron']) {
      options.push({ value: sp, label: `${sp} (UV and Epson only)`, disabled: true })
    }
  }
  return {
    options,
    note: isSolvent
      ? "Some materials aren't available for Solvent Ink. Change Print Type for more options."
      : printType
        ? 'Tarpaulin 340gsm is for Solvent Ink only.'
        : '',
  }
}

export function getFinishingOptions(
  category: InkjetCategoryName | '',
  material: string,
  widthFt: number | null,
  stickerMode?: StickerMode,
): InkjetOptionItem[] {
  if (category === 'Magnetic Sheet') return [{ value: 'Cut To Size', label: 'Cut To Size' }]
  if (category === 'Fabric') return FABRIC_FINISHING_LIST.map((f) => ({ value: f, label: f }))
  if (category === 'Sticker' && stickerMode) {
    return getStickerFinishings(stickerMode).map((f) => ({ value: f, label: f }))
  }
  const rawList: readonly string[] =
    category === 'Poster'
      ? ['Cut To Size']
      : isZigzag(category)
        ? ZIGZAG_FINISHING_LIST
        : category === 'Billboard'
          ? BILLBOARD_FINISHING_LIST
          : category === 'Backdrop'
            ? BACKDROP_FINISHING_LIST
            : isBannerFamily(category)
              ? BANNER_FINISHING_LIST
              : BUNTING_FINISHING_LIST

  const noWood = widthFt !== null && pickWoodLength(widthFt) === null
  const noPipe = widthFt !== null && pickPipeLength(widthFt) === null
  const isSyn = material.startsWith('Synthetic')

  return rawList.map((f) => {
    const disabled =
      (f.startsWith('Wood') && noWood)
      || (f.startsWith('PVC Pipe') && noPipe)
      || (isSyn && !SYNTHETIC_ALLOWED_FINISHES.includes(f))
    return { value: f, label: f, disabled }
  })
}

// --- State & Storage ---

export const INKJET_DRAFT_KEY = 'wan-inkjet-draft-v2'
export const INKJET_SAVED_PREFIX = 'wanink|'

export interface InkjetSpecState {
  category: InkjetCategoryName
  orientation: InkjetOrientation
  readySize: PosterReadySizeCode
  unit: string // '' | '1' | '12' | '0.3937007874' | '0.03937007874'
  width: string
  height: string
  qty: string
  printType: string
  material: string
  finishing: string
  // Sticker fields
  stickerType: StickerTypeName
  stickerOption: string
  stickerSubOption: string
  inkSheetSize: string // '24x33' .. '36x46'
  stdSheetSize: string // '' (auto) or '24"(H) × 34"(W)'
  mkLaminate: MkLaminate
  mkDieCut: boolean
  uvPrintOption: string
  inkPrintOption: string
  inkApplication: string
  lamination: string
  plotCutW: string
  plotCutH: string
  // Finishing sub-inputs
  woodCount: string
  nailTop: string
  nailBottom: string
  wireTop: string
  wireBottom: string
  pipeCount: string
  eyeTop: string
  eyeBottom: string
  eyeLeft: string
  eyeRight: string
  stringFoldCount: string
  stringOutsideFt: string
  stringLooseCount: string
  stringLooseLengthFt: string
  // Design & add-ons
  design: InkjetDesignCode
  customDesignFee: string
  designBrief: string
  tripodCount: number
  // Installation
  installation: 'No' | 'Yes'
  installationPrice: string
  installationNote: string
  // Pricing controls
  customerType: InkjetCustomerType
  paymentTerm: InkjetPaymentTerm
  manualPackagePrice: string
}

export function defaultInkjetState(category: InkjetCategoryName): InkjetSpecState {
  const def = getInkjetCategoryByName(category)
  return {
    category,
    orientation: def?.defaultOrientation ?? 'Landscape',
    readySize: '',
    unit: category === 'Fabric' ? '12' : '',
    width: '',
    height: '',
    qty: '',
    printType: '',
    material: category === 'Magnetic Sheet' ? 'Magnetic Sheet 0.8mm' : '',
    finishing: category === 'Poster' || category === 'Magnetic Sheet' ? 'Cut To Size' : '',
    stickerType: '',
    stickerOption: '',
    stickerSubOption: '',
    inkSheetSize: '24x33',
    stdSheetSize: '',
    mkLaminate: 'none',
    mkDieCut: false,
    uvPrintOption: '',
    inkPrintOption: '',
    inkApplication: '',
    lamination: '',
    plotCutW: '',
    plotCutH: '',
    woodCount: '2',
    nailTop: '1',
    nailBottom: '1',
    wireTop: '1',
    wireBottom: '1',
    pipeCount: '2',
    eyeTop: '2',
    eyeBottom: '2',
    eyeLeft: '0',
    eyeRight: '0',
    stringFoldCount: '2',
    stringOutsideFt: '1',
    stringLooseCount: '4',
    stringLooseLengthFt: '3',
    design: '',
    customDesignFee: '',
    designBrief: '',
    tripodCount: 0,
    installation: 'No',
    installationPrice: '',
    installationNote: '',
    customerType: 'Retail',
    paymentTerm: 'cash',
    manualPackagePrice: '',
  }
}

export function loadInkjetDraft(category: InkjetCategoryName): InkjetSpecState {
  const def = defaultInkjetState(category)
  return localEntry(`${INKJET_DRAFT_KEY}:${category}`, {
    fallback: () => def,
    parse: (raw) => { const p = asObject<Partial<InkjetSpecState>>(raw); return p && { ...def, ...p, category } },
  }).get()
}

const draftEntry = (category: InkjetCategoryName) =>
  localEntry<InkjetSpecState | null>(`${INKJET_DRAFT_KEY}:${category}`, { fallback: () => null })

export function saveInkjetDraft(state: InkjetSpecState): void {
  draftEntry(state.category).set(state)
}

export function clearInkjetDraft(category: InkjetCategoryName): void {
  draftEntry(category).clear()
}

const savedPriceEntry = (key: string) =>
  localEntry<number | null>(key, {
    fallback: () => null,
    parse: (raw) => { const n = Number(raw); return Number.isFinite(n) && n >= 0 ? n : undefined },
  })

export const loadInkjetSavedPrice = (key: string): number | null => savedPriceEntry(key).get()

export const saveInkjetSavedPrice = (key: string, value: number): boolean => savedPriceEntry(key).set(value)

export const deleteInkjetSavedPrice = (key: string): void => savedPriceEntry(key).clear()

// --- Derived calculation output ---

export interface EyeletLayout {
  t: number
  b: number
  l: number
  r: number
  z: number // 1 if Zigzag spacing
}

export interface SheetGeometry {
  sheetWMm: number
  sheetHMm: number
  marginMm: number
  usableWMm: number
  usableHMm: number
  gapMm: number
}

export interface MinOrderBoard {
  bwIn: number
  bhIn: number
  cols: number
  rows: number
  shown: number
  pminSqft: number
}

export type GuideMode = '' | 'rod' | 'cut' | 'ws' | 'eye' | 'fold' | 'aws' | 'apk' | 'pocket'

export interface InkjetDerived {
  unitObj: InkjetUnitOption | null
  hideOrientation: boolean
  hidePrintType: boolean
  hideMaterial: boolean
  hideFinishing: boolean
  hideFeetUnit: boolean
  hideInstallation: boolean
  allowedDesignCodes: readonly Exclude<InkjetDesignCode, ''>[]
  // Sticker metadata
  sticker: StickerMode
  stickerSub: StickerSubFieldMeta
  stickerSubDesc: string
  stickerArtworkNote: string
  mkAddOnLabel: string
  availableStdSheets: readonly [number, number][]
  effectiveStdSheet: string
  autoStdSheet: string
  sheetGeom: SheetGeometry
  sheetCapacity: SheetCapacity
  sheetsNeeded: number
  moqSheets: number
  moqError: string
  sheetNote: string
  // Plot cut (Frosted No Print)
  plotCutActive: boolean
  plotCutValid: boolean
  plotCutWNum: number
  plotCutHNum: number
  plotCutArea: number
  plotCutFee: number
  plotCutNote: string
  // Options
  printTypeOptions: readonly string[]
  materialOptions: InkjetOptionItem[]
  materialNote: string
  finishingOptions: InkjetOptionItem[]
  effectivePrintType: string
  effectiveMaterial: string
  effectiveFinishing: string
  effectiveUvPrintOption: string
  effectiveInkPrintOption: string
  effectiveInkApplication: string
  effectiveLamination: string
  // Dimensions
  widthNum: number
  heightNum: number
  widthIn: number
  heightIn: number
  chargedWidthIn: number
  chargedHeightIn: number
  minDimIn: number
  minDimUnit: number
  sizeValid: boolean
  sizeBaseValid: boolean
  widthExceedsMax: boolean
  sizeError: string
  sizeNote: string
  qtyError: string
  posterLowArea: boolean
  posterMinQtyNeeded: number
  panelSplit: PanelSplit | null
  minOrderBoard: MinOrderBoard | null
  minOrderSqft: number
  printTypeNote: string
  laminationNote: string
  finishingWarning: string
  tripodWarning: string
  // Finishing sub-fields visibility
  activeFinishingFields: ('wood' | 'nail' | 'wire' | 'pipe' | 'ceye' | 'stringw' | 'string')[]
  stringWithFold: boolean
  stringLengthFt: number
  stringCount: number
  stringOutsideFt: number
  stringUnitPrice: number
  stringSummaryNote: string
  eyeletCount: number
  eyeletFree: number
  eyeletPaid: number
  eyeletLayout: EyeletLayout
  // Areas & Rates
  qtyNum: number
  qtyValid: boolean
  areaPerPc: number
  actualAreaPerPc: number
  billedTotalArea: number
  ratePerSqft: number | null
  rateLocked: boolean
  storageKey: string
  packagePrice: number | null
  finishingPerPc: number
  finishingTotal: number
  finishingDesc: string
  hasFinishingCharge: boolean
  // Design, Tripod, Installation, Surcharge, Discount, Totals
  designFee: number
  designSelected: boolean
  tripodQty: number
  tripodCost: number
  installationCost: number
  isLoPo: boolean
  creditSurcharge: number
  subtotalGross: number
  hasRoundingRule: boolean
  roundingDiscount: number
  total: number
  pricePerPc: number
  paymentNote: string
  leadTimeText: string
  // Step gating
  doneSteps: boolean[]
  openStep: number
  ready: boolean
  nextStepPrompt: string
  // Preview & Artwork Guide geometry
  wsTopIn: number
  wsSideIn: number
  isPocketBand: boolean
  combinedPocketIn: number
  guideMode: GuideMode
  guideActualText: string
  guideSafeText: string
  guideIntro: string
  guideFooter: string
}

const STEP_PROMPTS = [
  'Select a category.',
  'Select the orientation.',
  'Select the unit.',
  'Enter width and height (minimum 12 in × 12 in).',
  'Select the print type.',
  'Select the material.',
  'Select the finishing.',
  'Enter the quantity.',
  'Choose whether design is needed.',
  'Enter the package price in 02 Pricing.',
] as const

const toInt = (s: string) => Math.max(0, Math.floor(Number(s) || 0))
const fmtIn = (n: number) => `${+n.toFixed(1)}"`
const fmtRM = (n: number) => `RM ${n.toFixed(2)}`

function roundCanvasIn(d: number): number {
  for (const x of [24, 36, 42, 48, 49, 60]) {
    if (d <= x + 1e-9) return x
  }
  return Math.ceil(d / 12 - 1e-9) * 12
}

export function deriveInkjet(
  state: InkjetSpecState,
  savedManualPrice: number | null = null,
  prices?: Prices,
): InkjetDerived {
  const cfg = resolveInkjetConfig(prices)
  const cat = state.category
  const isPoster = cat === 'Poster'
  const isFabric = cat === 'Fabric'
  const isMagnetic = cat === 'Magnetic Sheet'
  const sticker = classifyStickerMode(cat, state.stickerType, state.stickerOption, state.stickerSubOption)

  // Mixed Shape Digital UV forces A4 (213×297 mm) in MM
  const effectiveUnitVal = sticker.isMixedShape
    ? '0.03937007874'
    : (sticker.hideFeetUnit && state.unit === '12' ? '' : state.unit)
  const unitObj = INKJET_UNITS.find((u) => u.value === effectiveUnitVal) ?? null
  const u = unitObj?.inchesPerUnit ?? 0

  const rawWStr = sticker.isMixedShape ? '213' : state.width
  const rawHStr = sticker.isMixedShape ? '297' : state.height
  const w = Number(rawWStr)
  const h = Number(rawHStr)
  const q = Number(state.qty)
  const qtyValid = Number.isInteger(q) && q >= 1
  const qtyNum = qtyValid ? q : 0

  // Print Type
  const printTypeOptions = getPrintTypeOptions(cat, sticker)
  const autoSinglePt = sticker.isDigitalUv ? 'Digital UV Ink 2880dpi' : ''
  const candidatePt = autoSinglePt || state.printType
  const effectivePrintType = printTypeOptions.includes(candidatePt) ? candidatePt : ''

  // Material
  const matResult = getMaterialOptions(cat, effectivePrintType, sticker)
  const materialOptions = matResult.options
  const candidateMat = isMagnetic ? 'Magnetic Sheet 0.8mm' : state.material
  const validMat = materialOptions.find((o) => o.value === candidateMat && !o.disabled)
  const effectiveMaterial = validMat ? validMat.value : ''

  // Sticker sub-fields
  const stickerSub = getStickerSubFieldMeta(
    sticker,
    effectivePrintType,
    effectiveMaterial,
    state.inkPrintOption,
    state.inkApplication,
  )
  const effectiveUvPrintOption = stickerSub.showUvOpt && ['1 Layer Print (White)', '2 Layer Print (White) + (CMYK)'].includes(state.uvPrintOption)
    ? state.uvPrintOption
    : ''
  const effectiveInkPrintOption = stickerSub.showIOpt && stickerSub.iOptOptions.includes(state.inkPrintOption)
    ? state.inkPrintOption
    : ''
  const effectiveInkApplication = stickerSub.showIApp
    ? (stickerSub.iAppForced ?? (stickerSub.iAppOptions.includes(state.inkApplication) ? state.inkApplication : ''))
    : ''
  const effectiveLamination = stickerSub.showILam && stickerSub.iLamOptions.includes(state.lamination)
    ? state.lamination
    : ''

  // Sheet geometry (Mirrorkote / Digital UV / Inkjet Label / FSTD)
  const availableStdSheets = getAvailableStdSheets(sticker, effectiveMaterial)
  const stdSheetLabels = availableStdSheets.map(([sh, sw]) => formatStdSheet(sh, sw))
  const stdGap = sticker.isVehicleDieCut ? 2 : 0
  const wMmRaw = u > 0 && Number.isFinite(w) && w > 0 ? w * u * 25.4 : 0
  const hMmRaw = u > 0 && Number.isFinite(h) && h > 0 ? h * u * 25.4 : 0
  const autoStdPick = pickBestStandardSheet(availableStdSheets, wMmRaw, hMmRaw, qtyValid ? qtyNum : 1, stdGap)
  const autoStdSheet = autoStdPick.label
  const effectiveStdSheet = sticker.isFstd
    ? (state.stdSheetSize && stdSheetLabels.includes(state.stdSheetSize) ? state.stdSheetSize : autoStdSheet)
    : ''

  let sheetWMm = 213
  let sheetHMm = 297
  let marginMm = 10
  let gapMm = 2
  if (sticker.isMirrorkote) {
    sheetWMm = 330.2
    sheetHMm = 482.6
    marginMm = 8
    gapMm = state.mkDieCut ? 5 : 1
  } else if (sticker.isFstd) {
    const m = /^(\d+)"\(H\) × (\d+)"/.exec(effectiveStdSheet)
    if (m) {
      sheetHMm = Number(m[1]) * 25.4
      sheetWMm = Number(m[2]) * 25.4
    }
    marginMm = 10
    gapMm = stdGap
  } else if (stickerSub.showInkSheet) {
    const found = INKJET_LABEL_SHEETS.find((s) => s.value === state.inkSheetSize) ?? INKJET_LABEL_SHEETS[0]
    sheetHMm = found.hIn * 25.4
    sheetWMm = found.wIn * 25.4
    marginMm = 10
    gapMm = 2
  }
  const usableWMm = sticker.isMirrorkote ? 314.2 : sheetWMm - 2 * marginMm
  const usableHMm = sticker.isMirrorkote ? 466.6 : sheetHMm - 2 * marginMm
  const sheetGeom: SheetGeometry = { sheetWMm, sheetHMm, marginMm, usableWMm, usableHMm, gapMm }

  // Dimensions & roll limits (exact HTML line 225)
  const isSyn = effectiveMaterial.startsWith('Synthetic')
  const isCanvas = effectiveMaterial.startsWith('Canvas')
  const isCoarse = effectiveMaterial.startsWith('Coarse')
  const isPolymeric = effectiveMaterial.startsWith('Polymeric')

  let minDimIn = INKJET_MIN_IN
  if (isPoster) minDimIn = isCanvas ? 6 : 2
  else if (sticker.isMirrorkote || sticker.isDigitalUv || sticker.isFstd) minDimIn = 0.3937
  else if (sticker.isInkjetLabel) minDimIn = 0.0001
  else if (isMagnetic) minDimIn = 6
  else if (sticker.isFloor) minDimIn = 12
  else if (sticker.isVehicleCut) minDimIn = isPolymeric ? 12 : 6
  else if (sticker.isWall && !isCoarse) minDimIn = 6
  else if (sticker.isClear || sticker.isOwv || sticker.isWindowWhite || sticker.isFrosted) minDimIn = 6

  const minDimUnit = u > 0 ? +(minDimIn / u).toFixed(2) : minDimIn
  const hasDims = rawWStr.trim() !== '' && rawHStr.trim() !== '' && Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0
  const baseMinOk = u > 0 && hasDims && w * u >= minDimIn - 1e-9 && h * u >= minDimIn - 1e-9

  let fitsSheet = true
  if (baseMinOk) {
    if (sticker.isMirrorkote) {
      fitsSheet = Math.min(w, h) * u <= 12.37 + 1e-9 && Math.max(w, h) * u <= 18.37 + 1e-9
    } else if ((sticker.isDigitalUv || sticker.isInkjetLabel) && !sticker.isMixedShape) {
      fitsSheet = Math.min(w, h) * u <= usableWMm / 25.4 + 1e-9 && Math.max(w, h) * u <= usableHMm / 25.4 + 1e-9
    } else if (sticker.isFstd) {
      const xm = w * u * 25.4
      const ym = h * u * 25.4
      fitsSheet = (xm <= usableWMm + 1e-6 && ym <= usableHMm + 1e-6) || (ym <= usableWMm + 1e-6 && xm <= usableHMm + 1e-6)
    }
  }
  const rawSizeOk = baseMinOk && fitsSheet

  // Roll width limits (synWide)
  const posterLim = isCanvas ? 70 : 60
  const stickerRollLim =
    (sticker.isWindowWhite && effectivePrintType === 'UV Ink 1200 Dpi') || sticker.isFrosted || sticker.isOwv
      ? 48
      : isCoarse
        ? 50
        : effectivePrintType === 'UV Ink 1200 Dpi' && effectiveMaterial.startsWith('IQ')
          ? 79
          : 60

  const stickerAllowsPanels =
    ((sticker.isWall || sticker.isVehicleCut) && effectivePrintType === 'UV Ink 1200 Dpi' && effectiveMaterial.startsWith('IQ'))
    || ((sticker.isWindow && !sticker.isWindowWhite && !sticker.isFrosted || sticker.isFloor) && effectivePrintType === 'UV Ink 1200 Dpi')

  const stickerNeedsRollCheck =
    sticker.active
    && (sticker.isWall || sticker.isVehicleCut || (sticker.isFloor && !sticker.isFstd) || sticker.isClear || sticker.isWindowWhite || sticker.isFrosted)
    && !stickerAllowsPanels
    && Boolean(effectiveMaterial)

  const widthExceedsMax =
    ((isSyn || isCanvas) && rawSizeOk && (isCanvas ? Math.min(w, h) * u : w * u) > posterLim + 1e-9)
    || (isMagnetic && rawSizeOk && Math.min(w, h) * u > 48 + 1e-9)
    || (stickerNeedsRollCheck && rawSizeOk && Math.min(w, h) * u > stickerRollLim + 1e-9)

  const sizeValid = rawSizeOk && !widthExceedsMax
  const sizeBaseValid = rawSizeOk

  const widthIn = sizeValid ? w * u : 0
  const heightIn = sizeValid ? h * u : 0
  const widthFt = sizeValid ? widthIn / 12 : null

  // Finishing
  const finishingOptions = getFinishingOptions(cat, effectiveMaterial, widthFt, sticker)
  const autoSingleFin =
    isPoster || isMagnetic || sticker.isWall || sticker.isOwv || sticker.isClear || sticker.isWindowWhite || sticker.isFrosted
      ? 'Cut To Size'
      : sticker.isInkjetLabel
        ? 'Die-Cut Pages'
        : sticker.isMixedShape
          ? 'Sheet Form (Mixed Shapes)'
          : (sticker.isVehicle || sticker.isFloor || sticker.isRoadtax)
            ? (finishingOptions[0]?.value ?? '')
            : ''
  const rawFin = autoSingleFin || state.finishing
  const validFin = finishingOptions.find((o) => o.value === rawFin && !o.disabled)
  const effectiveFinishing = validFin ? validFin.value : ''

  // Eyelets & string validation
  const f = effectiveFinishing
  const stringWithFold = f === '4 Eyelet with String' || f === INKJET_CUSTOM_EYE_STRING
  const zs = zigzagSpacingIn(f)
  const zi = zs && sizeValid ? Math.ceil(widthIn / zs) : 0
  const zj = zs && sizeValid ? Math.ceil(heightIn / zs) : 0
  const eyeT = toInt(state.eyeTop)
  const eyeB = toInt(state.eyeBottom)
  const eyeL = toInt(state.eyeLeft)
  const eyeR = toInt(state.eyeRight)
  const eyeletCount = isCustomEyelet(f) ? eyeT + eyeB + eyeL + eyeR : zs ? 2 * (zi + zj) : 4
  const eyeletLayout: EyeletLayout = isCustomEyelet(f)
    ? { t: eyeT, b: eyeB, l: eyeL, r: eyeR, z: 0 }
    : zs
      ? { t: zi + 1, b: zi + 1, l: Math.max(0, zj - 1), r: Math.max(0, zj - 1), z: 1 }
      : { t: 2, b: 2, l: 0, r: 0, z: 0 }

  const ceBad = isCustomEyelet(f) && eyeletCount < 1
  const outFtNum = Number(state.stringOutsideFt)
  const looseLenNum = Number(state.stringLooseLengthFt)
  const strErr = f.includes('String') && (stringWithFold ? !(outFtNum >= 1) : !(looseLenNum >= 3))

  const noWood = sizeValid && widthFt !== null && pickWoodLength(widthFt) === null
  const noPipe = sizeValid && widthFt !== null && pickPipeLength(widthFt) === null

  const finishingWarnParts: string[] = []
  if (ceBad) finishingWarnParts.push('Error: enter at least 1 eyelet.')
  if (strErr) {
    finishingWarnParts.push(
      stringWithFold
        ? 'Error: minimum outside length is 1 ft on each side.'
        : 'Error: minimum string length is 3 ft. Please enter 3 ft or more.',
    )
  }
  if (f.startsWith('Wood') && sizeValid && widthFt !== null) {
    const wl = pickWoodLength(widthFt)
    if (wl) finishingWarnParts.push(`Wood used: ${wl}ft`)
  } else if (f.startsWith('PVC Pipe') && sizeValid && widthFt !== null) {
    const pl = pickPipeLength(widthFt)
    if (pl) finishingWarnParts.push(`PVC pipe used: ${pl}ft`)
  }
  if (!isBannerFamily(cat) && !isFabric && !isMagnetic && !sticker.active && (noWood || noPipe)) {
    finishingWarnParts.push(`${noPipe ? 'Wood and PVC pipe are' : 'Wood is'} not available for this width.`)
  }
  const finishingWarning = finishingWarnParts.join(' · ')

  // Charged-size rounding & minimum order sqft
  const wl = sticker.active && (sticker.isWall || sticker.isVehicleCut || sticker.isWindowWhite) && Boolean(effectiveMaterial)
  const ow = sticker.isOwv && Boolean(effectiveMaterial)
  const fl = sticker.isFloor && Boolean(effectiveMaterial)
  const wc = (sticker.isClear || sticker.isFrosted) && Boolean(effectiveMaterial)
  const usesRollRounding = wl || wc || ow || (fl && !sticker.isFstd) || isMagnetic

  const roundPosterSyn = (d: number) => (d >= 12 - 1e-9 ? d : d <= 6 + 1e-9 ? 6 : 12)
  const bothSmall = sizeValid && widthIn <= 6 + 1e-9 && heightIn <= 6 + 1e-9
  let chargedWidthIn = widthIn
  let chargedHeightIn = heightIn
  if (sizeValid) {
    if (usesRollRounding) {
      chargedWidthIn = roundStickerDimIn(widthIn, sticker, effectivePrintType, effectiveMaterial, isMagnetic)
      chargedHeightIn = roundStickerDimIn(heightIn, sticker, effectivePrintType, effectiveMaterial, isMagnetic)
    } else if (isPoster) {
      chargedWidthIn = isCanvas ? roundCanvasIn(widthIn) : bothSmall ? 6 : roundPosterSyn(widthIn)
      chargedHeightIn = isCanvas ? roundCanvasIn(heightIn) : bothSmall ? 12 : roundPosterSyn(heightIn)
    }
  }

  // Tarpaulin 510gsm minimum charged area (client v2): Bunting 2.5 sqft, Banner / Backdrop / Billboard 6.25 sqft
  const tarp510Min = (cat === 'Bunting' || cat === 'Banner' || isBackdropOrBillboard(cat)) && effectiveMaterial === 'Tarpaulin 510gsm'
  const minOrderSqft = tarp510Min
    ? (cat === 'Bunting' ? 2.5 : 6.25)
    : isMagnetic
    ? 4
    : fl
      ? 1
      : ow
        ? 2
        : wc
          ? (sticker.isFrosted ? 4 : 5)
          : wl
            ? (isCoarse ? 16 : sticker.isVehicleCut && isPolymeric ? 20 : effectivePrintType === 'UV Ink 1200 Dpi' ? 4 : 5)
            : isCanvas
              ? 9
              : 4

  const chargedAreaSqIn = sizeValid ? chargedWidthIn * chargedHeightIn : 0
  const posterLowArea = isPoster && sizeValid && qtyValid && chargedAreaSqIn * qtyNum < 144 - 1e-9
  const posterMinQtyNeeded = chargedAreaSqIn > 0 ? Math.ceil(144 / chargedAreaSqIn - 1e-9) : 0

  // Sheet packing capacity & sheets needed
  let sheetCapacity: SheetCapacity = { cap: 0, cols: 0, rows: 0, rotated: false, effWMm: wMmRaw, effHMm: hMmRaw }
  if (sticker.isMixedShape) {
    sheetCapacity = { cap: 1, cols: 1, rows: 1, rotated: false, effWMm: usableWMm, effHMm: usableHMm }
  } else if (sticker.isSheetMode && sizeValid) {
    sheetCapacity = calcSheetCapacity(widthIn * 25.4, heightIn * 25.4, usableWMm, usableHMm, gapMm)
  }
  const sheetsNeeded = sheetCapacity.cap > 0 && qtyValid
    ? (sticker.isMixedShape ? qtyNum : Math.ceil(qtyNum / sheetCapacity.cap))
    : 0
  const moqSheets = sticker.isDigitalUv ? 50 : 1
  const moqLow = sticker.isSlMode && sizeValid && sheetCapacity.cap > 0 && qtyValid && sheetsNeeded < moqSheets

  const fstdSqftPerSheet = (() => {
    if (!sticker.isFstd) return 0
    const m = /^(\d+)"\(H\) × (\d+)"/.exec(effectiveStdSheet)
    if (!m) return 0
    const hIn = Number(m[1])
    const wIn = Number(m[2])
    return (hIn * billedRollWidthIn(wIn)) / 144
  })()

  // Panel split for oversized UV panels
  let panelSplit: PanelSplit | null = null
  const panelEligible =
    ow
    || (wc && !sticker.isFrosted && effectivePrintType === 'UV Ink 1200 Dpi')
    || (fl && sticker.sub === 'Straight Cut' && effectivePrintType === 'UV Ink 1200 Dpi')
    || (wl && effectivePrintType === 'UV Ink 1200 Dpi' && effectiveMaterial.startsWith('IQ'))
  if (panelEligible && sizeValid) {
    const maxRoll = ow || fl ? 48 : wc ? 60 : 79
    panelSplit = computePanelSplit(chargedWidthIn, chargedHeightIn, Math.min(widthIn, heightIn), maxRoll)
  }

  // Frosted plot cut validation
  const plotCutActive = stickerSub.showPlotCut
  const plotCutWNum = Number(state.plotCutW)
  const plotCutHNum = Number(state.plotCutH)
  const plotCutValid = plotCutActive && sizeValid && plotCutWNum > 0 && plotCutHNum > 0 && (
    (plotCutWNum <= w + 1e-9 && plotCutHNum <= h + 1e-9)
    || (plotCutWNum <= h + 1e-9 && plotCutHNum <= w + 1e-9)
  )
  const plotCutArea = plotCutValid ? Math.max(1, (plotCutWNum * plotCutHNum * u * u) / 144) : 0
  const plotCutFee = plotCutValid ? +(plotCutArea * (state.customerType === 'Agent' ? 3.5 : 4.0)).toFixed(2) : 0
  const plotCutNote = plotCutActive
    ? (plotCutWNum > 0 && plotCutHNum > 0 && !plotCutValid
      ? 'Plot cut area must fit inside the sticker size.'
      : `Plot cut charge: RM${state.customerType === 'Agent' ? '3.20' : '4.00'} per sqft of plot cut area (minimum 1 sqft), added to the sticker price.`)
    : ''

  // Areas & Rates
  const areaPerPc = sizeValid ? (chargedWidthIn * chargedHeightIn) / 144 : 0
  const actualAreaPerPc = sizeValid ? (widthIn * heightIn) / 144 : 0
  const usesMinOrder = isPoster || wl || ow || wc || (fl && !sticker.isFstd) || isMagnetic || tarp510Min
  const billedTotalArea = sticker.isFstd
    ? sheetsNeeded * fstdSqftPerSheet
    : usesMinOrder && sizeValid && qtyValid
      ? Math.max(areaPerPc * qtyNum, minOrderSqft)
      : areaPerPc * qtyNum

  const isAgent = state.customerType === 'Agent'
  let ratePerSqft: number | null = null
  if (sizeValid && qtyValid) {
    if (isMagnetic && effectiveMaterial && effectivePrintType) {
      const baseMag = cfg.magneticCost * (isAgent ? cfg.magneticAgentMult : cfg.magneticRetailMult)
      const tier = MAGNETIC_UV_TIERS[billedTotalArea > 11 + 1e-9 ? 2 : billedTotalArea > 4 + 1e-9 ? 1 : 0].code
      const uvAdd = effectivePrintType === 'UV Ink 1200 Dpi' ? cfg.rows[magneticUvKey(tier, state.customerType)] : 0
      ratePerSqft = Math.round((baseMag + uvAdd) * 20) / 20
    } else if (isFabric && effectiveMaterial && effectiveFinishing) {
      ratePerSqft = cfg.rows[fabricRateKey(effectiveMaterial.toLowerCase(), effectiveFinishing === 'Cut To Size' ? 'cut' : 'sewn')]
        ?? (effectiveFinishing === 'Cut To Size' ? cfg.fabricCut : cfg.fabricSewn)
    } else if (sticker.active) {
      ratePerSqft = calcStickerRatePerSqft({
        mode: sticker,
        isAgent,
        markups: cfg.stickerMarkups,
        printType: effectivePrintType,
        material: effectiveMaterial,
        finishing: effectiveFinishing,
        printOption: effectiveInkPrintOption,
        uvPrintOption: effectiveUvPrintOption,
        lamination: effectiveLamination,
        wMm: widthIn * 25.4,
        hMm: heightIn * 25.4,
        qty: qtyNum,
        billedTotalArea,
        sheetWMm,
        sheetHMm,
        usableWMm,
        usableHMm,
        gapMm,
        mkLaminate: state.mkLaminate,
        mkDieCut: state.mkDieCut,
        fsN: sheetsNeeded,
        plotCutOk: plotCutValid,
      })
    } else if (effectivePrintType && effectiveMaterial) {
      ratePerSqft = inkjetRateOf(state.customerType, effectivePrintType, effectiveMaterial, billedTotalArea, prices)
    }
  }

  const storageKey =
    INKJET_SAVED_PREFIX
    + [
      state.customerType, cat, effectivePrintType, effectiveMaterial,
      rawWStr, rawHStr, effectiveUnitVal, state.qty, effectiveFinishing,
    ].join('|')

  const rateLocked = ratePerSqft !== null
  let packagePrice: number | null = null
  if (ratePerSqft !== null) {
    packagePrice = +(billedTotalArea * ratePerSqft + plotCutFee).toFixed(2)
  } else if (state.manualPackagePrice.trim() !== '') {
    const mp = Number(state.manualPackagePrice)
    if (Number.isFinite(mp) && mp >= 0) packagePrice = mp
  } else if (savedManualPrice !== null) {
    packagePrice = savedManualPrice
  }

  // Size error, Qty error & Notes
  const fu = (mm: number) => (u > 0 ? `${+(mm / 25.4 / u).toFixed(2)} ${unitObj?.abbr ?? ''}` : `${Math.round(mm)} mm`)
  let sizeError = ''
  if (u > 0 && rawWStr.trim() !== '' && rawHStr.trim() !== '' && !sizeValid) {
    if (widthExceedsMax) {
      if (isMagnetic) {
        sizeError = 'Roll width for this material is 48 in. The shorter side must be 48 in or less. Change the size.'
      } else if (sticker.active) {
        sizeError = `Roll width for this material is ${stickerRollLim} in. The shorter side must be ${stickerRollLim} in or less. Change the size or material.`
      } else {
        sizeError = `${isCanvas ? 'Canvas' : 'Synthetic Paper'} maximum width is ${posterLim} in (${+(posterLim / u).toFixed(2)} ${unitObj?.abbr ?? ''}). Change the width or material.`
      }
    } else if (sticker.isFstd && Math.min(w, h) * u >= minDimIn - 1e-9) {
      sizeError = `Too large for the sheet (usable ${fu(usableWMm)} × ${fu(usableHMm)}). Choose a bigger sheet or a smaller sticker.`
    } else if (sticker.isMirrorkote && Math.min(w, h) * u >= minDimIn - 1e-9) {
      sizeError = 'Too large for the 13 × 19 in sheet (usable 12.37 × 18.37 in).'
    } else if ((sticker.isDigitalUv || sticker.isInkjetLabel) && Math.min(w, h) * u >= minDimIn - 1e-9) {
      sizeError = `Too large for the sheet (usable ${Math.round(usableWMm)} × ${Math.round(usableHMm)} mm).`
    } else {
      sizeError = `Minimum size is ${minDimIn} in × ${minDimIn} in (${minDimUnit} × ${minDimUnit} ${unitObj?.abbr ?? ''}).`
    }
  }

  let sizeNote = ''
  const tarp510Short = tarp510Min && qtyValid && areaPerPc * qtyNum < minOrderSqft - 1e-9
  if ((isPoster || wl || ow || wc || isMagnetic || tarp510Short) && sizeValid) {
    const notes: string[] = []
    if (Math.abs(chargedWidthIn - widthIn) > 1e-9 || Math.abs(chargedHeightIn - heightIn) > 1e-9) {
      notes.push(`Charged size is ${+chargedWidthIn.toFixed(2)}in × ${+chargedHeightIn.toFixed(2)}in.`)
    }
    if (qtyValid && areaPerPc * qtyNum < minOrderSqft - 1e-9) {
      notes.push(`Minimum order ${minOrderSqft} sqft: charged as ${minOrderSqft}.00 sqft.`)
    }
    sizeNote = notes.join(' ')
  } else if (!sticker.active && !isFabric && sizeValid && Math.min(w, h) * u > 120 + 1e-9) {
    sizeNote = 'Exceeds the 10ft tarpaulin roll width. The print will be made from panels joined by heat seal.'
  }

  const moqError = moqLow
    ? `Minimum order is ${moqSheets} sheet${moqSheets > 1 ? 's' : ''}. Increase to ${moqSheets * sheetCapacity.cap}${sticker.isMixedShape ? ' sheets' : ' pcs'} or more.`
    : ''
  const qtyError = posterLowArea
    ? `Total sheet must be at least 12in × 12in. Increase the quantity to ${posterMinQtyNeeded} or more.`
    : moqError

  const sheetNote = sticker.isMirrorkote && unitObj
    ? 'Gap 1mm (or 5mm if Die Cut), Margin 8mm.'
    : sticker.isSlMode && unitObj
      ? `${stickerSub.showInkSheet || sticker.isFstd ? 'Sheet ' : 'A4 sheet '}${fu(sheetWMm)} × ${fu(sheetHMm)}, safe zone ${fu(usableWMm)} × ${fu(usableHMm)}, Gap ${fu(gapMm)} (Die Cut).`
      : ''

  // Material notes (category-specific overrides matching HTML line 237)
  let materialNote = matResult.note
  if (isMagnetic && effectiveMaterial) {
    materialNote = `Ready in 2-3 working days. Magnetic sheet 0.8mm thick${
      effectivePrintType === 'UV Ink 1200 Dpi' ? ', with a UV printed White sticker on top' : ', cut to size without print'
    }. Roll width 48in, the shorter side must be 48in or less. Minimum order 4 sqft per size, minimum size 6in. Sizes are rounded up to 12, 18, 24, 30, 36, 42 and 48in, and above 48in in steps of 6in. No custom shape, straight rectangular cut only.`
  } else if (isPoster && effectiveMaterial && effectivePrintType) {
    materialNote = `Ready in ${effectivePrintType === 'UV Ink 1200 Dpi' && effectiveMaterial === 'Synthetic Paper 180micron' ? '2-3' : '5-7'} working days.`
  } else if (sticker.active) {
    materialNote = getStickerMaterialNote(sticker, effectivePrintType, effectiveMaterial)
  }

  const stickerSubDesc = sticker.active ? getStickerSubDesc(sticker) : ''
  const stickerArtworkNote = sticker.isInkjetLabel ? NOTE_INKJET_LABEL : sticker.isDigitalUv ? NOTE_DIGITAL_UV : ''

  const mkAddOnLabel = sticker.isMirrorkote && sizeValid
    ? ({ none: 'No Laminate', gloss: 'Gloss Laminate', matte: 'Matte Laminate' }[state.mkLaminate])
      + (state.mkDieCut ? ' + Die Cut' : '')
    : ''

  // Minimum-order board geometry (exact HTML line 247)
  let minOrderBoard: MinOrderBoard | null = null
  const minAp = (isPoster || wl || ow || wc || isMagnetic) && sizeValid && qtyValid && areaPerPc * qtyNum < minOrderSqft - 1e-9
  if (minAp) {
    const candidates = minOrderSqft <= 5 ? [12, 24, 36, 48] : [48, 36, 24, 12]
    for (const hh of candidates) {
      const L = Math.max((144 * minOrderSqft) / hh, hh)
      const S = Math.min((144 * minOrderSqft) / hh, hh)
      let bwIn = 0
      let bhIn = 0
      if (chargedWidthIn <= L + 1e-9 && chargedHeightIn <= S + 1e-9) {
        bwIn = L; bhIn = S
      } else if (chargedWidthIn <= S + 1e-9 && chargedHeightIn <= L + 1e-9) {
        bwIn = S; bhIn = L
      }
      if (bwIn > 0 && bhIn > 0) {
        const cols = Math.max(1, Math.floor(bwIn / chargedWidthIn + 1e-9))
        const rows = Math.max(1, Math.floor(bhIn / chargedHeightIn + 1e-9))
        minOrderBoard = { bwIn, bhIn, cols, rows, shown: Math.min(qtyNum, cols * rows), pminSqft: minOrderSqft }
        break
      }
    }
  }

  // Finishing charge calculation (non-Fabric/non-Sticker/non-Magnetic banner/bunting rules)
  const ctype = state.customerType
  const wsMat = effectiveMaterial ? matCodeOf.get(effectiveMaterial) : 'default'
  // Materials outside the white space list (Canvas etc.) keep the old standard blank rate
  const baseBlank = (wsMat ? cfg.rows[wsRateKey(wsMat, ctype)] : undefined)
    ?? (ctype === 'Agent' ? Math.max(0, +(cfg.blankStd - 0.1).toFixed(2)) : cfg.blankStd)
  const blankRate = baseBlank * (cat === 'Billboard' ? cfg.rows[WS_BILLBOARD_FACTOR_KEY] : 1)
  const isTopBotWS = f === INKJET_WS_LABEL
  const awd = allRoundWhiteSpaceIn(f)
  const apd = allRoundPocketIn(f)
  const topBotPocketIn = f.includes('Pocket') && !awd && !isFabric ? Number((/(\d)in/.exec(f) || [0, 0])[1]) : 0
  const wsTopIn = isTopBotWS ? 3 : awd || topBotPocketIn
  const wsSideIn = awd || apd

  const wsArea = sizeValid && isTopBotWS
    ? (widthIn * 6) / 144
    : sizeValid && awd > 0
      ? ((widthIn + 2 * awd) * (heightIn + 2 * awd) - widthIn * heightIn) / 144
      : 0

  const pocketArea = sizeValid && topBotPocketIn > 0
    ? apd > 0
      ? ((widthIn + 2 * topBotPocketIn) * (heightIn + 2 * topBotPocketIn) - widthIn * heightIn) / 144
      : (widthIn * 2 * topBotPocketIn) / 144
    : 0

  const foldArea = sizeValid && isBannerFamily(cat) && f === INKJET_FOLD_LABEL
    ? ((widthIn + 2) * (heightIn + 2) - widthIn * heightIn) / 144
    : 0

  const baseParts = FINISH_PARTS_MAP[f] ?? []
  const partTotals = baseParts.map((k) => {
    const count =
      k === 'nail' ? toInt(state.nailTop) + toInt(state.nailBottom)
        : k === 'wire' ? toInt(state.wireTop) + toInt(state.wireBottom)
          : k === 'wood' ? toInt(state.woodCount)
            : toInt(state.pipeCount)
    let unitCost = 0
    if (k === 'wood') {
      const wlFt = widthFt !== null ? pickWoodLength(widthFt) : null
      unitCost = wlFt ? Math.round(Math.max(2, wlFt) * cfg.woodFt[ctype] * 100) / 100 : 0
    } else if (k === 'pipe') {
      const pl = widthFt !== null ? pickPipeLength(widthFt) : null
      unitCost = pl ? Math.max(2, pl) * cfg.pipeFt[ctype] + cfg.pipeCap[ctype] : 0
    } else {
      unitCost = cfg.nailWire
    }
    return { kind: k, count, cost: count * unitCost }
  })

  const eyeletFree = sizeValid ? Math.floor((2 * (widthIn + heightIn)) / 60) : 0
  const eyeletPaid = sizeValid && isEyeletFinish(f) ? Math.max(0, eyeletCount - eyeletFree) : 0

  const stringCount = stringWithFold ? toInt(state.stringFoldCount) : toInt(state.stringLooseCount)
  const stringOutsideFt = Math.max(1, Number(state.stringOutsideFt) || 1)
  const stringLengthFt = stringWithFold
    ? (sizeValid ? widthIn / 12 : 0) + 2 * stringOutsideFt
    : Math.max(3, Number(state.stringLooseLengthFt) || 3)
  const stringUnitPrice = Math.round(stringLengthFt * cfg.stringFt * 100) / 100
  const stringCost = sizeValid && f.includes('String') ? stringCount * stringUnitPrice : 0

  const finishingPerPc =
    stringCost
    + (wsArea + pocketArea + foldArea) * blankRate
    + eyeletPaid * cfg.eyelet
    + partTotals.reduce((acc, x) => acc + x.cost, 0)

  const hasFinishingCharge = isTopBotWS || awd > 0 || baseParts.length > 0 || topBotPocketIn > 0 || foldArea > 0 || isEyeletFinish(f)
  const finishingTotal = +(finishingPerPc * qtyNum).toFixed(2)

  let finishingDesc = ''
  if (isTopBotWS || awd > 0) {
    finishingDesc = `${wsArea.toFixed(2)} sqft × ${fmtRM(blankRate)}`
  } else if (topBotPocketIn > 0) {
    finishingDesc = `${pocketArea.toFixed(2)} sqft × ${fmtRM(blankRate)}`
  } else if (isEyeletFinish(f) || foldArea > 0) {
    const bits: string[] = []
    if (foldArea > 0) bits.push(`1in fold ${foldArea.toFixed(2)} sqft × ${fmtRM(blankRate)}`)
    if (isEyeletFinish(f)) {
      bits.push(
        `${zs ? `${eyeletCount} eyelets, ` : ''}${eyeletPaid} paid eyelet${eyeletPaid === 1 ? '' : 's'} × ${fmtRM(cfg.eyelet)} (${Math.min(eyeletCount, eyeletFree)} free)`,
      )
      if (f.includes('String')) {
        bits.push(`${stringCount} string${stringCount === 1 ? '' : 's'} × ${fmtRM(stringUnitPrice)} (${+stringLengthFt.toFixed(2)}ft each)`)
      }
    }
    finishingDesc = bits.join(' + ')
  } else if (partTotals.length > 0) {
    const wlFt = widthFt !== null ? pickWoodLength(widthFt) : null
    finishingDesc = partTotals
      .map((x) => `${x.count} ${x.kind === 'wood' && wlFt ? `${wlFt}ft ` : ''}${x.kind}${x.count === 1 ? '' : 's'}`)
      .join(' + ')
  }

  const activeFinishingFields: ('wood' | 'nail' | 'wire' | 'pipe' | 'ceye' | 'stringw' | 'string')[] = stringWithFold
    ? [...baseParts, 'stringw', ...(f === INKJET_CUSTOM_EYE_STRING ? ['ceye' as const] : [])]
    : f === INKJET_CUSTOM_EYE_ONLY
      ? [...baseParts, 'ceye']
      : f.includes('String')
        ? [...baseParts, 'string']
        : [...baseParts]

  const stringSummaryNote = stringWithFold && sizeValid
    ? `Per string: ${+(widthIn / 12).toFixed(2)} ft in fold + ${+(2 * stringOutsideFt).toFixed(2)} ft outside = ${+stringLengthFt.toFixed(2)} ft. Total: ${stringCount} × ${+stringLengthFt.toFixed(2)} = ${+(stringCount * stringLengthFt).toFixed(2)} ft per piece.`
    : ''

  // Design, tripod, installation
  const allowedDesignCodes: readonly Exclude<InkjetDesignCode, ''>[] = sticker.isLabel
    ? ['No', 'DX', 'CU']
    : ['No', 'W1', 'W4', 'WS', 'WL', 'FD', 'CU']
  const effectiveDesign: InkjetDesignCode = state.design && allowedDesignCodes.includes(state.design) ? state.design : ''
  const customFeeNum = Number(state.customDesignFee) || 0
  const designFee = effectiveDesign === 'CU' ? Math.max(0, customFeeNum) : effectiveDesign ? cfg.design[effectiveDesign] : 0
  const designSelected = Boolean(effectiveDesign) && (effectiveDesign !== 'CU' || customFeeNum > 0)

  const tripodQty = cat === 'Bunting' ? Math.max(0, Math.floor(state.tripodCount || 0)) : 0
  const tripodUnit = ctype === 'Agent' ? cfg.tripodAgent : tripodQty > 3 ? cfg.tripodRetailBulk : cfg.tripodRetail
  const tripodCost = tripodQty * tripodUnit
  const tripodWarning =
    tripodQty > 0 && sizeValid && (widthIn > 36 + 1e-9 || heightIn > 72 + 1e-9)
      ? 'This bunting is larger than 3ft × 6ft. The tripod stand is not recommended for this size.'
      : ''

  const hideOrientation = isFabric || isMagnetic || sticker.hideOrientation
  const hidePrintType = sticker.isMirrorkote || isFabric
  const hideMaterial = sticker.isMirrorkote
  const hideFinishing = sticker.isMirrorkote
  const hideInstallation = sticker.hideInstallation
  const installActive = !hideInstallation && state.installation === 'Yes'
  const instPriceNum = Number(state.installationPrice)
  const installationCost = installActive && Number.isFinite(instPriceNum) && instPriceNum > 0 ? instPriceNum : 0

  // 10-step gating (exact HTML line 237 order, with Inkjet Label swapping steps 2-3 & 4-5)
  const doneSteps: boolean[] = [
    Boolean(cat) && sticker.selectionComplete,
    hideOrientation || Boolean(state.orientation),
    Boolean(unitObj),
    sizeBaseValid,
    hidePrintType || Boolean(effectivePrintType),
    hideMaterial || (
      Boolean(effectiveMaterial)
      && !widthExceedsMax
      && !(stickerSub.showUvOpt && !effectiveUvPrintOption)
      && !(stickerSub.isIcl && !(effectiveInkPrintOption && effectiveInkApplication))
      && !(stickerSub.isFrn && !effectiveInkPrintOption)
      && !(plotCutActive && !plotCutValid)
      && !(stickerSub.isIlm && !sticker.isFstd && !effectiveLamination)
    ),
    hideFinishing || (Boolean(effectiveFinishing) && !strErr && !ceBad),
    qtyValid && !posterLowArea && !moqLow && !(stickerSub.isIlm && sticker.isFstd && !effectiveLamination),
    designSelected,
    packagePrice !== null && packagePrice >= 0 && (!installActive || installationCost > 0),
  ]
  if (sticker.isInkjetLabel) {
    const [uDone, sDone, pDone, mDone] = [doneSteps[2], doneSteps[3], doneSteps[4], doneSteps[5]]
    doneSteps[2] = pDone
    doneSteps[3] = mDone
    doneSteps[4] = uDone
    doneSteps[5] = sDone
  }
  let openStep = 0
  while (openStep < doneSteps.length && doneSteps[openStep]) openStep++
  const ready = openStep >= doneSteps.length

  // Totals: Installation + LO/PO + Universal 10-sen floor + Retail cash <50 sen ringgit drop
  const pkgNum = packagePrice ?? 0
  const sub0 = pkgNum + finishingTotal + designFee + tripodCost + installationCost
  const isLoPo = ctype === 'Retail' && state.paymentTerm === 'lo'
  const hasRoundingRule = !isBannerFamily(cat) && !isLoPo
  const order = orderTotal({
    subtotal: sub0, customer: ctype, payment: state.paymentTerm === 'lo' ? 'lo' : 'cash',
    lopoPct: cfg.lopoPct, ringgitRounding: !isBannerFamily(cat),
  })
  const { surcharge: creditSurcharge, roundingDiscount, total } = order
  const subtotalGross = sub0 + creditSurcharge
  const pricePerPc = qtyValid ? (pkgNum + finishingTotal) / qtyNum : 0

  const paymentNote = ready ? order.payNote : ''

  const leadMatch = `${materialNote} ${stickerSubDesc}`.match(/(\d+-\d+)(?: working)? days/)
  const leadTimeText = ready && leadMatch && effectiveDesign === 'No'
    ? `${leadMatch[1]} working days (ready design only)`
    : ''

  // Next step prompt
  let nextStepPrompt: string = STEP_PROMPTS[openStep] ?? ''
  if (!ready) {
    if (sticker.isMirrorkote && openStep === 3) {
      nextStepPrompt = 'Enter width and height (fits a 13 × 19 in sheet, minimum 0.4 in).'
    } else if (sticker.isSlMode && openStep === (sticker.isInkjetLabel ? 5 : 3)) {
      nextStepPrompt = `Enter width and height (fits inside ${Math.round(usableWMm)} × ${Math.round(usableHMm)} mm, minimum 10 mm).`
    } else if (isPoster && openStep === 3) {
      nextStepPrompt = 'Enter width and height (minimum 2 in × 2 in). The total of all pieces must reach at least 12 in × 12 in.'
    } else if (sticker.isInkjetLabel && openStep === 2) {
      nextStepPrompt = 'Select the print type.'
    } else if (sticker.isInkjetLabel && openStep === 3) {
      nextStepPrompt = 'Select the material.'
    } else if (sticker.isInkjetLabel && openStep === 4) {
      nextStepPrompt = 'Select the unit.'
    }
  }

  // Artwork safe-zone guide computation
  const hideGuide = sticker.isSheetMode || (sticker.active && !effectiveFinishing)
  const guideMode: GuideMode = !sizeValid || hideGuide
    ? ''
    : isFabric && f
      ? 'cut'
      : f.startsWith('Wood') || f.startsWith('PVC Pipe')
        ? 'rod'
        : f === 'Cut To Size'
          ? 'cut'
          : f === INKJET_WS_LABEL
            ? 'ws'
            : isEyeletFinish(f)
              ? 'eye'
              : f === INKJET_FOLD_LABEL
                ? 'fold'
                : awd > 0
                  ? 'aws'
                  : apd > 0
                    ? 'apk'
                    : f.includes('Pocket')
                      ? 'pocket'
                      : ''

  const cpk = combinedPocketIn(f)
  const wG = widthIn + 2 * awd
  const hG = heightIn + 2 * awd
  const isPv = f.startsWith('PVC Pipe')
  const isShaped = f.includes('Swallowtail') || f.includes('Pointed')
  const safeH = zs ? 4 : (guideMode === 'cut' || guideMode === 'eye' || guideMode === 'fold' || guideMode === 'apk') ? 2 : isShaped ? 8 : 4
  const safeW = zs ? 6 : guideMode === 'aws' ? 4 : 2
  const guideActualText = guideMode
    ? `${fmtIn(heightIn)} (H) × ${fmtIn(widthIn)} (W)${guideMode === 'aws' ? `, order size ${fmtIn(hG)} × ${fmtIn(wG)}` : ''}`
    : ''
  const guideSafeText = guideMode
    ? `${fmtIn(Math.max(0, heightIn - safeH))} (H) × ${fmtIn(Math.max(0, widthIn - safeW))} (W)`
    : ''

  let guideIntro = ''
  let guideFooter = ''
  if (guideMode) {
    const thingMap: Record<string, string> = {
      rod: isPv ? 'PVC pipe' : 'wood',
      ws: 'white space',
      eye: 'eyelets',
      pocket: 'pocket',
      cut: 'trimming',
      fold: 'fold',
    }
    const bn = isBannerFamily(cat)
    const intros: Record<Exclude<GuideMode, ''>, string> = {
      rod: isShaped
        ? 'PVC pipe is fitted at the top and above the cut shape at the bottom. Keep text and logos inside the safe zone (2" from the top, clear of the cut shape at the bottom).'
        : `${isPv ? 'PVC pipe' : 'Wood'} is fitted at the top and bottom of the bunting. Keep text and logos inside the safe zone (2" top and bottom, 1" left and right).`,
      cut: 'All four edges are trimmed with a knife after printing. Keep text and logos inside the 1" safe zone on every side.',
      ws: 'A 3" blank strip is added at the top and bottom for the customer to fit wood or pipe. Keep text and logos inside the safe zone (2" from the printed top and bottom).',
      eye: `${bn ? `All four edges are folded 1" to the back, then ${zs ? `eyelets are punched all around the edge, one every ${zs}"` : isCustomEyelet(f) ? 'eyelets are punched at the positions you choose' : 'an eyelet is punched at each corner'}${f.includes('with String') ? ' and a string is tied to each eyelet' : f.includes('String') ? '. String (4mm) is supplied separately' : ''}. ` : 'An eyelet is punched at each of the four corners. '}Keep text and logos inside the 1" safe zone so no eyelet goes through them.`,
      fold: 'All four edges are folded 1" to the back. Keep text and logos inside the 1" safe zone on every side so the fold does not cover them.',
      aws: `A ${awd}" white border is added on all four sides of the printed size, so the order size is ${awd * 2}" bigger in height and width.${cpk ? ` The white border is folded into a ${cpk}" pocket.` : ''} For backdrop we suggest adding an extra 3"–6" colour bleed all round. Keep text and logos inside the safe zone (2" from every edge).`,
      apk: `All four edges are folded into a ${apd}" pocket. Keep text and logos inside the 1" safe zone on every side so the pocket does not cover them.`,
      pocket: 'The top and bottom are folded into a pocket for a pole. Keep text and logos inside the safe zone (2" top and bottom, 1" left and right).',
    }
    guideIntro = intros[guideMode]
    guideFooter =
      guideMode === 'aws'
        ? 'If the artwork ignores the safe zone, we print it as supplied and are not responsible if the wording sits too near the edges.'
        : guideMode === 'apk'
          ? 'If the artwork ignores the safe zone, we print it as supplied and are not responsible if the pocket covers the design or text.'
          : guideMode === 'fold'
            ? 'If the artwork ignores the safe zone, we print it as supplied and are not responsible if the fold covers the design or text.'
            : guideMode === 'cut'
              ? 'If the artwork ignores the safe zone, we print it as supplied and are not responsible if text or design near the edge is trimmed off.'
              : `If the artwork ignores the safe zone, we print it as supplied and are not responsible if the ${guideMode === 'ws' ? 'wood or pipe fitted later' : thingMap[guideMode]} covers the design or text.`

    // Fabric-specific artwork guide wording (exact HTML line 323)
    if (isFabric && f) {
      const pm = /^(\d)in Pocket/.exec(f)
      if (f === 'All Round Stitching') {
        guideIntro = 'All four edges are stitched. Keep text and logos inside the 1" safe zone on every side so the stitches do not reach them.'
      } else if (pm) {
        guideIntro = `A ${pm[1]}in pocket is sewn on the left side${f.includes('Tails') ? ', with 2 tails (ties)' : ''}. The pocket is sewn directly on your design. If you do not want the stitches on your design, move your design inward by the pocket size. Keep text and logos inside the 1" safe zone all round.`
      }
      if (f !== 'Cut To Size') {
        guideFooter = 'If you do not mind the stitches reaching your text or design, we proceed with your artwork as supplied. We are not responsible if the stitches are on your design or text.'
      }
    }
  }

  return {
    unitObj,
    hideOrientation,
    hidePrintType,
    hideMaterial,
    hideFinishing,
    hideFeetUnit: sticker.hideFeetUnit,
    hideInstallation,
    allowedDesignCodes,
    sticker,
    stickerSub,
    stickerSubDesc,
    stickerArtworkNote,
    mkAddOnLabel,
    availableStdSheets,
    effectiveStdSheet,
    autoStdSheet,
    sheetGeom,
    sheetCapacity,
    sheetsNeeded,
    moqSheets,
    moqError,
    sheetNote,
    plotCutActive,
    plotCutValid,
    plotCutWNum: Number.isFinite(plotCutWNum) ? plotCutWNum : 0,
    plotCutHNum: Number.isFinite(plotCutHNum) ? plotCutHNum : 0,
    plotCutArea,
    plotCutFee,
    plotCutNote,
    printTypeOptions,
    materialOptions,
    materialNote,
    finishingOptions,
    effectivePrintType,
    effectiveMaterial,
    effectiveFinishing,
    effectiveUvPrintOption,
    effectiveInkPrintOption,
    effectiveInkApplication,
    effectiveLamination,
    widthNum: Number.isFinite(w) ? w : 0,
    heightNum: Number.isFinite(h) ? h : 0,
    widthIn,
    heightIn,
    chargedWidthIn,
    chargedHeightIn,
    minDimIn,
    minDimUnit,
    sizeValid,
    sizeBaseValid,
    widthExceedsMax,
    sizeError,
    sizeNote,
    qtyError,
    posterLowArea,
    posterMinQtyNeeded,
    panelSplit,
    minOrderBoard,
    minOrderSqft,
    printTypeNote: PRINT_TYPE_NOTES[effectivePrintType] ?? '',
    laminationNote: isPoster && effectivePrintType.startsWith('Epson') ? 'Lamination required: Custom Quote' : '',
    finishingWarning,
    tripodWarning,
    activeFinishingFields,
    stringWithFold,
    stringLengthFt,
    stringCount,
    stringOutsideFt,
    stringUnitPrice,
    stringSummaryNote,
    eyeletCount,
    eyeletFree,
    eyeletPaid,
    eyeletLayout,
    qtyNum,
    qtyValid,
    areaPerPc,
    actualAreaPerPc,
    billedTotalArea,
    ratePerSqft,
    rateLocked,
    storageKey,
    packagePrice,
    finishingPerPc,
    finishingTotal,
    finishingDesc,
    hasFinishingCharge,
    designFee,
    designSelected,
    tripodQty,
    tripodCost,
    installationCost,
    isLoPo,
    creditSurcharge,
    subtotalGross,
    hasRoundingRule,
    roundingDiscount,
    total,
    pricePerPc,
    paymentNote,
    leadTimeText,
    doneSteps,
    openStep,
    ready,
    nextStepPrompt,
    wsTopIn,
    wsSideIn,
    isPocketBand: topBotPocketIn > 0,
    combinedPocketIn: cpk,
    guideMode,
    guideActualText,
    guideSafeText,
    guideIntro,
    guideFooter,
  }
}
