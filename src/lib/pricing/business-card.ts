/**
 * Pure Business Card v95 pricing & specification engine.
 * Preserves exact v95 supplier WM cost tables, additive finishing surcharges,
 * multi-design packages (N In 1), markup formula (WM + max(RM15, round(WM * 0.60))),
 * selection keys, and browser-saved manual overrides ("wan-business-card-v1").
 */

import type { Prices } from '../prices'

export const BC_STORAGE_KEY = 'wan-business-card-v1'
export const BC_DRAFT_STORAGE_KEY = 'wan-business-card-draft-v1'

export const BC_CATEGORIES = [
  'Standard Card',
  'Thin Fold',
  'Fat Fold',
  'Custom Die-Cut',
  'Plastic Card',
] as const
export type BcCategory = (typeof BC_CATEGORIES)[number]

/** Categories intentionally locked ("Coming soon") until supplier WM tables exist. */
export const BC_LOCKED_CATEGORIES: readonly BcCategory[] = [
  'Thin Fold',
  'Fat Fold',
  'Custom Die-Cut',
  'Plastic Card',
]

export const isLockedBcCategory = (cat: BcCategory): boolean => BC_LOCKED_CATEGORIES.includes(cat)

export type BcOrientation = 'Landscape' | 'Portrait'
export type BcDesignOption = 'none' | 'one' | 'double'

export const BC_DESIGN_FEES_SEN: Record<BcDesignOption, number> = {
  none: 0,
  one: 2000,
  double: 3000,
}

export const BC_DEFAULT_RATES = {
  'essentials.bc_markup_pct': 60,
  'essentials.bc_min_markup': 15,
  'essentials.bc_design_1': 20,
  'essentials.bc_design_2': 30,
} as const

export interface BcPricingConfig {
  markupPct: number
  minMarkupSen: number
  designFeesSen: Record<BcDesignOption, number>
  isDefaultMarkup: boolean
}

function bcSheetNum(prices: Prices | undefined, key: keyof typeof BC_DEFAULT_RATES): number {
  const v = prices?.[key]
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : BC_DEFAULT_RATES[key]
}

export function resolveBcConfig(prices?: Prices): BcPricingConfig {
  const markupPct = bcSheetNum(prices, 'essentials.bc_markup_pct')
  const minMarkupRm = bcSheetNum(prices, 'essentials.bc_min_markup')
  const design1Rm = bcSheetNum(prices, 'essentials.bc_design_1')
  const design2Rm = bcSheetNum(prices, 'essentials.bc_design_2')
  return {
    markupPct,
    minMarkupSen: Math.round(minMarkupRm * 100),
    designFeesSen: {
      none: 0,
      one: Math.round(design1Rm * 100),
      double: Math.round(design2Rm * 100),
    },
    isDefaultMarkup:
      markupPct === BC_DEFAULT_RATES['essentials.bc_markup_pct']
      && minMarkupRm === BC_DEFAULT_RATES['essentials.bc_min_markup'],
  }
}

export const BC_STANDARD_SIZES = [
  '',
  '89 × 54 mm',
  '86 × 52 mm',
  '89 × 50 mm',
  '86 × 54 mm',
  'custom',
] as const

export const BC_FROSTED_STOCK = 'Frosted Plastic Card 0.4 mm (400 micron)'

export const BC_STANDARD_PAPERS: Record<string, string> = {
  'Gloss Art Card 250 gsm': 'Gloss Art Card 250gsm (2 side coated)',
  'Gloss Art Card 310 gsm': 'Gloss Art Card 310gsm (2 side coated)',
  'Gloss Art Card 360 gsm': 'Gloss Art Card 360gsm (2 side coated)',
  'Matte Art Card 250 gsm': 'Matte Art Card 250gsm',
  'Linen 240 gsm': 'Linen 240gsm',
  'Metal Ice 250 gsm': 'Metal Ice 250gsm',
  'Synthetic Paper 180 micron': 'Synthetic Paper 180micron (0.18mm)',
  'Super White 250 gsm': 'Super White 250gsm',
  'Suwen 240 gsm': 'Suwen 240gsm',
}

export const BC_OTHER_PAPERS = [
  'Gloss Art Card 250 gsm',
  'Gloss Art Card 310 gsm',
  'Gloss Art Card 360 gsm',
  'Linen 240 gsm',
  'Metal Ice 250 gsm',
] as const

export const BC_EMBOSS_PAPERS: readonly string[] = [
  'Gloss Art Card 250 gsm',
  'Gloss Art Card 310 gsm',
  'Linen 240 gsm',
  'Super White 250 gsm',
  'Suwen 240 gsm',
]

export const BC_QUANTITIES: readonly number[] = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900,
  1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000,
]

export const BC_BEST_SELLERS: readonly number[] = [300, 500, 1000]

export const BC_SPOT_QUANTITIES: readonly number[] = BC_QUANTITIES.filter(
  (q) => q === 300 || q === 500 || q >= 1000,
)

export const BC_CORNER_NAMES = ['Top left', 'Top right', 'Bottom right', 'Bottom left'] as const
const [TL, TR, BR, BL] = BC_CORNER_NAMES

export const BC_CORNER_PATTERNS: Record<string, readonly (typeof BC_CORNER_NAMES)[number][]> = {
  RC0601: [TL, TR, BR, BL],
  RC0602: [TL, TR, BL],
  RC0603: [TL, TR, BR],
  RC0604: [TL, BR, BL],
  RC0605: [TR, BR, BL],
  RC0606: [TL, BL],
  RC0607: [TR, BR],
  RC0608: [TL, TR],
  RC0609: [BR, BL],
  RC0610: [TL, BR],
  RC0611: [TR, BL],
  RC0612: [TL],
  RC0613: [TR],
  RC0614: [BL],
  RC0615: [BR],
}

export const BC_CORNER_CHOICES: readonly string[] = Object.keys(BC_CORNER_PATTERNS)

export function formatCornerLabel(code: string): string {
  const corners = BC_CORNER_PATTERNS[code]
  if (!corners) return String(code)
  return `${code} — ${corners.length === 4 ? 'All 4 corners' : corners.join(' + ')}`
}

export function normalizeCornerCode(raw: string | undefined): string {
  if (raw && Object.hasOwn(BC_CORNER_PATTERNS, raw)) return raw
  return 'RC0601'
}

export const BC_FOIL_COLOURS = [
  { name: 'Gold', hex: '#FFD000' },
  { name: 'Silver', hex: '#BDBDBD' },
  { name: 'Green', hex: '#238629' },
  { name: 'Blue', hex: '#197FEA' },
  { name: 'Black', hex: '#282828' },
  { name: 'Red', hex: '#D5123B' },
] as const
export type BcFoilColour = (typeof BC_FOIL_COLOURS)[number]['name']

export const BC_STAMPING_MODES = [
  { label: 'No Hot Stamping', front: 0, back: 0 },
  { label: '1C (Front)', front: 1, back: 0 },
  { label: '1C (Back)', front: 0, back: 1 },
  { label: '1C (Front) + 1C (Back)', front: 1, back: 1 },
  { label: '1C (Front) + 2C (Back)', front: 1, back: 2 },
  { label: '2C (Front)', front: 2, back: 0 },
  { label: '2C (Back)', front: 0, back: 2 },
  { label: '2C (Front) + 1C (Back)', front: 2, back: 1 },
  { label: '2C (Front) + 2C (Back)', front: 2, back: 2 },
] as const

export const BC_STANDARD_LAMINATIONS: Record<string, string> = {
  '': '-- Select Paper Lamination --',
  'Laminasi gloss': 'Gloss Lamination (Both)',
  'Laminasi matte': 'Matte Lamination (Both)',
  'Varnis gloss': 'Gloss Water Based Varnish (Both)(Free)',
  'Soft Touch Lamination': 'Soft Touch Lamination (Both)',
}

export const BC_LEGACY_SURFACES: Record<string, string> = {
  'Varnis gloss': 'Gloss water-based varnish',
  'Laminasi gloss': 'Gloss lamination',
  'Laminasi matte': 'Matte lamination',
  Tiada: 'None',
}

export const BC_SIDE_LABELS: Record<string, string> = {
  '1 muka': '4C (Front)',
  '2 muka': '4C + 4C (Both)',
  'plastic-4c': 'Single-sided (4 Colors)',
  'plastic-white': 'Single-sided (4 Colors + White)',
}

export const BC_PACKAGES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const

export interface BcSavedPrice {
  /** Base print package price in sen (RM × 100). */
  base: number
  /** Legacy add-on fee in sen (always 0 in v95). */
  extra: number
  /** Saved manual design fee in sen. */
  design: number
}

export type BcSavedPriceMap = Record<string, BcSavedPrice>

