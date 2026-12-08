/**
 * Pure WAN ADVERTISING Inkjet Printing Calculator engine.
 * Faithful port of wan-inkjet-calculator.html pricing tables, category rules,
 * finishing charges, Retail/Agent tiers, LO/PO +15% surcharge, Retail rounding
 * discount (< RM0.50 on Bunting & Poster), 10-step gating, and safe-zone geometry.
 */

import type { Prices } from '../prices'

export type InkjetCategoryName =
  | 'Bunting'
  | 'Banner'
  | 'Backdrop'
  | 'Billboard'
  | 'Zigzag Banner'
  | 'Poster'
  | 'Sticker'
  | 'Signboard Printing Material'
  | 'Lightbox Printing Material'
  | 'Fabric'

export type InkjetCategorySlug =
  | 'bunting'
  | 'banner'
  | 'backdrop'
  | 'billboard'
  | 'zigzag_banner'
  | 'poster'
  | 'sticker'
  | 'signboard_material'
  | 'lightbox_material'
  | 'fabric'

export type InkjetCustomerType = 'Retail' | 'Agent'
export type InkjetPaymentTerm = 'cash' | 'lo'
export type InkjetOrientation = '' | 'Landscape' | 'Portrait'
export type InkjetDesignCode = '' | 'No' | 'W1' | 'W4' | 'WS' | 'WL' | 'FD' | 'CU'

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
      en: 'High-res UV & Epson print on Synthetic Paper or Canvas',
      ms: 'Cetakan UV & Epson resolusi tinggi pada Kertas Sintetik / Kanvas',
    },
    tags: ['UV 1200 / Epson 1440', 'Synthetic · Canvas'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'sticker',
    name: 'Sticker',
    live: false,
    accentHex: '#64748b',
    fromRate: { en: 'Coming soon', ms: 'Akan datang' },
    desc: {
      en: 'Large-format inkjet vinyl, clear & reflective sticker',
      ms: 'Stiker vinyl, lutsinar & reflektif cetakan inkjet',
    },
    tags: ['Pricing pending'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'signboard_material',
    name: 'Signboard Printing Material',
    live: false,
    accentHex: '#64748b',
    fromRate: { en: 'Coming soon', ms: 'Akan datang' },
    desc: {
      en: 'Vinyl sticker & tarpaulin skins for signboard mounting',
      ms: 'Bahan cetakan vinyl & tarpaulin untuk papan tanda',
    },
    tags: ['Pricing pending'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'lightbox_material',
    name: 'Lightbox Printing Material',
    live: false,
    accentHex: '#64748b',
    fromRate: { en: 'Coming soon', ms: 'Akan datang' },
    desc: {
      en: 'Backlit film & translite prints for illuminated displays',
      ms: 'Filem backlit & translite untuk kotak lampu',
    },
    tags: ['Pricing pending'],
    defaultOrientation: 'Landscape',
  },
  {
    slug: 'fabric',
    name: 'Fabric',
    live: false,
    accentHex: '#64748b',
    fromRate: { en: 'Coming soon', ms: 'Akan datang' },
    desc: {
      en: 'Satin, polyester & textile printing with SEG or hemming',
      ms: 'Cetakan kain satin, poliester & tekstil dengan SEG / kelim',
    },
    tags: ['Pricing pending'],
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

export const INKJET_MIN_IN = 12
export const INKJET_WS_LABEL = 'Top & Bottom 3in White Space'
export const INKJET_FOLD_LABEL = 'All Round 1in Fold'
export const INKJET_CUSTOM_EYE_STRING = 'Custom Eyelet with String'
export const INKJET_CUSTOM_EYE_ONLY = 'Custom Eyelet Only'

export const PRINT_TYPE_NOTES: Record<string, string> = {
  'Solvent Ink 720 Dpi': 'Colour lasts around 3 months. For outdoor use.',
  'Solvent Ink 1200 Dpi': 'Colour lasts around 6 months. For outdoor use.',
  'UV Ink 1200 Dpi': 'Colour lasts around 24 months. For indoor and outdoor use.',
  'Epson Ink 1440 Dpi': 'Colour lasts around 24 months. For indoor and outdoor use.',
}

const ALL_PRINT_TYPES = [
  'Solvent Ink 720 Dpi',
  'UV Ink 1200 Dpi',
  'Epson Ink 1440 Dpi',
  'Solvent Ink 1200 Dpi',
] as const

const BD_PRINT_TYPES = ['UV Ink 1200 Dpi', 'Solvent Ink 720 Dpi', 'Solvent Ink 1200 Dpi'] as const
const BANNER_PRINT_TYPES = ['Solvent Ink 720 Dpi', 'UV Ink 1200 Dpi', 'Solvent Ink 1200 Dpi'] as const
const POSTER_PRINT_TYPES = ['UV Ink 1200 Dpi', 'Epson Ink 1440 Dpi'] as const

const BANNER_MATERIALS = [
  'Tarpaulin 340gsm',
  'Tarpaulin 380gsm',
  'Tarpaulin 440gsm',
  'Tarpaulin 510gsm',
  'Tarpaulin Black Back 440gsm',
  'Mesh Vinyl 380gsm',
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
  'inkjet.lopo_pct': 15,
  'inkjet.finish.eyelet': 0.4,
  'inkjet.finish.string_ft': 0.105,
  'inkjet.finish.nail_wire': 0.1,
  'inkjet.finish.wood_ft.retail': 0.5,
  'inkjet.finish.wood_ft.agent': 0.35,
  'inkjet.finish.pipe.retail': 0.8,
  'inkjet.finish.pipe.agent': 0.7,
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
  blankStd: number
  blankLight: number
  tripodRetail: number
  tripodRetailBulk: number
  tripodAgent: number
  design: Record<Exclude<InkjetDesignCode, ''>, number>
}

function sheetNum(prices: Prices | undefined, key: InkjetRateKey): number {
  const v = prices?.[key]
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : INKJET_DEFAULT_RATES[key]
}

export function resolveInkjetConfig(prices?: Prices): InkjetPricingConfig {
  return {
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
      CU: 0,
    },
  }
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
  const cfg = resolveInkjetConfig(prices)
  const small = totalArea < 11
  let retail: number | null = null
  if (printType === 'UV Ink 1200 Dpi' && material === 'Canvas 400micron') {
    retail = cfg.canvas
  } else {
    if (printType.startsWith('Solvent') && material.startsWith('Synthetic')) return null
    const pair = cfg.base[printType]
    const addon = cfg.matAddon[material]
    if (!pair || addon === undefined) return null
    retail = +((small ? pair[0] : pair[1]) + addon).toFixed(2)
  }
  if (customerType === 'Retail') return retail
  const disc = small ? cfg.agentDiscLo : cfg.agentDiscHi
  return Math.max(0, +(retail - disc).toFixed(2))
}

// --- Category / Finishing predicates matching wan-inkjet-calculator.html ---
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

export function getPrintTypeOptions(category: InkjetCategoryName | ''): readonly string[] {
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
): { options: InkjetOptionItem[]; note: string } {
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
): InkjetOptionItem[] {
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

export const INKJET_DRAFT_KEY = 'wan-inkjet-draft-v1'
export const INKJET_SAVED_PREFIX = 'wanink|'

export interface InkjetSpecState {
  category: InkjetCategoryName
  orientation: InkjetOrientation
  unit: string // '' | '1' | '12' | '0.3937007874' | '0.03937007874'
  width: string
  height: string
  qty: string
  printType: string
  material: string
  finishing: string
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
  // Design & add-on
  design: InkjetDesignCode
  customDesignFee: string
  designBrief: string
  tripodCount: number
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
    unit: '',
    width: '',
    height: '',
    qty: '',
    printType: '',
    material: '',
    finishing: category === 'Poster' ? 'Cut To Size' : '',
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
    customerType: 'Retail',
    paymentTerm: 'cash',
    manualPackagePrice: '',
  }
}

export function loadInkjetDraft(category: InkjetCategoryName): InkjetSpecState {
  const def = defaultInkjetState(category)
  try {
    const raw = localStorage.getItem(`${INKJET_DRAFT_KEY}:${category}`)
    if (!raw) return def
    const parsed = JSON.parse(raw) as Partial<InkjetSpecState>
    if (!parsed || typeof parsed !== 'object') return def
    return { ...def, ...parsed, category }
  } catch {
    return def
  }
}

export function saveInkjetDraft(state: InkjetSpecState): void {
  try {
    localStorage.setItem(`${INKJET_DRAFT_KEY}:${state.category}`, JSON.stringify(state))
  } catch { /* ignore */ }
}

export function clearInkjetDraft(category: InkjetCategoryName): void {
  try {
    localStorage.removeItem(`${INKJET_DRAFT_KEY}:${category}`)
  } catch { /* ignore */ }
}

export function loadInkjetSavedPrice(key: string): number | null {
  try {
    const raw = localStorage.getItem(key)
    if (raw == null) return null
    const parsed = Number(JSON.parse(raw))
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
  } catch {
    return null
  }
}

export function saveInkjetSavedPrice(key: string, value: number): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function deleteInkjetSavedPrice(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch { /* ignore */ }
}

// --- Derived calculation output ---

export interface EyeletLayout {
  t: number
  b: number
  l: number
  r: number
  z: number // 1 if Zigzag spacing
}

export type GuideMode = '' | 'rod' | 'cut' | 'ws' | 'eye' | 'fold' | 'aws' | 'apk' | 'pocket'

export interface InkjetDerived {
  unitObj: InkjetUnitOption | null
  printTypeOptions: readonly string[]
  materialOptions: InkjetOptionItem[]
  materialNote: string
  finishingOptions: InkjetOptionItem[]
  effectivePrintType: string
  effectiveMaterial: string
  effectiveFinishing: string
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
  // Design, Tripod, Surcharge, Discount, Totals
  designFee: number
  designSelected: boolean
  tripodQty: number
  tripodCost: number
  isLoPo: boolean
  creditSurcharge: number
  subtotalGross: number
  hasRoundingRule: boolean
  roundingDiscount: number
  total: number
  pricePerPc: number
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
  'Enter the quantity.',
  'Select the print type.',
  'Select the material.',
  'Select the finishing.',
  'Choose whether design is needed.',
  'Enter the package price in 02 Pricing.',
] as const

const toInt = (s: string) => Math.max(0, Math.floor(Number(s) || 0))
const fmtIn = (n: number) => `${+n.toFixed(1)}"`
const fmtRM = (n: number) => `RM ${n.toFixed(2)}`

export function deriveInkjet(
  state: InkjetSpecState,
  savedManualPrice: number | null = null,
  prices?: Prices,
): InkjetDerived {
  const cfg = resolveInkjetConfig(prices)
  const cat = state.category
  const unitObj = INKJET_UNITS.find((u) => u.value === state.unit) ?? null
  const u = unitObj?.inchesPerUnit ?? 0
  const w = Number(state.width)
  const h = Number(state.height)
  const q = Number(state.qty)
  const qtyValid = Number.isInteger(q) && q >= 1
  const qtyNum = qtyValid ? q : 0

  const printTypeOptions = getPrintTypeOptions(cat)
  const effectivePrintType = printTypeOptions.includes(state.printType) ? state.printType : ''

  const { options: materialOptions, note: materialNote } = getMaterialOptions(cat, effectivePrintType)
  const validMat = materialOptions.find((o) => o.value === state.material && !o.disabled)
  const effectiveMaterial = validMat ? validMat.value : ''

  const isPoster = cat === 'Poster'
  const isSyn = effectiveMaterial.startsWith('Synthetic')
  const isCanvas = effectiveMaterial.startsWith('Canvas')
  const minDimIn = isPoster ? 1 : INKJET_MIN_IN
  const minDimUnit = u > 0 ? +(minDimIn / u).toFixed(2) : minDimIn

  const hasDims = state.width.trim() !== '' && state.height.trim() !== '' && Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0
  const rawSizeOk = u > 0 && hasDims && w * u >= minDimIn - 1e-9 && h * u >= minDimIn - 1e-9
  const maxWidthIn = isCanvas ? 70 : 60
  const widthExceedsMax = (isSyn || isCanvas) && rawSizeOk && w * u > maxWidthIn + 1e-9
  const sizeValid = rawSizeOk && !widthExceedsMax
  const sizeBaseValid = rawSizeOk

  const widthIn = sizeValid ? w * u : 0
  const heightIn = sizeValid ? h * u : 0
  const widthFt = sizeValid ? widthIn / 12 : null

  const finishingOptions = getFinishingOptions(cat, effectiveMaterial, widthFt)
  const rawFin = cat === 'Poster' ? 'Cut To Size' : state.finishing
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
  const eyeletCount = isCustomEyelet(f)
    ? eyeT + eyeB + eyeL + eyeR
    : zs
      ? 2 * (zi + zj)
      : 4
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
  if (!isBannerFamily(cat) && (noWood || noPipe)) {
    finishingWarnParts.push(`${noPipe ? 'Wood and PVC pipe are' : 'Wood is'} not available for this width.`)
  }
  const finishingWarning = finishingWarnParts.join(' · ')

  // Poster charged-size rounding + minimum order area (4 sqft Synthetic / 9 sqft Canvas)
  const roundSide = (d: number) => (d >= 12 - 1e-9 ? d : d <= 6 + 1e-9 ? 6 : 12)
  const bothSmall = sizeValid && widthIn <= 6 + 1e-9 && heightIn <= 6 + 1e-9
  const chargedWidthIn = isPoster && sizeValid ? (bothSmall ? 6 : roundSide(widthIn)) : widthIn
  const chargedHeightIn = isPoster && sizeValid ? (bothSmall ? 12 : roundSide(heightIn)) : heightIn
  const posterMinSqft = isCanvas ? 9 : 4
  const areaPerPc = sizeValid ? (chargedWidthIn * chargedHeightIn) / 144 : 0
  const actualAreaPerPc = sizeValid ? (widthIn * heightIn) / 144 : 0
  const billedTotalArea =
    isPoster && sizeValid && qtyValid
      ? Math.max(areaPerPc * qtyNum, posterMinSqft)
      : areaPerPc * qtyNum

  const ratePerSqft =
    sizeValid && qtyValid && effectivePrintType && effectiveMaterial
      ? inkjetRateOf(state.customerType, effectivePrintType, effectiveMaterial, billedTotalArea, prices)
      : null

  const storageKey =
    INKJET_SAVED_PREFIX
    + [
      state.customerType, cat, effectivePrintType, effectiveMaterial,
      state.width, state.height, state.unit, state.qty, effectiveFinishing,
    ].join('|')

  const rateLocked = ratePerSqft !== null
  let packagePrice: number | null = null
  if (rateLocked) {
    packagePrice = +(billedTotalArea * ratePerSqft).toFixed(2)
  } else if (state.manualPackagePrice.trim() !== '') {
    const mp = Number(state.manualPackagePrice)
    if (Number.isFinite(mp) && mp >= 0) packagePrice = mp
  } else if (savedManualPrice !== null) {
    packagePrice = savedManualPrice
  }

  // Size error & informational notes
  let sizeError = ''
  if (u > 0 && state.width.trim() !== '' && state.height.trim() !== '' && !sizeValid) {
    sizeError = widthExceedsMax
      ? `${isCanvas ? 'Canvas' : 'Synthetic Paper'} maximum width is ${maxWidthIn} in (${+(maxWidthIn / u).toFixed(2)} ${unitObj?.abbr ?? ''}). Change the width or material.`
      : `Minimum size is ${minDimIn} in × ${minDimIn} in (${minDimUnit} × ${minDimUnit} ${unitObj?.abbr ?? ''}).`
  }

  let sizeNote = ''
  if (isPoster && sizeValid) {
    const notes: string[] = []
    if (Math.abs(chargedWidthIn - widthIn) > 1e-9 || Math.abs(chargedHeightIn - heightIn) > 1e-9) {
      notes.push(`Charged size: ${+chargedWidthIn.toFixed(2)} × ${+chargedHeightIn.toFixed(2)} in.`)
    }
    if (qtyValid && areaPerPc * qtyNum < posterMinSqft - 1e-9) {
      notes.push(`Minimum order ${posterMinSqft} sqft: charged as ${posterMinSqft}.00 sqft.`)
    }
    sizeNote = notes.join(' ')
  } else if (sizeValid && Math.min(w, h) * u > 120 + 1e-9) {
    sizeNote = 'Exceeds the 10ft tarpaulin roll width. The print will be made from panels joined by heat seal.'
  }

  // Finishing charge calculation
  const ctype = state.customerType
  const retailBlank = !effectiveMaterial || LIGHT_BLANK_MATERIALS.has(effectiveMaterial) ? cfg.blankLight : cfg.blankStd
  const baseBlank = ctype === 'Agent' ? Math.max(0, +(retailBlank - 0.1).toFixed(2)) : retailBlank
  const blankRate = baseBlank * (cat === 'Billboard' ? 0.7 : 1)
  const isTopBotWS = f === INKJET_WS_LABEL
  const awd = allRoundWhiteSpaceIn(f)
  const apd = allRoundPocketIn(f)
  const topBotPocketIn = f.includes('Pocket') && !awd ? Number((/(\d)in/.exec(f) || [0, 0])[1]) : 0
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
      const wl = widthFt !== null ? pickWoodLength(widthFt) : null
      unitCost = wl ? Math.round(Math.max(2, wl) * cfg.woodFt[ctype] * 100) / 100 : 0
    } else if (k === 'pipe') {
      const pl = widthFt !== null ? pickPipeLength(widthFt) : null
      unitCost = (pl ? Math.max(2, pl) : 0) * cfg.pipeFt[ctype]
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
    const wl = widthFt !== null ? pickWoodLength(widthFt) : null
    finishingDesc = partTotals
      .map((x) => `${x.count} ${x.kind === 'wood' && wl ? `${wl}ft ` : ''}${x.kind}${x.count === 1 ? '' : 's'}`)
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

  // Design, tripod, LO/PO surcharge, Retail rounding discount
  const customFeeNum = Number(state.customDesignFee) || 0
  const designFee = state.design === 'CU' ? Math.max(0, customFeeNum) : state.design ? cfg.design[state.design] : 0
  const designSelected = Boolean(state.design) && (state.design !== 'CU' || customFeeNum > 0)

  const tripodQty = cat === 'Bunting' ? Math.max(0, Math.floor(state.tripodCount || 0)) : 0
  const tripodUnit = ctype === 'Agent' ? cfg.tripodAgent : tripodQty > 3 ? cfg.tripodRetailBulk : cfg.tripodRetail
  const tripodCost = tripodQty * tripodUnit
  const tripodWarning =
    tripodQty > 0 && sizeValid && (widthIn > 36 + 1e-9 || heightIn > 72 + 1e-9)
      ? 'This bunting is larger than 3ft × 6ft. The tripod stand is not recommended for this size.'
      : ''

  // 10-step gating (exact done[] order from wan-inkjet-calculator.html)
  const doneSteps: boolean[] = [
    Boolean(cat),
    Boolean(state.orientation),
    Boolean(unitObj),
    sizeBaseValid,
    qtyValid,
    Boolean(effectivePrintType),
    Boolean(effectiveMaterial) && !widthExceedsMax,
    Boolean(effectiveFinishing) && !strErr && !ceBad,
    designSelected,
    packagePrice !== null && packagePrice >= 0,
  ]
  let openStep = 0
  while (openStep < doneSteps.length && doneSteps[openStep]) openStep++
  const ready = openStep >= doneSteps.length

  const pkgNum = packagePrice ?? 0
  const sub0 = pkgNum + finishingTotal + designFee + tripodCost
  const isLoPo = ctype === 'Retail' && state.paymentTerm === 'lo'
  const creditSurcharge = isLoPo ? Math.round(sub0 * cfg.lopoPct) / 100 : 0
  const subtotalGross = sub0 + creditSurcharge
  const hasRoundingRule = !isBannerFamily(cat)
  const cents = Math.round(subtotalGross * 100) % 100
  const roundingDiscount = ctype === 'Retail' && hasRoundingRule && cents < 50 ? cents / 100 : 0
  const total = +(Math.round(subtotalGross * 100) / 100 - roundingDiscount).toFixed(2)
  const pricePerPc = qtyValid ? (pkgNum + finishingTotal) / qtyNum : 0

  // Artwork safe-zone guide computation
  const guideMode: GuideMode = !sizeValid
    ? ''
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
  }

  return {
    unitObj,
    printTypeOptions,
    materialOptions,
    materialNote,
    finishingOptions,
    effectivePrintType,
    effectiveMaterial,
    effectiveFinishing,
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
    isLoPo,
    creditSurcharge,
    subtotalGross,
    hasRoundingRule,
    roundingDiscount,
    total,
    pricePerPc,
    doneSteps,
    openStep,
    ready,
    nextStepPrompt: STEP_PROMPTS[openStep] ?? '',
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