export function loadBcSavedPrices(): BcSavedPriceMap {
  try {
    const parsed = JSON.parse(localStorage.getItem(BC_STORAGE_KEY) || '{}')
    return parsed && typeof parsed === 'object' ? (parsed as BcSavedPriceMap) : {}
  } catch {
    return {}
  }
}

export function saveBcSavedPrices(map: BcSavedPriceMap): boolean {
  try {
    localStorage.setItem(BC_STORAGE_KEY, JSON.stringify(map))
    return true
  } catch {
    return false
  }
}

// --- Supplier WM cost tables & legacy v74 fallback tables (all values in integer sen, RM × 100) ---
type QtyMap = Record<string, number>

const publishedStandardPrices: QtyMap = {
  '50': 2895, '100': 3350, '200': 4232, '300': 5512, '400': 6784, '500': 7896,
  '600': 9176, '700': 10448, '800': 11728, '900': 13000, '1000': 15712,
  '2000': 29568, '3000': 43432, '4000': 57288, '5000': 71152, '6000': 85008,
  '7000': 98872, '8000': 112728, '9000': 126592, '10000': 140448,
}

const published310Prices: QtyMap = {
  '50': 3000, '100': 3350, '200': 4400, '300': 5680, '400': 6952, '500': 8400,
  '600': 9680, '700': 10952, '800': 12232, '900': 13672, '1000': 16448,
  '2000': 31048, '3000': 45648, '4000': 60248, '5000': 74848, '6000': 89440,
  '7000': 104040, '8000': 118640, '9000': 133240, '10000': 147840,
}

const published360Prices: QtyMap = {
  '50': 3000, '100': 3455, '200': 4568, '300': 6016, '400': 7456, '500': 8904,
  '600': 10352, '700': 11792, '800': 13072, '900': 14512, '1000': 17560,
  '2000': 33264, '3000': 48976, '4000': 64680, '5000': 80392, '6000': 96096,
  '7000': 111808, '8000': 127512, '9000': 143224, '10000': 158928,
}

const publishedMetalIcePrices: QtyMap = {
  '50': 3105, '100': 3659, '200': 5228, '300': 7000, '400': 8773, '500': 10546,
  '600': 12319, '700': 14092, '800': 15864, '900': 17637, '1000': 19408,
  '2000': 36965, '3000': 54520, '4000': 72076, '5000': 89631, '6000': 107188,
  '7000': 124743, '8000': 142298, '9000': 159853, '10000': 177408,
}

const publishedSyntheticPrices: QtyMap = {
  '50': 3315, '100': 3935, '200': 5880, '300': 7864, '400': 10173, '500': 12482,
  '600': 14791, '700': 17100, '800': 19408, '900': 21717, '1000': 24024,
  '2000': 46016, '3000': 68007, '4000': 89999, '5000': 111989, '6000': 133981,
  '7000': 155972, '8000': 177964, '9000': 199954, '10000': 221944,
}

const publishedSuperWhitePrices: QtyMap = {
  '50': 2895, '100': 3245, '200': 3935, '300': 3905, '400': 6112, '500': 5296,
  '600': 8336, '700': 9440, '800': 10720, '900': 11824, '1000': 9648,
  '2000': 17888, '3000': 26448, '4000': 34856, '5000': 43280, '6000': 51888,
  '7000': 60304, '8000': 68728, '9000': 77336, '10000': 85744,
}

const publishedSuwenPrices: QtyMap = {
  '50': 2895, '100': 3245, '200': 3935, '300': 5008, '400': 6112, '500': 7224,
  '600': 8336, '700': 9440, '800': 10720, '900': 11824, '1000': 14232,
  '2000': 26608, '3000': 38992, '4000': 51376, '5000': 63760, '6000': 76136,
  '7000': 88520, '8000': 100904, '9000': 113280, '10000': 125664,
}

const gloss250FrontPrices: QtyMap = {
  '50': 2790, '100': 3140, '200': 3725, '300': 4504, '400': 5608, '500': 6552,
  '600': 7496, '700': 8600, '800': 9544, '900': 10480, '1000': 12752,
  '2000': 23656, '3000': 34560, '4000': 45464, '5000': 56368, '6000': 67264,
  '7000': 78168, '8000': 89072, '9000': 99976, '10000': 110880,
}

const standardFrontPrices = new Map<QtyMap, QtyMap>([
  [publishedStandardPrices, {
    '50': 2790, '100': 3197, '200': 3888, '300': 4898, '400': 5930, '500': 6786,
    '600': 7754, '700': 8677, '800': 9570, '900': 10420, '1000': 12365,
    '2000': 23194, '3000': 33957, '4000': 44644, '5000': 55266, '6000': 65812,
    '7000': 76292, '8000': 86695, '9000': 97032, '10000': 107295,
  }],
  [published310Prices, {
    '50': 2887, '100': 3197, '200': 3983, '300': 5047, '400': 6076, '500': 7220,
    '600': 8180, '700': 9096, '800': 9981, '900': 10957, '1000': 12944,
    '2000': 24354, '3000': 35690, '4000': 46951, '5000': 58136, '6000': 69242,
    '7000': 80279, '8000': 91242, '9000': 102128, '10000': 112941,
  }],
  [published360Prices, {
    '50': 2887, '100': 3294, '200': 4125, '300': 5346, '400': 6517, '500': 7653,
    '600': 8748, '700': 9794, '800': 10666, '900': 11631, '1000': 14600,
    '2000': 26976, '3000': 40058, '4000': 53054, '5000': 65976, '6000': 78812,
    '7000': 91571, '8000': 104246, '9000': 116846, '10000': 129360,
  }],
  [publishedMetalIcePrices, {
    '50': 2984, '100': 3481, '200': 4720, '300': 6220, '400': 7668, '500': 9064,
    '600': 10408, '700': 11703, '800': 12944, '900': 14136, '1000': 15274,
    '2000': 28996, '3000': 42626, '4000': 56168, '5000': 69620, '6000': 82981,
    '7000': 96253, '8000': 109436, '9000': 122527, '10000': 135530,
  }],
  [publishedSyntheticPrices, {
    '50': 3178, '100': 3734, '200': 5309, '300': 6988, '400': 8892, '500': 10728,
    '600': 12498, '700': 14200, '800': 15837, '900': 17405, '1000': 18906,
    '2000': 36095, '3000': 53172, '4000': 70135, '5000': 86986, '6000': 103725,
    '7000': 120351, '8000': 136864, '9000': 153264, '10000': 169552,
  }],
  [publishedSuperWhitePrices, {
    '50': 2790, '100': 3101, '200': 3699, '300': 3637, '400': 5343, '500': 4552,
    '600': 7044, '700': 7840, '800': 8748, '900': 9477, '1000': 7592,
    '2000': 14032, '3000': 20679, '4000': 27164, '5000': 33618, '6000': 40170,
    '7000': 46532, '8000': 52856, '9000': 59279, '10000': 65504,
  }],
  [publishedSuwenPrices, {
    '50': 2790, '100': 3101, '200': 3699, '300': 4450, '400': 5343, '500': 6210,
    '600': 7044, '700': 7840, '800': 8748, '900': 9477, '1000': 11200,
    '2000': 20872, '3000': 30487, '4000': 40037, '5000': 49525, '6000': 58943,
    '7000': 68304, '8000': 77602, '9000': 86829, '10000': 96000,
  }],
])

const gloss250FrontMatteWmCosts: QtyMap = {
  '50': 1290, '100': 1640, '200': 1560, '300': 1870, '400': 3505, '500': 2415,
  '600': 4685, '700': 5375, '800': 5965, '900': 6550, '1000': 4620,
  '2000': 8545, '3000': 12705, '4000': 16750, '5000': 20790, '6000': 24950,
  '7000': 28990, '8000': 32920, '9000': 36960, '10000': 41120,
}

const matte250FrontWmCosts: QtyMap = {
  '50': 1290, '100': 1640, '200': 2225, '300': 2815, '400': 3505, '500': 4095,
  '600': 4685, '700': 5375, '800': 5965, '900': 6550, '1000': 7970,
  '2000': 14785, '3000': 21600, '4000': 28415, '5000': 35230, '6000': 42040,
  '7000': 48855, '8000': 55670, '9000': 62485, '10000': 69300,
}

const matteFrontWmCostsByPaper: Record<string, QtyMap> = {
  'Gloss Art Card 250 gsm': gloss250FrontMatteWmCosts,
  'Gloss Art Card 360 gsm': {
    '50': 1395, '100': 1745, '200': 2435, '300': 3235, '400': 3925, '500': 4620,
    '600': 5420, '700': 6110, '800': 6805, '900': 7600, '1000': 9125,
    '2000': 17095, '3000': 25065, '4000': 33035, '5000': 41005, '6000': 48970,
    '7000': 56940, '8000': 64910, '9000': 72880, '10000': 80850,
  },
  'Gloss Art Card 310 gsm': {
    '50': 1395, '100': 1640, '200': 2330, '300': 2185, '400': 3610, '500': 2625,
    '600': 5000, '700': 5690, '800': 6280, '900': 6970, '1000': 4965,
    '2000': 9010, '3000': 13400, '4000': 17670, '5000': 21830, '6000': 26220,
    '7000': 30490, '8000': 34650, '9000': 38810, '10000': 43195,
  },
  'Matte Art Card 250 gsm': matte250FrontWmCosts,
}

const matteWmCostsByPaper: Record<string, QtyMap> = {
  'Gloss Art Card 250 gsm': {
    '50': 1395, '100': 1850, '200': 1765, '300': 2290, '400': 4240, '500': 2835,
    '600': 5735, '700': 6530, '800': 7330, '900': 8125, '1000': 5660,
    '2000': 10395, '3000': 15360, '4000': 20330, '5000': 25065, '6000': 30260,
    '7000': 35230, '8000': 39965, '9000': 44930, '10000': 49895,
  },
  'Gloss Art Card 310 gsm': {
    '50': 1500, '100': 1850, '200': 2750, '300': 2500, '400': 4345, '500': 3045,
    '600': 6050, '700': 6845, '800': 7645, '900': 8545, '1000': 6005,
    '2000': 10975, '3000': 16170, '4000': 21485, '5000': 26450, '6000': 31880,
    '7000': 37075, '8000': 42040, '9000': 47355, '10000': 52555,
  },
  'Gloss Art Card 360 gsm': {
    '50': 1500, '100': 1955, '200': 2855, '300': 3760, '400': 4660, '500': 5565,
    '600': 6470, '700': 7370, '800': 8170, '900': 9070, '1000': 10975,
    '2000': 20790, '3000': 30610, '4000': 40425, '5000': 50245, '6000': 60060,
    '7000': 69880, '8000': 79695, '9000': 89515, '10000': 99330,
  },
  'Matte Art Card 250 gsm': {
    '50': 1395, '100': 1850, '200': 2645, '300': 3445, '400': 4240, '500': 4935,
    '600': 5735, '700': 6530, '800': 7330, '900': 8125, '1000': 9820,
    '2000': 18480, '3000': 27145, '4000': 35805, '5000': 44470, '6000': 53130,
    '7000': 61795, '8000': 70455, '9000': 79120, '10000': 87780,
  },
}

const gloss250FrontSpotUvWmCosts: QtyMap = {
  '300': 2710, '500': 3465, '1000': 5660, '2000': 10740, '3000': 15940,
  '4000': 21020, '5000': 26105, '6000': 31415, '7000': 36500, '8000': 41465,
  '9000': 46545, '10000': 51745,
}
const gloss310FrontSpotUvWmCosts: QtyMap = {
  '300': 2920, '500': 3675, '1000': 6235, '2000': 11665, '3000': 17210,
  '4000': 22640, '5000': 28180, '6000': 33725, '7000': 39385, '8000': 44930,
  '9000': 50360, '10000': 55900,
}
const gloss250BothFrontSpotUvWmCosts: QtyMap = {
  '300': 3025, '500': 3780, '1000': 6120, '2000': 11665, '3000': 17210,
  '4000': 22755, '5000': 28300, '6000': 33955, '7000': 39500, '8000': 44815,
  '9000': 50360, '10000': 55900,
}
const gloss310BothFrontSpotUvWmCosts: QtyMap = {
  '300': 3235, '500': 4095, '1000': 6700, '2000': 12590, '3000': 18595,
  '4000': 24485, '5000': 30490, '6000': 36500, '7000': 42620, '8000': 48510,
  '9000': 54515, '10000': 60405,
}
const bothSidesSpotUvWmCostsByPaper: Record<string, QtyMap> = {
  'Gloss Art Card 250 gsm': {
    '300': 3760, '500': 4725, '1000': 7625, '2000': 14670, '3000': 21830,
    '4000': 28875, '5000': 35920, '6000': 43080, '7000': 50125, '8000': 56940,
    '9000': 64105, '10000': 71150,
  },
  'Gloss Art Card 310 gsm': {
    '300': 3425, '500': 5755, '1000': 10150, '2000': 19995, '3000': 29820,
    '4000': 44040, '5000': 45090, '6000': 59310, '7000': 69150, '8000': 78980,
    '9000': 88875, '10000': 98670,
  },
}

// Supplier WM cost: Round Corner only, 4C + 4C (Both), Gloss Lamination (Both); Suwen has no lamination.
const roundCornerGlossBothWmCostsByPaper: Record<string, QtyMap> = {
  'Gloss Art Card 250 gsm': {
    '50': 1815, '100': 2270, '200': 3170, '300': 4075, '400': 4975, '500': 5775,
    '600': 6680, '700': 7580, '800': 8485, '900': 9385, '1000': 11320,
    '2000': 21135, '3000': 30955, '4000': 40770, '5000': 50590, '6000': 60405,
    '7000': 70225, '8000': 80040, '9000': 89860, '10000': 99675,
  },
  'Gloss Art Card 310 gsm': {
    '50': 1920, '100': 2270, '200': 3275, '300': 4180, '400': 5080, '500': 6090,
    '600': 6995, '700': 7895, '800': 8800, '900': 9805, '1000': 11780,
    '2000': 22060, '3000': 32340, '4000': 42620, '5000': 52900, '6000': 63180,
    '7000': 73460, '8000': 83740, '9000': 94015, '10000': 104295,
  },
  'Gloss Art Card 360 gsm': {
    '50': 1920, '100': 2375, '200': 3380, '300': 4390, '400': 5395, '500': 6405,
    '600': 7415, '700': 8420, '800': 9325, '900': 10330, '1000': 12475,
    '2000': 23445, '3000': 34420, '4000': 45390, '5000': 56365, '6000': 67335,
    '7000': 78310, '8000': 89280, '9000': 100255, '10000': 111225,
  },
  'Suwen 240 gsm': {
    '50': 1815, '100': 2165, '200': 2960, '300': 3760, '400': 4555, '500': 5355,
    '600': 6155, '700': 6950, '800': 7855, '900': 8650, '1000': 10395,
    '2000': 19290, '3000': 28180, '4000': 37075, '5000': 45970, '6000': 54865,
    '7000': 63755, '8000': 72650, '9000': 81545, '10000': 90435,
  },
}

const noLaminationPapers = [
  'Suwen 240 gsm', 'Linen 240 gsm', 'Metal Ice 250 gsm', 'Synthetic Paper 180 micron', 'Super White 250 gsm',
]
const roundCornerLamination = (paper: string) => (noLaminationPapers.includes(paper) ? 'Tiada' : 'Laminasi gloss')

const roundCornerEstimatedPapers = [
  'Matte Art Card 250 gsm', 'Linen 240 gsm', 'Metal Ice 250 gsm', 'Synthetic Paper 180 micron', 'Super White 250 gsm',
]

const roundCornerSurcharge: QtyMap = {
  '50': 420, '100': 420, '200': 525, '300': 630, '400': 735, '500': 840,
  '600': 945, '700': 1050, '800': 1155, '900': 1260, '1000': 1500,
  '2000': 2655, '3000': 3810, '4000': 4965, '5000': 6120, '6000': 7275,
  '7000': 8430, '8000': 9585, '9000': 10740, '10000': 11895,
}

// Supplier WM cost: Gloss Water Based Varnish (Both), free finish.
const varnishWmCostsBySide: Record<string, Record<string, QtyMap>> = {
  '1 muka': {
    'Gloss Art Card 250 gsm': {
      '50': 1185, '100': 1010, '200': 1385, '300': 1765, '400': 2980, '500': 2310,
      '600': 3950, '700': 4430, '800': 4915, '900': 5395, '1000': 3810,
      '2000': 7160, '3000': 10395, '4000': 13745, '5000': 17210, '6000': 33610,
      '7000': 39040, '8000': 44470, '9000': 49895, '10000': 34190,
    },
    'Gloss Art Card 310 gsm': {
      '50': 1290, '100': 1535, '200': 2015, '300': 2605, '400': 3085, '500': 3675,
      '600': 4160, '700': 4745, '800': 5230, '900': 5815, '1000': 6930,
      '2000': 12820, '3000': 18710, '4000': 24600, '5000': 30490, '6000': 36385,
      '7000': 42275, '8000': 48165, '9000': 54055, '10000': 59945,
    },
    'Gloss Art Card 360 gsm': {
      '50': 1290, '100': 1640, '200': 2225, '300': 2815, '400': 3400, '500': 3990,
      '600': 4580, '700': 5165, '800': 5755, '900': 6340, '1000': 7740,
      '2000': 14320, '3000': 20905, '4000': 27490, '5000': 34075, '6000': 40655,
      '7000': 47240, '8000': 53825, '9000': 60405, '10000': 66990,
    },
    'Matte Art Card 250 gsm': {
      '50': 1185, '100': 1430, '200': 1910, '300': 2500, '400': 2980, '500': 3465,
      '600': 3950, '700': 4430, '800': 4915, '900': 5395, '1000': 6470,
      '2000': 11895, '3000': 17325, '4000': 22755, '5000': 28180, '6000': 33610,
      '7000': 39040, '8000': 44470, '9000': 49895, '10000': 55325,
    },
  },
  '2 muka': {
    'Gloss Art Card 250 gsm': {
      '50': 1395, '100': 1115, '200': 1490, '300': 2080, '400': 3610, '500': 2730,
      '600': 5000, '700': 5690, '800': 6280, '900': 6970, '1000': 4735,
      '2000': 8895, '3000': 13285, '4000': 17325, '5000': 21485, '6000': 44815,
      '7000': 52090, '8000': 59365, '9000': 66645, '10000': 42390,
    },
    'Gloss Art Card 310 gsm': {
      '50': 1395, '100': 1745, '200': 2435, '300': 3130, '400': 3820, '500': 4515,
      '600': 5210, '700': 5900, '800': 6700, '900': 7390, '1000': 8895,
      '2000': 16630, '3000': 24370, '4000': 32110, '5000': 39850, '6000': 47585,
      '7000': 55325, '8000': 63065, '9000': 70800, '10000': 78540,
    },
    'Gloss Art Card 360 gsm': {
      '50': 1395, '100': 1850, '200': 2540, '300': 3340, '400': 4135, '500': 4830,
      '600': 5630, '700': 6425, '800': 7225, '900': 7915, '1000': 9585,
      '2000': 18020, '3000': 26450, '4000': 34880, '5000': 43315, '6000': 51745,
      '7000': 60175, '8000': 68605, '9000': 77040, '10000': 85470,
    },
    'Matte Art Card 250 gsm': {
      '50': 1395, '100': 1640, '200': 2330, '300': 3025, '400': 3610, '500': 4305,
      '600': 5000, '700': 5690, '800': 6280, '900': 6970, '1000': 8430,
      '2000': 15710, '3000': 22985, '4000': 30260, '5000': 37540, '6000': 44815,
      '7000': 52090, '8000': 59365, '9000': 66645, '10000': 73920,
    },
  },
}

const embossingSurcharge: QtyMap = {
  '50': 5250, '100': 5250, '200': 5250, '300': 6300, '400': 6825, '500': 7875,
  '600': 8400, '700': 9450, '800': 9975, '900': 10500, '1000': 12705,
  '2000': 20790, '3000': 28875, '4000': 38115, '5000': 46200, '6000': 55440,
  '7000': 64680, '8000': 72765, '9000': 80850, '10000': 90090,
}

// Supplier WM cost: Soft Touch Lamination (Both).
const softTouchWmCostsBySide: Record<string, Record<string, QtyMap>> = {
  '1 muka': {
    'Gloss Art Card 250 gsm': {
      '50': 1395, '100': 1745, '200': 2435, '300': 3130, '400': 3820, '500': 4515,
      '600': 5210, '700': 5900, '800': 6595, '900': 7285, '1000': 8780,
      '2000': 16400, '3000': 24025, '4000': 31765, '5000': 39385, '6000': 47010,
      '7000': 54630, '8000': 62255, '9000': 69995, '10000': 77615,
    },
    'Gloss Art Card 310 gsm': {
      '50': 1395, '100': 1745, '200': 2540, '300': 3235, '400': 4030, '500': 4725,
      '600': 5420, '700': 6215, '800': 6910, '900': 7705, '1000': 9240,
      '2000': 17325, '3000': 25410, '4000': 33610, '5000': 41695, '6000': 49780,
      '7000': 57865, '8000': 65950, '9000': 74150, '10000': 82235,
    },
    'Gloss Art Card 360 gsm': {
      '50': 1500, '100': 1850, '200': 2645, '300': 3445, '400': 4240, '500': 5040,
      '600': 5840, '700': 6635, '800': 7435, '900': 8230, '1000': 9935,
      '2000': 18710, '3000': 27605, '4000': 36385, '5000': 45160, '6000': 53940,
      '7000': 62715, '8000': 71610, '9000': 80390, '10000': 89165,
    },
    'Matte Art Card 250 gsm': {
      '50': 1395, '100': 1745, '200': 2435, '300': 3130, '400': 3820, '500': 4515,
      '600': 5210, '700': 5900, '800': 6595, '900': 7285, '1000': 8780,
      '2000': 16400, '3000': 24025, '4000': 31765, '5000': 39385, '6000': 47010,
      '7000': 54630, '8000': 62255, '9000': 69995, '10000': 77615,
    },
  },
  '2 muka': {
    'Gloss Art Card 250 gsm': {
      '50': 1500, '100': 1955, '200': 2750, '300': 3655, '400': 4555, '500': 5355,
      '600': 6260, '700': 7160, '800': 7960, '900': 8860, '1000': 10625,
      '2000': 20215, '3000': 29685, '4000': 39155, '5000': 48625, '6000': 58095,
      '7000': 67685, '8000': 77155, '9000': 86625, '10000': 96095,
    },
    'Gloss Art Card 310 gsm': {
      '50': 1500, '100': 1955, '200': 2855, '300': 3760, '400': 4660, '500': 5565,
      '600': 6470, '700': 7370, '800': 8275, '900': 9175, '1000': 11090,
      '2000': 21135, '3000': 31070, '4000': 41005, '5000': 50935, '6000': 60870,
      '7000': 70915, '8000': 80850, '9000': 90785, '10000': 100715,
    },
    'Gloss Art Card 360 gsm': {
      '50': 1605, '100': 2060, '200': 3065, '300': 3970, '400': 4975, '500': 5985,
      '600': 6890, '700': 7895, '800': 8800, '900': 9805, '1000': 11895,
      '2000': 22525, '3000': 33150, '4000': 43775, '5000': 54400, '6000': 65140,
      '7000': 75770, '8000': 86395, '9000': 97020, '10000': 107645,
    },
    'Matte Art Card 250 gsm': {
      '50': 1500, '100': 1955, '200': 2750, '300': 3655, '400': 4555, '500': 5355,
      '600': 6260, '700': 7160, '800': 7960, '900': 8860, '1000': 10625,
      '2000': 20215, '3000': 29685, '4000': 39155, '5000': 48625, '6000': 58095,
      '7000': 67685, '8000': 77155, '9000': 86625, '10000': 96095,
    },
  },
}

const superWhiteFrontWmCosts: QtyMap = {
  '50': 1290, '100': 1535, '200': 2015, '300': 2290, '400': 3085, '500': 3045,
  '600': 4160, '700': 4745, '800': 5230, '900': 5815, '1000': 5430,
  '2000': 9355, '3000': 13285, '4000': 17210, '5000': 21370, '6000': 25640,
  '7000': 29685, '8000': 33840, '9000': 38115, '10000': 42275,
}
const metalIceFrontWmCosts: QtyMap = {
  '50': 1500, '100': 1850, '200': 2750, '300': 3550, '400': 4345, '500': 5250,
  '600': 6050, '700': 6845, '800': 7645, '900': 8545, '1000': 10280,
  '2000': 19405, '3000': 28530, '4000': 37655, '5000': 46780, '6000': 55900,
  '7000': 65025, '8000': 74150, '9000': 83275, '10000': 92400,
}
const superWhiteBothWmCosts: QtyMap = {
  '50': 1395, '100': 1745, '200': 2435, '300': 2405, '400': 3820, '500': 3310,
  '600': 5210, '700': 5900, '800': 6700, '900': 7390, '1000': 6030,
  '2000': 11180, '3000': 16530, '4000': 21785, '5000': 27050, '6000': 32430,
  '7000': 37690, '8000': 42955, '9000': 48335, '10000': 53590,
}
const metalIceBothWmCosts: QtyMap = {
  '50': 1605, '100': 2060, '200': 3065, '300': 4075, '400': 5080, '500': 6090,
  '600': 7100, '700': 8105, '800': 9115, '900': 10120, '1000': 12130,
  '2000': 23100, '3000': 34075, '4000': 45045, '5000': 56020, '6000': 66990,
  '7000': 77965, '8000': 88935, '9000': 99910, '10000': 110880,
}
const syntheticWmCostsBySide: Record<string, QtyMap> = {
  '1 muka': {
    '50': 1710, '100': 2165, '200': 3275, '300': 4390, '400': 5395, '500': 6510,
    '600': 7625, '700': 8735, '800': 9745, '900': 10855, '1000': 13165,
    '2000': 25065, '3000': 36960, '4000': 48855, '5000': 60755, '6000': 72650,
    '7000': 84545, '8000': 96440, '9000': 108340, '10000': 120235,
  },
  '2 muka': {
    '50': 1815, '100': 2375, '200': 3695, '300': 4915, '400': 6130, '500': 7455,
    '600': 8675, '700': 9890, '800': 11110, '900': 12430, '1000': 15015,
    '2000': 28760, '3000': 42505, '4000': 56250, '5000': 69995, '6000': 83740,
    '7000': 97480, '8000': 111225, '9000': 124970, '10000': 138715,
  },
}

const hotStamping1cSurcharge: QtyMap = {
  '50': 1680, '100': 1890, '200': 2205, '300': 2625, '400': 2940, '500': 3360,
  '600': 3675, '700': 4095, '800': 4410, '900': 4830, '1000': 5660,
  '2000': 9700, '3000': 13745, '4000': 17785, '5000': 21825, '6000': 25875,
  '7000': 29915, '8000': 33960, '9000': 38000, '10000': 42040,
}
const hotStamping2cSurcharge: QtyMap = {
  '50': 3360, '100': 3780, '200': 4410, '300': 5250, '400': 5880, '500': 6720,
  '600': 7350, '700': 8190, '800': 8820, '900': 9660, '1000': 11320,
  '2000': 19405, '3000': 27490, '4000': 35570, '5000': 43655, '6000': 51745,
  '7000': 59830, '8000': 67915, '9000': 76000, '10000': 84085,
}
const holePunchingSurcharge = roundCornerSurcharge

const gloss310GlossBothWmCosts: QtyMap = Object.fromEntries(
  Object.entries(roundCornerGlossBothWmCostsByPaper['Gloss Art Card 310 gsm']).map(
    ([qty, cost]) => [qty, cost - roundCornerSurcharge[qty]],
  ),
)

function cardBaseWmCosts(paper: string, print: string, lamination: string): QtyMap | undefined {
  const front = print === '1 muka'
  if (!front && print !== '2 muka') return undefined
  if (lamination === 'Varnis gloss') return varnishWmCostsBySide[print]?.[paper]
  if (lamination === 'Soft Touch Lamination') return softTouchWmCostsBySide[print]?.[paper]
  if (lamination === 'Laminasi matte' && paper !== 'Matte Art Card 250 gsm') {
    return (front ? matteFrontWmCostsByPaper : matteWmCostsByPaper)[paper]
  }
  const lam = lamination === 'Laminasi gloss' || lamination === 'Laminasi matte'
  if (lam && (paper === 'Gloss Art Card 250 gsm' || paper === 'Matte Art Card 250 gsm')) {
    return front ? matte250FrontWmCosts : matteWmCostsByPaper['Matte Art Card 250 gsm']
  }
  if (lam && paper === 'Gloss Art Card 310 gsm') {
    if (front) return varnishWmCostsBySide['2 muka']['Matte Art Card 250 gsm']
    return gloss310GlossBothWmCosts
  }
  if (lam && paper === 'Gloss Art Card 360 gsm') {
    return (front ? matteFrontWmCostsByPaper : matteWmCostsByPaper)[paper]
  }
  if (paper === 'Super White 250 gsm' && lamination === 'Tiada') {
    return front ? superWhiteFrontWmCosts : superWhiteBothWmCosts
  }
  if (paper === 'Metal Ice 250 gsm' && lamination === 'Tiada') {
    return front ? metalIceFrontWmCosts : metalIceBothWmCosts
  }
  if (paper === 'Synthetic Paper 180 micron' && lamination === 'Tiada') {
    return syntheticWmCostsBySide[print]
  }
  if ((paper === 'Linen 240 gsm' || paper === 'Suwen 240 gsm') && lamination === 'Tiada') {
    return varnishWmCostsBySide[print]['Gloss Art Card 310 gsm']
  }
  return undefined
}

const hotStampingSurcharge = (colours: number, qty: string): number | undefined => {
  if (!Object.hasOwn(hotStamping1cSurcharge, qty)) return undefined
  return colours === 2 ? hotStamping2cSurcharge[qty] : colours * hotStamping1cSurcharge[qty]
}

const NON_STANDARD_CATEGORY_NAMES: readonly string[] = ['Thin Fold', 'Fat Fold', 'Custom Die-Cut', 'Plastic Card']

function finishSurcharge([name, mode]: readonly unknown[], qty: string): number | undefined {
  if (name === 'Round Corner') return roundCornerSurcharge[qty]
  if (name === 'Hole Punching') return holePunchingSurcharge[qty]
  if (name === 'Embossing') return embossingSurcharge[qty]
  if (name === 'Hot Stamping') {
    const colours = mode === 'Front' || mode === 'Back'
      ? 1
      : [...String(mode).matchAll(/([12])C/g)].reduce((sum, match) => sum + Number(match[1]), 0)
    return colours ? hotStampingSurcharge(colours, qty) : undefined
  }
  return undefined
}

export const addBcMarkup = (cost: number, cfg?: Pick<BcPricingConfig, 'markupPct' | 'minMarkupSen'>) => {
  const pct = cfg ? cfg.markupPct / 100 : 0.6
  const floor = cfg ? cfg.minMarkupSen : 1500
  return cost + Math.max(floor, Math.round(cost * pct))
}

function costBehindPrice(price: number): number | undefined {
  let best: number | undefined
  let bestGap = Infinity
  for (const guess of [price - 1500, Math.round(price / 1.6)]) {
    for (let step = -12; step <= 12; step++) {
      const gap = Math.abs(addBcMarkup(guess + step) - price)
      if (gap < bestGap) {
        best = guess + step
        bestGap = gap
      }
    }
  }
  return bestGap <= 10 ? best : undefined
}

// --- Pure helpers ---

export function formatSizeOption(value: string, selectLabel = '-- Select Size --', customLabel = 'Other (Custom Size)'): string {
  if (!value) return selectLabel
  if (value === 'custom') return customLabel
  return value.replace(' mm', '').split(' × ').reverse().map((mm) => `${mm}mm`).join(' × ')
}

export function orientedSize(first: number, second: number, orientation: BcOrientation): [number, number] {
  const short = Math.min(first, second)
  const long = Math.max(first, second)
  return orientation === 'Portrait' ? [short, long] : [long, short]
}

export interface BcSpecState {
  category: BcCategory
  size: string
  customH: string
  customW: string
  orientation: BcOrientation
  designOption: BcDesignOption
  stock: string
  sides: string
  surface: string
  spotUV: '' | 'Front' | 'Both sides'
  quantity: string
  packageCount: number
  // Combinable finishes (Standard / Folds / Plastic)
  hotStamping: string
  foilFront1: BcFoilColour
  foilFront2: BcFoilColour
  foilBack1: BcFoilColour
  foilBack2: BcFoilColour
  roundCorner: 'no' | 'yes'
  cornerPattern: string
  holePunching: 'no' | '3 mm' | '5 mm'
  embossing: 'Not Required' | 'Front' | 'Back'
  // Legacy fields kept only for draft backwards-compatibility
  legacyExtra: 'Tiada' | 'Round Corner' | 'Hot Stamping' | 'Spot UV'
  legacySide: 'Front' | 'Back' | 'Both sides'
  legacyDetail: string
  legacyFoil: BcFoilColour
  legacySecondFoil: 'None' | BcFoilColour
}

export function defaultBcState(): BcSpecState {
  return {
    category: 'Standard Card',
    size: '',
    customH: '',
    customW: '',
    orientation: 'Landscape',
    designOption: 'none',
    stock: '',
    sides: '1 muka',
    surface: '',
    spotUV: '',
    quantity: '',
    packageCount: 1,
    hotStamping: 'No Hot Stamping',
    foilFront1: 'Gold',
    foilFront2: 'Silver',
    foilBack1: 'Gold',
    foilBack2: 'Silver',
    roundCorner: 'no',
    cornerPattern: 'RC0601',
    holePunching: 'no',
    embossing: 'Not Required',
    legacyExtra: 'Tiada',
    legacySide: 'Front',
    legacyDetail: 'RC0601',
    legacyFoil: 'Gold',
    legacySecondFoil: 'None',
  }
}

export function loadBcDraftState(): BcSpecState {
  const def = defaultBcState()
  try {
    const raw = localStorage.getItem(BC_DRAFT_STORAGE_KEY)
    if (!raw) return def
    const parsed = JSON.parse(raw) as Partial<BcSpecState>
    if (!parsed || typeof parsed !== 'object') return def
    const cat = parsed.category && BC_CATEGORIES.includes(parsed.category) && !isLockedBcCategory(parsed.category)
      ? parsed.category
      : 'Standard Card'
    return {
      ...def,
      ...parsed,
      category: cat,
      cornerPattern: normalizeCornerCode(parsed.cornerPattern),
      legacyDetail: normalizeCornerCode(parsed.legacyDetail),
    }
  } catch {
    return def
  }
}

export function saveBcDraftState(state: BcSpecState): void {
  try {
    localStorage.setItem(BC_DRAFT_STORAGE_KEY, JSON.stringify(state))
  } catch { /* ignore */ }
}

export function clearBcDraftState(): void {
  try {
    localStorage.removeItem(BC_DRAFT_STORAGE_KEY)
  } catch { /* ignore */ }
}

export interface BcDerived {
  standard: boolean
  plastic: boolean
  fold: boolean
  dieCut: boolean
  custom: boolean
  art: boolean
  coated: boolean
  stockOptions: { value: string; label: string }[]
  sizeOptions: readonly string[]
  sideOptions: { value: string; label: string }[]
  surfaceVisible: boolean
  surfaceOptions: { value: string; label: string }[]
  effectiveSurface: string
  customValid: boolean
  wrongEqualDims: boolean
  invalidCustomDims: boolean
  sizeReady: boolean
  lockedBySize: boolean
  spotAvailable: boolean
  spotOptions: { value: '' | 'Front' | 'Both sides'; label: string }[]
  effectiveSpotUV: '' | 'Front' | 'Both sides'
  stampingModes: typeof BC_STAMPING_MODES[number][]
  activeStampingMode: typeof BC_STAMPING_MODES[number]
  canEmboss: boolean
  effectiveEmbossing: 'Not Required' | 'Front' | 'Back'
  selectedFinishes: string[][]
  extraLabels: string[]
  hasExtra: boolean
  multiDesign: boolean
  designs: number
  totalCards: number | null
  previewWidth: number
  previewHeight: number
  sizeLabel: string
  roundedPattern: string | null
  key: string | null
  /** Built-in calculated price from supplier WM tables (when defined, package price is read-only). */
  builtInPrice: BcSavedPrice | undefined
  /** Active price: calculated built-in price always wins over browser-saved manual price. */
  price: BcSavedPrice | undefined
  /** True when package price is auto-calculated from supplier WM tables (locked in 02 Pricing). */
  priceLocked: boolean
  /** True when a manual browser-saved price is active (and not overridden by a built-in price). */
  isCustomSavedPrice: boolean
  pendingMessage: string | null
}

function finishPriceDetails(name: string, details: string[]): string[] {
  if (name !== 'Hot Stamping') return details
  const [mode, colour] = details
  if (mode === '1C (Front)' && colour) return ['Front', colour.slice(7)]
  if (mode === '1C (Back)' && colour) return ['Back', colour.slice(6)]
  return details
}

export function findBcPrice(
  key: string | null,
  savedPrices: BcSavedPriceMap = {},
  ignoreSaved = false,
  prices?: Prices,
): BcSavedPrice | undefined {
  if (!key) return undefined
  if (!ignoreSaved && Object.hasOwn(savedPrices, key)) return savedPrices[key]

  const cfg = resolveBcConfig(prices)
  const markup = (cost: number) => addBcMarkup(cost, cfg)

  const [sizeKey, paper, print, lamination, finish, qty, ...additional] = JSON.parse(key) as [
    string, string, string, string, string, string, ...unknown[]
  ]
  const standardSize = ['89 × 54 mm', '86 × 52 mm', '89 × 50 mm', '86 × 54 mm'].includes(sizeKey)
  if (!standardSize) return undefined

  // General additive WM block for Standard Card (plain cards with WM table, packages N In 1,
  // Round Corner, Hole Punching, 2+ finishes, Spot UV + finishes)
  if (!additional.some((item) => typeof item === 'string' && NON_STANDARD_CATEGORY_NAMES.includes(item))) {
    const rest = [...additional]
    let designs = 1
    let spot: string | null = null
    const designAt = rest.indexOf('design count')
    if (designAt >= 0) {
      designs = Number(rest[designAt + 1])
      rest.splice(designAt, 2)
    }
    if (finish === 'Spot UV') {
      spot = String(rest.shift() ?? '')
    } else {
      const spotAt = rest.indexOf('Spot UV')
      if (spotAt >= 0) {
        spot = String(rest[spotAt + 1] ?? '')
        rest.splice(spotAt, 2)
      }
    }
    let others: unknown[][] = []
    const othersAt = rest.findIndex((item) => Array.isArray(item))
    if (othersAt >= 0) {
      others = (rest[othersAt] as unknown[]).slice(1) as unknown[][]
      rest.splice(othersAt, 1)
    }
    const finishes: unknown[][] = [
      ...(finish === 'Tiada' || finish === 'Spot UV' ? [] : [[finish, ...rest]]),
      ...others,
    ]
    const plainCard =
      finish === 'Tiada'
      && !spot
      && designs === 1
      && finishes.length === 0
      && cardBaseWmCosts(paper, print, lamination)?.[qty] != null
    const combined =
      plainCard
      || designs > 1
      || finishes.length > 1
      || (Boolean(spot) && finishes.length > 0)
      || finish === 'Hole Punching'
      || finish === 'Round Corner'
    if (combined) {
      let cardCost: number | undefined
      if (spot) {
        const spotTables: Record<string, QtyMap> =
          spot === 'Both sides'
            ? bothSidesSpotUvWmCostsByPaper
            : print === '1 muka'
              ? { 'Gloss Art Card 250 gsm': gloss250FrontSpotUvWmCosts, 'Gloss Art Card 310 gsm': gloss310FrontSpotUvWmCosts }
              : { 'Gloss Art Card 250 gsm': gloss250BothFrontSpotUvWmCosts, 'Gloss Art Card 310 gsm': gloss310BothFrontSpotUvWmCosts }
        cardCost = spotTables[paper]?.[qty]
      } else {
        cardCost = cardBaseWmCosts(paper, print, lamination)?.[qty]
        if (cardCost == null) {
          const plain = findBcPrice(JSON.stringify([sizeKey, paper, print, lamination, 'Tiada', qty]), savedPrices, true)
          cardCost = plain ? costBehindPrice(plain.base) : undefined
        }
      }
      if (cardCost == null) return undefined
      let setCost = cardCost
      for (const item of finishes) {
        const extra = finishSurcharge(item, qty)
        if (extra == null) return undefined
        setCost += extra
      }
      return { base: markup(setCost * designs), extra: 0, design: 0 }
    }
  }

  const frontSpotUvWmCostsByPaper: Record<string, QtyMap> =
    print === '1 muka'
      ? { 'Gloss Art Card 250 gsm': gloss250FrontSpotUvWmCosts, 'Gloss Art Card 310 gsm': gloss310FrontSpotUvWmCosts }
      : print === '2 muka'
        ? { 'Gloss Art Card 250 gsm': gloss250BothFrontSpotUvWmCosts, 'Gloss Art Card 310 gsm': gloss310BothFrontSpotUvWmCosts }
        : {}
  const frontSpotUvWmCosts = frontSpotUvWmCostsByPaper[paper]
  if (
    frontSpotUvWmCosts
    && lamination === 'Laminasi matte'
    && finish === 'Spot UV'
    && additional.length === 1
    && additional[0] === 'Front'
    && Object.hasOwn(frontSpotUvWmCosts, qty)
  ) {
    return { base: markup(frontSpotUvWmCosts[qty]), extra: 0, design: 0 }
  }

  const bothSidesSpotUvWmCosts = bothSidesSpotUvWmCostsByPaper[paper]
  if (
    bothSidesSpotUvWmCosts
    && print === '2 muka'
    && lamination === 'Laminasi matte'
    && finish === 'Spot UV'
    && additional.length === 1
    && additional[0] === 'Both sides'
    && Object.hasOwn(bothSidesSpotUvWmCosts, qty)
  ) {
    return { base: markup(bothSidesSpotUvWmCosts[qty]), extra: 0, design: 0 }
  }

  const matteWmCosts =
    print === '2 muka'
      ? matteWmCostsByPaper[paper]
      : print === '1 muka'
        ? matteFrontWmCostsByPaper[paper]
        : undefined
  if (
    !additional.length
    && matteWmCosts
    && lamination === 'Laminasi matte'
    && finish === 'Tiada'
    && Object.hasOwn(matteWmCosts, qty)
  ) {
    return { base: markup(matteWmCosts[qty]), extra: 0, design: 0 }
  }

  const softTouchWmCosts = softTouchWmCostsBySide[print]?.[paper]
  if (
    !additional.length
    && softTouchWmCosts
    && lamination === 'Soft Touch Lamination'
    && finish === 'Tiada'
    && Object.hasOwn(softTouchWmCosts, qty)
  ) {
    return { base: markup(softTouchWmCosts[qty]), extra: 0, design: 0 }
  }

  const varnishWmCosts = varnishWmCostsBySide[print]?.[paper]
  if (
    !additional.length
    && varnishWmCosts
    && lamination === 'Varnis gloss'
    && finish === 'Tiada'
    && Object.hasOwn(varnishWmCosts, qty)
  ) {
    return { base: markup(varnishWmCosts[qty]), extra: 0, design: 0 }
  }

  const roundCornerCosts = roundCornerGlossBothWmCostsByPaper[paper]
  if (
    (roundCornerCosts || roundCornerEstimatedPapers.includes(paper))
    && (print === '1 muka' || print === '2 muka')
    && lamination === roundCornerLamination(paper)
    && finish === 'Round Corner'
    && additional.length === 1
    && typeof additional[0] === 'string'
    && Object.hasOwn(BC_CORNER_PATTERNS, additional[0])
    && Object.hasOwn(roundCornerSurcharge, qty)
  ) {
    const plainKey = (side: string) => JSON.stringify([sizeKey, paper, side, lamination, 'Tiada', qty])
    const bothPlainDefault = findBcPrice(plainKey('2 muka'), savedPrices, true)
    if (!bothPlainDefault) return undefined
    let bothWithCorner: number
    if (roundCornerCosts) {
      bothWithCorner = markup(roundCornerCosts[qty])
    } else {
      const baseCost = costBehindPrice(bothPlainDefault.base)
      if (baseCost == null) return undefined
      bothWithCorner = markup(baseCost + roundCornerSurcharge[qty])
    }
    if (print === '2 muka') return { base: bothWithCorner, extra: 0, design: 0 }
    const bothPlain = findBcPrice(plainKey('2 muka'), savedPrices, true, prices)
    const frontPlain = findBcPrice(plainKey('1 muka'), savedPrices, true, prices)
    if (!bothPlain || !frontPlain) return undefined
    return { base: frontPlain.base + (bothWithCorner - bothPlain.base), extra: 0, design: 0 }
  }

  const matteRoundCornerCosts =
    print === '2 muka'
      ? matteWmCostsByPaper[paper]
      : print === '1 muka'
        ? matteFrontWmCostsByPaper[paper]
        : undefined
  if (
    matteRoundCornerCosts
    && lamination === 'Laminasi matte'
    && finish === 'Round Corner'
    && additional.length === 1
    && typeof additional[0] === 'string'
    && Object.hasOwn(BC_CORNER_PATTERNS, additional[0])
    && Object.hasOwn(matteRoundCornerCosts, qty)
    && Object.hasOwn(roundCornerSurcharge, qty)
  ) {
    return { base: markup(matteRoundCornerCosts[qty] + roundCornerSurcharge[qty]), extra: 0, design: 0 }
  }

  const varnishRoundCornerCosts =
    (lamination === 'Soft Touch Lamination' ? softTouchWmCostsBySide : varnishWmCostsBySide)[print]?.[paper]
  if (
    varnishRoundCornerCosts
    && (lamination === 'Varnis gloss' || lamination === 'Soft Touch Lamination')
    && finish === 'Round Corner'
    && additional.length === 1
    && typeof additional[0] === 'string'
    && Object.hasOwn(BC_CORNER_PATTERNS, additional[0])
    && Object.hasOwn(varnishRoundCornerCosts, qty)
    && Object.hasOwn(roundCornerSurcharge, qty)
  ) {
    return { base: markup(varnishRoundCornerCosts[qty] + roundCornerSurcharge[qty]), extra: 0, design: 0 }
  }

  // Single Embossing
  if (
    finish === 'Embossing'
    && additional.length === 1
    && (additional[0] === 'Front' || additional[0] === 'Back')
    && BC_EMBOSS_PAPERS.includes(paper)
  ) {
    const embossBase = cardBaseWmCosts(paper, print, lamination)
    if (!embossBase || !Object.hasOwn(embossBase, qty)) return undefined
    return { base: markup(embossBase[qty] + embossingSurcharge[qty]), extra: 0, design: 0 }
  }

  // Single Hot Stamping
  if (finish === 'Hot Stamping') {
    const single = additional[0] === 'Front' || additional[0] === 'Back'
    const mode = single ? '1C' : String(additional[0] ?? '')
    const colours = [...mode.matchAll(/([12])C/g)].reduce((sum, match) => sum + Number(match[1]), 0)
    const expectedParts = single ? 2 : 1 + Number(/\(Front\)/.test(mode)) + Number(/\(Back\)/.test(mode))
    if (
      !colours
      || additional.length !== expectedParts
      || !additional.every((item) => typeof item === 'string')
      || !Object.hasOwn(hotStamping1cSurcharge, qty)
    ) {
      return undefined
    }
    let cardCost = cardBaseWmCosts(paper, print, lamination)?.[qty]
    if (cardCost == null) {
      const plain = findBcPrice(JSON.stringify([sizeKey, paper, print, lamination, 'Tiada', qty]), savedPrices, true)
      cardCost = plain ? costBehindPrice(plain.base) : undefined
    }
    if (cardCost == null) return undefined
    const surcharge = hotStampingSurcharge(colours, qty)
    if (surcharge == null) return undefined
    return { base: markup(cardCost + surcharge), extra: 0, design: 0 }
  }

  // Legacy v74 published fallback tables (retained only as fallback if no WM table exists)
  const metalIce = paper === 'Metal Ice 250 gsm'
  const synthetic = paper === 'Synthetic Paper 180 micron'
  const superWhite = paper === 'Super White 250 gsm'
  const suwen = paper === 'Suwen 240 gsm'
  const linen = paper === 'Linen 240 gsm'
  const expectedLam = linen || metalIce || synthetic || superWhite || suwen ? 'Tiada' : 'Laminasi gloss'
  const matchesPublishedPackage =
    !additional.length
    && (print === '1 muka' || print === '2 muka')
    && lamination === expectedLam
    && finish === 'Tiada'
  if (!matchesPublishedPackage) return undefined

  const rates =
    linen || paper === 'Gloss Art Card 250 gsm' || paper === 'Matte Art Card 250 gsm'
      ? publishedStandardPrices
      : paper === 'Gloss Art Card 310 gsm'
        ? published310Prices
        : paper === 'Gloss Art Card 360 gsm'
          ? published360Prices
          : metalIce
            ? publishedMetalIcePrices
            : synthetic
              ? publishedSyntheticPrices
              : superWhite
                ? publishedSuperWhitePrices
                : suwen
                  ? publishedSuwenPrices
                  : null
  if (!rates) return undefined

  const selectedRates =
    print === '2 muka'
      ? rates
      : paper === 'Gloss Art Card 250 gsm'
        ? gloss250FrontPrices
        : standardFrontPrices.get(rates)
  if (!selectedRates || !Object.hasOwn(selectedRates, qty)) return undefined

  const rawBase =
    print === '1 muka' && rates !== published360Prices
      ? Math.round((selectedRates[qty] + rates[qty]) / 2)
      : selectedRates[qty]
  if (cfg.isDefaultMarkup) return { base: rawBase, extra: 0, design: 0 }
  const wm = costBehindPrice(rawBase)
  return { base: wm != null ? markup(wm) : rawBase, extra: 0, design: 0 }
}

export function deriveBcSpec(state: BcSpecState, savedPrices: BcSavedPriceMap = {}, prices?: Prices): BcDerived {
  const standard = state.category === 'Standard Card'
  const plastic = state.category === 'Plastic Card'
  const fold = state.category === 'Thin Fold' || state.category === 'Fat Fold'
  const dieCut = state.category === 'Custom Die-Cut'
  const custom = !plastic && state.size === 'custom'

  const stockOptions = plastic
    ? [{ value: BC_FROSTED_STOCK, label: BC_FROSTED_STOCK }]
    : standard
      ? [{ value: '', label: '-- Select Paper --' }, ...Object.entries(BC_STANDARD_PAPERS).map(([value, label]) => ({ value, label }))]
      : BC_OTHER_PAPERS.map((p) => ({ value: p, label: p }))

  const sizeOptions: readonly string[] = plastic ? ['89 × 54 mm'] : BC_STANDARD_SIZES
  const effectiveSize = sizeOptions.includes(state.size) ? state.size : (plastic ? '89 × 54 mm' : '')

  const validStocks = stockOptions.map((o) => o.value)
  const effectiveStock = validStocks.includes(state.stock) ? state.stock : (plastic ? BC_FROSTED_STOCK : standard ? '' : BC_OTHER_PAPERS[0])

  const sideKeys = plastic ? ['plastic-4c', 'plastic-white'] : ['1 muka', '2 muka']
  const sideOptions = sideKeys.map((value) => ({ value, label: BC_SIDE_LABELS[value] }))
  const effectiveSides = sideKeys.includes(state.sides) ? state.sides : sideKeys[0]

  const art = effectiveStock.startsWith('Gloss Art')
  const coated = art || (standard && effectiveStock.startsWith('Matte Art'))

  // Custom size validation
  const hNum = state.customH.trim() === '' ? NaN : Number(state.customH)
  const wNum = state.customW.trim() === '' ? NaN : Number(state.customW)
  const bothPresent = Number.isFinite(hNum) && Number.isFinite(wNum)
  const hInRange = Number.isFinite(hNum) && (standard ? hNum >= 40 && hNum <= 89 : hNum >= 0.01)
  const wInRange = Number.isFinite(wNum) && (standard ? wNum >= 40 && wNum <= 89 : wNum >= 0.01)
  const sortedCustom = bothPresent ? [hNum, wNum].sort((a, b) => a - b) : [NaN, NaN]
  const wrongEqualDims = custom && standard && hInRange && wInRange && hNum === wNum
  const customValid =
    custom
    && hInRange
    && wInRange
    && (!standard || (sortedCustom[0] <= 54 && sortedCustom[1] > sortedCustom[0]))
  const invalidCustomDims =
    custom
    && (
      (state.customH.trim() !== '' && !hInRange)
      || (state.customW.trim() !== '' && !wInRange)
      || (standard && hInRange && wInRange && hNum > 54 && wNum > 54)
    )

  const sizeReady = Boolean(effectiveSize) && (!custom || customValid)
  const lockedBySize = custom && !sizeReady

  const surfaceVisible = coated && sizeReady
  const surfaceOptions = !coated
    ? [{ value: 'Tiada', label: 'None' }]
    : !surfaceVisible
      ? [{ value: '', label: BC_STANDARD_LAMINATIONS[''] }]
      : Object.entries(BC_STANDARD_LAMINATIONS).map(([value, label]) => ({ value, label }))

  const validSurfaces = surfaceOptions.map((o) => o.value)
  const effectiveSurface = validSurfaces.includes(state.surface)
    ? state.surface
    : !coated
      ? 'Tiada'
      : ''

  const qtyNum = Number(state.quantity)
  const spotAvailable =
    (effectiveStock === 'Gloss Art Card 250 gsm' || effectiveStock === 'Gloss Art Card 310 gsm')
    && effectiveSurface === 'Laminasi matte'
    && BC_SPOT_QUANTITIES.includes(qtyNum)

  const spotOptions: { value: '' | 'Front' | 'Both sides'; label: string }[] = [
    { value: '', label: 'Not Required' },
    ...(spotAvailable
      ? [
          { value: 'Front' as const, label: 'Front only' },
          ...(effectiveSides === '2 muka' ? [{ value: 'Both sides' as const, label: 'Both sides' }] : []),
        ]
      : []),
  ]
  const validSpotValues = spotOptions.map((o) => o.value)
  const effectiveSpotUV: '' | 'Front' | 'Both sides' =
    validSpotValues.includes(state.spotUV) ? state.spotUV : ''

  // Unified v95 finishing rules:
  // Fine cards: Front or Back only. Coated (Gloss/Matte Art): also Front + Back combinations.
  // Plastic Card: Round Corner only. Custom Die-Cut: none.
  const roundOnly = plastic
  const stampingModes = BC_STAMPING_MODES.filter(
    (m) => (Boolean(effectiveStock) || (m.front === 0 && m.back === 0))
      && (coated || !(m.front > 0 && m.back > 0))
      && (!roundOnly || (m.front === 0 && m.back === 0)),
  )
  const activeStampingMode = stampingModes.find((m) => m.label === state.hotStamping) ?? stampingModes[0]
  const canEmboss = !roundOnly && !effectiveSpotUV && BC_EMBOSS_PAPERS.includes(effectiveStock)
  const effectiveEmbossing: 'Not Required' | 'Front' | 'Back' =
    canEmboss && (state.embossing === 'Front' || state.embossing === 'Back') ? state.embossing : 'Not Required'

  const selectedFinishes: string[][] = []
  if (!dieCut) {
    if (activeStampingMode.front > 0 || activeStampingMode.back > 0) {
      const fCols = [state.foilFront1, state.foilFront2].slice(0, activeStampingMode.front)
      const bCols = [state.foilBack1, state.foilBack2].slice(0, activeStampingMode.back)
      selectedFinishes.push([
        'Hot Stamping',
        activeStampingMode.label,
        ...(activeStampingMode.front > 0 ? ['Front: ' + fCols.join(', ')] : []),
        ...(activeStampingMode.back > 0 ? ['Back: ' + bCols.join(', ')] : []),
      ])
    }
    if (state.roundCorner === 'yes') {
      selectedFinishes.push(['Round Corner', normalizeCornerCode(state.cornerPattern)])
    }
    if (!roundOnly && state.holePunching !== 'no') {
      selectedFinishes.push(['Hole Punching', state.holePunching])
    }
    if (effectiveEmbossing !== 'Not Required') {
      selectedFinishes.push(['Embossing', effectiveEmbossing])
    }
  }

  const multiDesign = state.packageCount > 1
  const designs = multiDesign ? state.packageCount : 1
  const totalCards = state.quantity ? Number(state.quantity) * designs : null

  // Exact v95 selectionKey()
  let key: string | null = null
  const measurement = custom
    ? customValid
      ? `custom ${sortedCustom.join(' × ')} mm`
      : ''
    : effectiveSize
  if (measurement && effectiveStock && effectiveSurface && state.quantity) {
    const [[firstFinish = 'Tiada', ...firstDetails] = [], ...otherFinishes] = selectedFinishes
    const spotOnly = Boolean(effectiveSpotUV) && selectedFinishes.length === 0
    const parts: unknown[] = [
      measurement,
      effectiveStock,
      effectiveSides,
      effectiveSurface,
      spotOnly ? 'Spot UV' : firstFinish,
      state.quantity,
    ]
    if (state.category !== 'Standard Card') parts.push(state.category)
    parts.push(...finishPriceDetails(firstFinish, firstDetails))
    if (otherFinishes.length > 0) parts.push(['additional finishes', ...otherFinishes])
    if (effectiveSpotUV) parts.push(...(spotOnly ? [effectiveSpotUV] : ['Spot UV', effectiveSpotUV]))
    if (multiDesign) parts.push('design count', state.packageCount)
    key = JSON.stringify(parts)
  }

  // v95 rule: calculated built-in prices ALWAYS win over browser-saved manual prices
  const builtInPrice = findBcPrice(key, savedPrices, true, prices)
  const price = builtInPrice ?? findBcPrice(key, savedPrices, false, prices)
  const priceLocked = Boolean(builtInPrice)
  const isCustomSavedPrice = !priceLocked && Boolean(key && Object.hasOwn(savedPrices, key))

  const rawDims: [number, number] = !sizeReady
    ? [54, 89]
    : custom
      ? [hNum, wNum]
      : ((effectiveSize.match(/[0-9]+(?:\.[0-9]+)?/g) || ['54', '89']).map(Number) as [number, number])
  const [previewWidth, previewHeight] = orientedSize(rawDims[0], rawDims[1], state.orientation)
  const sizeLabel = sizeReady ? `${previewWidth} × ${previewHeight} mm` : custom ? 'Custom Size' : 'Size pending'

  const extraLabels = selectedFinishes.map((f) =>
    f[0] === 'Round Corner' ? `Round Corner — ${formatCornerLabel(f[1] ?? 'RC0601')}` : f.join(' — '),
  )
  if (effectiveSpotUV) {
    const spotLbl = spotOptions.find((o) => o.value === effectiveSpotUV)?.label ?? effectiveSpotUV
    extraLabels.push(`Silkscreen Spot UV — ${spotLbl}`)
  }

  const roundedEntry = selectedFinishes.find(([name]) => name === 'Round Corner')
  const roundedPattern = roundedEntry ? normalizeCornerCode(roundedEntry[1]) : null

  let pendingMessage: string | null = null
  if (!key) {
    if (!effectiveSize) pendingMessage = 'Choose a size from the list.'
    else if (!effectiveStock) pendingMessage = 'Select a paper.'
    else if (custom && !sizeReady) {
      pendingMessage = wrongEqualDims
        ? 'Height and width must be different.'
        : standard
          ? 'Enter dimensions within 40 × 40–54 × 89 mm.'
          : 'Enter both dimensions in mm.'
    } else if (!effectiveSurface) pendingMessage = 'Select a paper lamination.'
    else if (!state.quantity) pendingMessage = 'Select a quantity.'
  } else if (!price) {
    pendingMessage = 'Request a quote or enter the package price.'
  }

  return {
    standard,
    plastic,
    fold,
    dieCut,
    custom,
    art,
    coated,
    stockOptions,
    sizeOptions,
    sideOptions,
    surfaceVisible,
    surfaceOptions,
    effectiveSurface,
    customValid,
    wrongEqualDims,
    invalidCustomDims,
    sizeReady,
    lockedBySize,
    spotAvailable,
    spotOptions,
    effectiveSpotUV,
    stampingModes,
    activeStampingMode,
    canEmboss,
    effectiveEmbossing,
    selectedFinishes,
    extraLabels,
    hasExtra: extraLabels.length > 0,
    multiDesign,
    designs,
    totalCards,
    previewWidth,
    previewHeight,
    sizeLabel,
    roundedPattern,
    key,
    builtInPrice,
    price,
    priceLocked,
    isCustomSavedPrice,
    pendingMessage,
  }
}
