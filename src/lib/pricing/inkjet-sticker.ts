/**
 * Pure WAN ADVERTISING Inkjet Sticker Suite engine.
 * Faithful port of all 6 Sticker types from wan-inkjet-calculator (1).html:
 * Label (Standard Mirrorkote, Inkjet Label, Digital UV Label), Wall, Window
 * (One Way Vision, Clear, White, Frosted + Plot Cut), Floor, Vehicle, and Roadtax.
 */

export type StickerTypeName =
  | ''
  | 'Label Sticker'
  | 'Wall Sticker'
  | 'Window Sticker'
  | 'Floor Sticker'
  | 'Vehicle Sticker'
  | 'Roadtax Sticker'

export type MkLaminate = 'none' | 'gloss' | 'matte'

export interface StickerMarkupConfig {
  mkRetail: number
  uvRetail: number
  sheetRetail: number
}

/** Agent = Retail less 20% for every sticker, rounded to 5 sen (Sticker Calculator README 16 Dec 2026). */
export const STICKER_AGENT_OFF = 0.2

export const DEFAULT_STICKER_MARKUPS: StickerMarkupConfig = {
  mkRetail: 2.0,
  uvRetail: 2.1,
  sheetRetail: 2.3,
}

export const STICKER_TYPES: readonly Exclude<StickerTypeName, ''>[] = [
  'Label Sticker',
  'Wall Sticker',
  'Window Sticker',
  'Floor Sticker',
  'Vehicle Sticker',
  'Roadtax Sticker',
]

export const STICKER_SUB_OPTIONS: Record<string, readonly string[]> = {
  'Label Sticker': ['Standard Mirrorkote', 'Inkjet Label Sticker', 'Digital UV Label Sticker'],
  'Window Sticker': ['One Way Vision Sticker', 'Clear Sticker', 'White Sticker', 'Frosted Sticker'],
  'Floor Sticker': ['Straight Cut', 'Cut To Size', 'Kiss-Cut Singles'],
  'Vehicle Sticker': ['Truck Sticker', 'Van Sticker', 'Car Sticker', 'Motor Sticker'],
  'Roadtax Sticker': ['Cut To Size', 'Kiss-Cut Singles'],
}

const VEHICLE_SUB3 = ['Cut To Size', 'Die-Cut Pages', 'Die-Cut with Transfer Tape'] as const

export const STICKER_LEVEL3_OPTIONS: Record<string, readonly string[]> = {
  'Digital UV Label Sticker': ['Single Shape Labels', 'Mixed Shape Labels'],
  'Truck Sticker': VEHICLE_SUB3,
  'Van Sticker': VEHICLE_SUB3,
  'Car Sticker': VEHICLE_SUB3,
  'Motor Sticker': VEHICLE_SUB3,
}

export const INKJET_LABEL_SHEETS: readonly { value: string; label: string; hIn: number; wIn: number }[] = [
  { value: '24x33', label: '24" (H) × 33" (W)', hIn: 24, wIn: 33 },
  { value: '24x39', label: '24" (H) × 39" (W)', hIn: 24, wIn: 39 },
  { value: '24x46', label: '24" (H) × 46" (W)', hIn: 24, wIn: 46 },
  { value: '30x33', label: '30" (H) × 33" (W)', hIn: 30, wIn: 33 },
  { value: '30x39', label: '30" (H) × 39" (W)', hIn: 30, wIn: 39 },
  { value: '30x46', label: '30" (H) × 46" (W)', hIn: 30, wIn: 46 },
  { value: '36x33', label: '36" (H) × 33" (W)', hIn: 36, wIn: 33 },
  { value: '36x39', label: '36" (H) × 39" (W)', hIn: 36, wIn: 39 },
  { value: '36x46', label: '36" (H) × 46" (W)', hIn: 36, wIn: 46 },
]

export const FLOOR_SHEETS: readonly [number, number][] = [
  [24, 34], [24, 40], [24, 48], [24, 51], [24, 58],
  [30, 34], [30, 40], [30, 48], [30, 51], [30, 58],
  [36, 34], [36, 40], [36, 48], [36, 51], [36, 58],
  [48, 48],
  [60, 48], [60, 51], [60, 58],
  [72, 48], [72, 51], [72, 58],
]

export const ROADTAX_SHEETS: readonly [number, number][] = [12, 18, 24, 30, 36].flatMap((h) =>
  ([33, 46, 56] as const).map((w): [number, number] => [h, w]),
)

export const formatStdSheet = (hIn: number, wIn: number) => `${hIn}"(H) × ${wIn}"(W)`

export const UV_PRINT_OPTIONS = [
  '1 Layer Print (White)',
  '2 Layer Print (White) + (CMYK)',
] as const

export const INK_PRINT_OPTIONS = [
  'Normal Print',
  'With White Sticker Lamination',
  'With White Ink, 2 Layer (1 Side Printing)',
  'With White Ink, 3 Layer (2 Side Printing)',
  'Cut To Size',
  'With Plot Cutting',
] as const

export const INK_APPLICATIONS = [
  'Stick from Inside (Reverse)',
  'Stick from Outside (No Reverse)',
] as const

export const STICKER_LAMINATIONS = [
  'Indoor Matt Lam 55micron',
  'Indoor Gloss Lam 55micron',
  'Outdoor Matt Lam 100micron',
  'Outdoor Gloss Lam 100micron',
  'Floor Matt Lamination 200micron',
  'Polymeric Super Clear Gloss Lam 85micron',
] as const

const WALL_PRINT_TYPES = ['Eco Solvent Ink 1440 Dpi', 'UV Ink 1200 Dpi', 'Epson Ink 1440 Dpi'] as const
const INK_LABEL_PRINT_TYPES = ['UV Ink with Varnish 1200 dpi', 'Eco Solvent Ink 1440 Dpi', 'UV Ink 1200 Dpi', 'Epson Ink 1440 Dpi'] as const

const WALL_MATERIALS: Record<string, readonly string[]> = {
  'Eco Solvent Ink 1440 Dpi': ['IQ White Sticker Matt 80micron', 'IQ Blockout Sticker Matt (White Back) 120micron'],
  'UV Ink 1200 Dpi': ['IQ White Sticker Matt 80micron', 'IQ Blockout Sticker Matt (White Back) 120micron', 'Coarse Aluminum Foil Sticker 420micron'],
  'Epson Ink 1440 Dpi': ['IQ White Sticker Matt 80micron', 'IQ Blockout Sticker Matt (White Back) 120micron', 'Coarse Aluminum Foil Sticker 420micron'],
}

const WINDOW_WHITE_MATERIALS: readonly string[] = [
  'IQ Blockout Sticker Matt (White Back) 120micron',
  'IQ Blockout Sticker Matt (Grey Back) 120micron',
]

const CLEAR_MATERIALS: readonly string[] = [
  'Clear Sticker 100micron',
  'Ultra Clear Sticker 100micron',
]

const FLOOR_MATERIALS: readonly string[] = [
  'IQ Blockout Sticker Matt (White Back) 120micron',
  'IQ Blockout Sticker Matt (Grey Back) 120micron',
]

const VEHICLE_MATERIALS: readonly string[] = [
  'IQ Blockout Sticker Matt (White Back) 120micron',
  'IQ Blockout Sticker Matt (Grey Back) 120micron',
  'Polymeric Bubble Free Stk Gloss 85micron',
]

const UV_LABEL_MATERIALS: readonly string[] = [
  'Mirrorcoat White Sticker 80gsm',
  'PET Transparent Sticker 50micron',
  'PET Silver Sticker 50micron',
]

const INK_VARNISH_MATERIALS: readonly string[] = [
  'Mirrorcoat White Sticker 80gsm',
  'PP White Sticker 60micron',
  'PET White Sticker 50micron',
  'PET Transparent Sticker 50micron',
  'PET Silver Sticker 50micron',
  'PP White Sticker Anti-Freeze 60micron',
  'PET White Sticker Removable 50micron',
  'PET Golden Sticker 25micron',
]

const INK_UV_MATERIALS: readonly string[] = [
  'IQ White Sticker Matt 80micron',
  'IQ Blockout Sticker Matt (White Back) 120micron',
  'IQ Blockout Sticker Matt (Grey Back) 120micron',
  'Clear Sticker 100micron',
  'Frosted Sticker 120micron',
  'Ultra Clear Sticker 100micron',
]

const INK_ECO_EPSON_MATERIALS: readonly string[] = [
  'IQ White Sticker Matt 80micron',
  'IQ Blockout Sticker Matt (White Back) 120micron',
  'IQ Blockout Sticker Matt (Grey Back) 120micron',
  'Clear Sticker 100micron',
  'Ultra Clear Sticker 100micron',
]

const INK_DEFAULT_MATERIALS: readonly string[] = [
  'Mirrorcoat White Sticker 80gsm',
  'PP White Sticker 60micron',
  'PET White Sticker 50micron',
  'PET Transparent Sticker 50micron',
]

// Supplier cost tables (exact values from wan-inkjet-calculator (1).html)
const INKR: Record<string, number> = {
  'Mirrorcoat White Sticker 80gsm': 2.60,
  'PP White Sticker 60micron': 2.70,
  'PET White Sticker 50micron': 2.80,
  'PET Transparent Sticker 50micron': 2.70,
  'PET Silver Sticker 50micron': 2.90,
  'PP White Sticker Anti-Freeze 60micron': 2.80,
  'PET White Sticker Removable 50micron': 2.95,
  'PET Golden Sticker 25micron': 3.00,
}

const INKB: Record<string, number | Record<string, number>> = {
  'IQ White Sticker Matt 80micron': 12,
  'IQ Blockout Sticker Matt (White Back) 120micron': 14.1,
  'IQ Blockout Sticker Matt (Grey Back) 120micron': 14.46,
  'Frosted Sticker 120micron': 13.62,
  'Clear Sticker 100micron': {
    'Normal Print': 13.62,
    'With White Sticker Lamination': 16.92,
    'With White Ink, 2 Layer (1 Side Printing)': 17.52,
  },
  'Ultra Clear Sticker 100micron': {
    'Normal Print': 14.88,
    'With White Sticker Lamination': 18.18,
    'With White Ink, 2 Layer (1 Side Printing)': 18.78,
  },
}

const INKW: Record<number, number> = { 33: 1, 39: 14 / 12, 46: 16 / 12 }

const ECOB: Record<string, Record<string, number>> = {
  'IQ White Sticker Matt 80micron': { Indoor: 13.68, Outdoor: 15.54 },
  'IQ Blockout Sticker Matt (White Back) 120micron': { Indoor: 15.78, Outdoor: 17.64 },
  'IQ Blockout Sticker Matt (Grey Back) 120micron': { Indoor: 16.14, Outdoor: 18 },
  'Clear Sticker 100micron': { 'Normal Print': 12.66, 'With White Sticker Lamination': 15.96 },
  'Ultra Clear Sticker 100micron': { 'Normal Print': 13.8, 'With White Sticker Lamination': 17.1 },
}

const EPSB: Record<string, Record<string, number>> = {
  'IQ White Sticker Matt 80micron': { Indoor: 18.84, Outdoor: 20.7 },
  'IQ Blockout Sticker Matt (White Back) 120micron': { Indoor: 20.94, Outdoor: 22.8 },
  'IQ Blockout Sticker Matt (Grey Back) 120micron': { Indoor: 21.18, Outdoor: 23.04 },
  'Clear Sticker 100micron': { 'Normal Print': 17.7, 'With White Sticker Lamination': 21 },
  'Ultra Clear Sticker 100micron': { 'Normal Print': 18.66, 'With White Sticker Lamination': 21.96 },
}

const UVB: Record<string, Record<string, [number, number, number]>> = {
  'Mirrorcoat White Sticker 80gsm': { '': [122.5, 132.5, 127.5] },
  'PET Transparent Sticker 50micron': {
    '1 Layer Print (White)': [160, 170, 165],
    '2 Layer Print (White) + (CMYK)': [197.5, 207.5, 202.5],
  },
  'PET Silver Sticker 50micron': { '': [140, 150, 145] },
}

const WALL_NOTES: Record<string, string> = {
  'IQ White Sticker Matt 80micron':
    'Permanent vinyl with white glue, face film 80mic. Roll widths 25, 36, 42, 50, 54 and 60in. Minimum order 5 sqft per size, minimum size 6in. Sizes above 6in are rounded up to 12, 18, 24, 30, 36, 42, 48, 49, 54 and 60in, and above 60in in steps of 6in.',
  'IQ Blockout Sticker Matt (White Back) 120micron':
    'Roll widths 25, 36, 42, 50, 54 and 60in. Minimum order 5 sqft per size, minimum size 6in. Sizes above 6in are rounded up to 12, 18, 24, 30, 36, 42, 48, 49, 54 and 60in, and above 60in in steps of 6in.',
  'Coarse Aluminum Foil Sticker 420micron':
    'Roll width 50in. Minimum order 16 sqft per size, minimum size 12in. Sizes above 6in are rounded up to 24, 48 and 49in, and above 49in in steps of 12in.',
}

const VEHICLE_NOTES: Record<string, string> = {
  'IQ Blockout Sticker Matt (White Back) 120micron':
    'Permanent vinyl with white glue. Face film 120mic, paper 140g. Suitable for outdoor and indoor use. Roll widths 25, 36, 42, 50, 54 and 60in. Minimum order 5 sqft per size, minimum size 6in. Sizes above 6in are rounded up to 12, 18, 24, 30, 36, 42, 48, 49, 54 and 60in, and above 60in in steps of 6in.',
  'IQ Blockout Sticker Matt (Grey Back) 120micron':
    'Removable vinyl with grey glue. Face film 120mic, paper 140g. Suitable for outdoor and indoor use. Roll widths 25, 36, 42, 50, 54 and 60in. Minimum order 5 sqft per size, minimum size 6in. Sizes above 6in are rounded up to 12, 18, 24, 30, 36, 42, 48, 49, 54 and 60in, and above 60in in steps of 6in.',
  'Polymeric Bubble Free Stk Gloss 85micron':
    'Full curved wrapping film, removable grey glue. Face film 85mic, paper 140g. Suitable for outdoor and indoor use, and for about 80% of curved surfaces. Roll widths 54 and 60in. Minimum order 20 sqft per size, minimum size 12in. Sizes above 12in are rounded up to 30, 54 and 60in, and above 60in in steps of 12in.',
}

const FLOOR_NOTES: Record<string, string> = {
  'IQ Blockout Sticker Matt (White Back) 120micron':
    'Permanent vinyl with white glue. Face film 120mic, paper 140g. Suitable for outdoor and indoor use. ',
  'IQ Blockout Sticker Matt (Grey Back) 120micron':
    'Removable vinyl with grey glue. Face film 120mic, paper 140g. Suitable for outdoor and indoor use. ',
}

const CLEAR_NOTES: Record<string, string> = {
  'Clear Sticker 100micron': 'Not Ultra Clear, about 70 to 80% clear. ',
  'Ultra Clear Sticker 100micron': 'Ultra Clear, about 99% clear. ',
}

const OWV_NOTE =
  'Roll 4ft (50in), maximum print width 48in. Bigger sizes are printed in panels and joined. Minimum order 2 sqft per size, minimum size 6in. Sizes above 6in are rounded up to 12, 18, 24, 30, 36, 42 and 48in, and above 48in in steps of 6in.'
const CLEAR_RULE =
  'Roll widths 25, 36, 42, 50, 54 and 60in. Minimum order 5 sqft per size, minimum size 6in. Sizes above 6in are rounded up to 12, 18, 24, 30, 36, 42, 48, 49, 54 and 60in, and above 60in in steps of 6in.'

export const NOTE_DIGITAL_UV =
  'Please make sure that all text sizes are no smaller than 8pt. Please note that for small graphics and fonts, UV machine printout will not be very sharp. All of the finished goods may not be 100% in actual size; some of them will have differences of 0.5 inches - 2 inches due to the different types of finishing and size of the material. Stick on a smooth surface only. Dark colour artwork might cause the sticker edges to lift off, so we suggest customers order UV machine or add a light colour frame to minimize this problem.'

export const NOTE_INKJET_LABEL =
  'Please make sure that all text sizes are no smaller than 8pt, and for black colour CMYK code total cannot exceed 200%, please note that for small graphics and fonts UV machine printout will not be very sharp. Finished goods may not be 100% accurate in actual size. Most materials will have a difference of 1 inch to 2 inches for every 10 feet due to different types of finishing and material sizes. Stick on a smooth surface only. Dark colour artwork might cause the sticker edges to lift off, so we suggest customers order UV machine or add a light colour frame to minimize this problem.'

export interface StickerMode {
  active: boolean
  type: StickerTypeName
  sub: string
  sub3: string
  isLabel: boolean
  isMirrorkote: boolean
  isDigitalUv: boolean
  isMixedShape: boolean
  isInkjetLabel: boolean
  isWall: boolean
  isWindow: boolean
  isOwv: boolean
  isClear: boolean
  isWindowWhite: boolean
  isFrosted: boolean
  isFloor: boolean
  isVehicle: boolean
  isRoadtax: boolean
  isVehicleCut: boolean
  isVehicleDieCut: boolean
  isTransferTape: boolean
  /** Floor Cut/Kiss-Cut OR Vehicle Die-Cut/Transfer Tape OR Roadtax */
  isFstd: boolean
  /** Any sheet-packing mode (Mirrorkote, Digital UV, Inkjet Label, FSTD) */
  isSheetMode: boolean
  /** Large sheet (non-A4/non-Mirrorkote) */
  isSlMode: boolean
  hideOrientation: boolean
  hideFeetUnit: boolean
  hideInstallation: boolean
  /** Label Sticker selection complete through required sub-dropdowns */
  selectionComplete: boolean
  labelPath: string
}

export function classifyStickerMode(
  category: string,
  stickerType: StickerTypeName,
  stickerOption: string,
  stickerSubOption: string,
): StickerMode {
  const active = category === 'Sticker'
  const type = active ? stickerType : ''
  const sub = active && type && STICKER_SUB_OPTIONS[type]?.includes(stickerOption) ? stickerOption : ''
  const sub3 = active && sub && STICKER_LEVEL3_OPTIONS[sub]?.includes(stickerSubOption) ? stickerSubOption : ''

  const isLabel = active && type === 'Label Sticker'
  const isMirrorkote = isLabel && sub === 'Standard Mirrorkote'
  const isDigitalUv = isLabel && sub === 'Digital UV Label Sticker'
  const isMixedShape = isDigitalUv && sub3 === 'Mixed Shape Labels'
  const isInkjetLabel = isLabel && sub === 'Inkjet Label Sticker'

  const isWall = active && type === 'Wall Sticker'
  const isWindow = active && type === 'Window Sticker'
  const isOwv = isWindow && sub === 'One Way Vision Sticker'
  const isClear = isWindow && sub === 'Clear Sticker'
  const isWindowWhite = isWindow && sub === 'White Sticker'
  const isFrosted = isWindow && sub === 'Frosted Sticker'
  const isFloor = active && type === 'Floor Sticker'
  const isVehicle = active && type === 'Vehicle Sticker' && Boolean(STICKER_LEVEL3_OPTIONS[sub]) && Boolean(sub3)
  const isRoadtax = active && type === 'Roadtax Sticker' && (sub === 'Cut To Size' || sub === 'Kiss-Cut Singles')

  const isVehicleCut = isVehicle && sub3 === 'Cut To Size'
  const isTransferTape = isVehicle && sub3 === 'Die-Cut with Transfer Tape'
  const isVehicleDieCut = (isVehicle && (sub3 === 'Die-Cut Pages' || isTransferTape)) || isRoadtax
  const isFstd = isVehicleDieCut || (isFloor && Boolean(sub) && sub !== 'Straight Cut')
  const isSlMode = isDigitalUv || isInkjetLabel || isFstd
  const isSheetMode = isMirrorkote || isSlMode

  const hideOrientation =
    isMirrorkote || isDigitalUv || isInkjetLabel || isWall || isVehicleCut || isWindowWhite
    || isWindow || isFloor || isVehicleDieCut || isRoadtax

  const hideFeetUnit = isMirrorkote || isDigitalUv || isInkjetLabel
  const hideInstallation = active && !['Wall Sticker', 'Window Sticker', 'Floor Sticker', 'Vehicle Sticker'].includes(type)

  const selectionComplete = !active || (
    Boolean(type)
    && (!STICKER_SUB_OPTIONS[type] || Boolean(sub))
    && (!STICKER_LEVEL3_OPTIONS[sub] || Boolean(sub3))
  )

  const labelPath = type + (sub ? ` · ${sub}` : '') + (sub3 ? ` · ${sub3}` : '')

  return {
    active,
    type,
    sub,
    sub3,
    isLabel,
    isMirrorkote,
    isDigitalUv,
    isMixedShape,
    isInkjetLabel,
    isWall,
    isWindow,
    isOwv,
    isClear,
    isWindowWhite,
    isFrosted,
    isFloor,
    isVehicle,
    isRoadtax,
    isVehicleCut,
    isVehicleDieCut,
    isTransferTape,
    isFstd,
    isSheetMode,
    isSlMode,
    hideOrientation,
    hideFeetUnit,
    hideInstallation,
    selectionComplete,
    labelPath,
  }
}

export interface SheetCapacity {
  cap: number
  cols: number
  rows: number
  rotated: boolean
  effWMm: number
  effHMm: number
}

export function calcSheetCapacity(
  wMm: number,
  hMm: number,
  usableWMm: number,
  usableHMm: number,
  gapMm: number,
): SheetCapacity {
  if (!(wMm > 0 && hMm > 0 && usableWMm > 0 && usableHMm > 0)) {
    return { cap: 0, cols: 0, rows: 0, rotated: false, effWMm: wMm, effHMm: hMm }
  }
  const c1Cols = Math.max(0, Math.floor((usableWMm + gapMm) / (wMm + gapMm) + 1e-9))
  const c1Rows = Math.max(0, Math.floor((usableHMm + gapMm) / (hMm + gapMm) + 1e-9))
  const c2Cols = Math.max(0, Math.floor((usableWMm + gapMm) / (hMm + gapMm) + 1e-9))
  const c2Rows = Math.max(0, Math.floor((usableHMm + gapMm) / (wMm + gapMm) + 1e-9))
  const cap1 = c1Cols * c1Rows
  const cap2 = c2Cols * c2Rows
  if (cap2 > cap1) {
    return { cap: cap2, cols: c2Cols, rows: c2Rows, rotated: true, effWMm: hMm, effHMm: wMm }
  }
  return { cap: cap1, cols: c1Cols, rows: c1Rows, rotated: false, effWMm: wMm, effHMm: hMm }
}

export function getAvailableStdSheets(mode: StickerMode, material: string): readonly [number, number][] {
  if (mode.isRoadtax) return ROADTAX_SHEETS
  if (mode.isVehicleDieCut && material.startsWith('Polymeric')) {
    return FLOOR_SHEETS.filter(([h]) => h <= 36)
  }
  return FLOOR_SHEETS
}

export function billedRollWidthIn(sheetWIn: number): number {
  return [36, 42, 48, 54, 60].find((y) => sheetWIn <= y) ?? sheetWIn
}

export function pickBestStandardSheet(
  sheets: readonly [number, number][],
  wMm: number,
  hMm: number,
  qty: number,
  gapMm: number,
): { hIn: number; wIn: number; label: string } {
  const fallback = sheets[0] ?? [24, 34]
  if (!(wMm > 0 && hMm > 0)) {
    return { hIn: fallback[0], wIn: fallback[1], label: formatStdSheet(fallback[0], fallback[1]) }
  }
  const q = Math.max(1, Math.floor(qty) || 1)
  let best: { A: number; n: number; x: [number, number] } | null = null
  for (const x of sheets) {
    const [H, W] = x
    const uw = W * 25.4 - 20
    const uh = H * 25.4 - 20
    const c = calcSheetCapacity(wMm, hMm, uw, uh, gapMm).cap
    if (c < 1) continue
    const n = Math.ceil(q / c)
    const A = (n * H * billedRollWidthIn(W)) / 144
    if (!best || A < best.A - 1e-9 || (Math.abs(A - best.A) < 1e-9 && n < best.n)) {
      best = { A, n, x }
    }
  }
  const chosen = best ? best.x : fallback
  return { hIn: chosen[0], wIn: chosen[1], label: formatStdSheet(chosen[0], chosen[1]) }
}

export function getStickerPrintTypes(mode: StickerMode): readonly string[] {
  if (mode.isMirrorkote) return []
  if (mode.isDigitalUv) return ['Digital UV Ink 2880dpi']
  if (mode.isInkjetLabel) return INK_LABEL_PRINT_TYPES
  if (mode.isVehicle) {
    if (mode.isTransferTape) return ['Epson Ink 1440 Dpi']
    if (mode.isVehicleCut || mode.sub3 === 'Die-Cut Pages') return ['UV Ink 1200 Dpi', 'Epson Ink 1440 Dpi']
    return []
  }
  if (mode.isFloor) {
    return mode.sub === 'Straight Cut' ? ['UV Ink 1200 Dpi'] : ['Eco Solvent Ink 1440 Dpi', 'Epson Ink 1440 Dpi']
  }
  if (mode.isRoadtax) return ['UV Ink 1200 Dpi']
  if (mode.isFrosted) return ['No Print (Frosted Only)', 'UV Ink 1200 Dpi']
  if (mode.isWall || mode.isClear || mode.isWindowWhite) return WALL_PRINT_TYPES
  if (mode.isOwv) return ['UV Ink 1200 Dpi']
  return []
}

export function getStickerMaterials(mode: StickerMode, printType: string): readonly string[] {
  if (mode.isMirrorkote) return []
  if (mode.isVehicle) {
    return VEHICLE_SUB3.includes(mode.sub3 as (typeof VEHICLE_SUB3)[number]) ? VEHICLE_MATERIALS : []
  }
  if (mode.isFloor) return FLOOR_MATERIALS
  if (mode.isClear) return CLEAR_MATERIALS
  if (mode.isOwv) return ['One Way Vision Sticker 180 Micron']
  if (mode.isRoadtax) return ['Roadtax Sticker (Transparent) 180micron']
  if (mode.isFrosted) return ['Frosted Sticker 120micron']
  if (mode.isWindowWhite) return printType ? WINDOW_WHITE_MATERIALS : []
  if (mode.isWall) return WALL_MATERIALS[printType] ?? []
  if (mode.isDigitalUv) return UV_LABEL_MATERIALS
  if (mode.isInkjetLabel) {
    if (printType === 'UV Ink with Varnish 1200 dpi') return INK_VARNISH_MATERIALS
    if (printType === 'UV Ink 1200 Dpi') return INK_UV_MATERIALS
    if (printType === 'Eco Solvent Ink 1440 Dpi' || printType === 'Epson Ink 1440 Dpi') return INK_ECO_EPSON_MATERIALS
    return INK_DEFAULT_MATERIALS
  }
  return []
}

export function getStickerFinishings(mode: StickerMode): readonly string[] {
  if (mode.isMirrorkote) return []
  if (mode.isDigitalUv) {
    return mode.isMixedShape
      ? ['Sheet Form (Mixed Shapes)']
      : ['Sheet Form (Single Shape)', 'Roll Form (Single Shape)']
  }
  if (mode.isInkjetLabel) return ['Die-Cut Pages']
  if (mode.isVehicle) {
    return [mode.sub3 === 'Die-Cut Pages' || mode.sub3 === 'Die-Cut with Transfer Tape' ? mode.sub3 : 'Cut To Size']
  }
  if (mode.isFloor) return [mode.sub || 'Cut To Size']
  if (mode.isRoadtax) return [mode.sub]
  if (mode.isWall || mode.isOwv || mode.isClear || mode.isWindowWhite || mode.isFrosted) return ['Cut To Size']
  return []
}

export interface StickerSubFieldMeta {
  showUvOpt: boolean
  showIOpt: boolean
  iOptOptions: readonly string[]
  showIApp: boolean
  iAppOptions: readonly string[]
  iAppForced: string | null
  iAppNote: string
  showILam: boolean
  iLamOptions: readonly string[]
  showPlotCut: boolean
  showInkSheet: boolean
  showStdSheet: boolean
  showMkFinish: boolean
  showWhiteInkWarn: boolean
  isIcl: boolean
  isFrn: boolean
  isIlm: boolean
}

export function getStickerSubFieldMeta(
  mode: StickerMode,
  printType: string,
  material: string,
  printOption: string,
  application: string,
): StickerSubFieldMeta {
  const showUvOpt = mode.isDigitalUv && material === 'PET Transparent Sticker 50micron'
  const ecoLabel = mode.isInkjetLabel && (printType === 'Eco Solvent Ink 1440 Dpi' || printType === 'Epson Ink 1440 Dpi')
  const isIcl = (mode.isInkjetLabel || mode.isClear) && (material === 'Clear Sticker 100micron' || material === 'Ultra Clear Sticker 100micron')
  const isFrn = (mode.isFrosted || mode.isRoadtax) && Boolean(material)

  const wallOrVehicleOrWinWhite = mode.isWall || mode.isVehicleCut || mode.isWindowWhite
  const isIlm = (
    ecoLabel
    || ((wallOrVehicleOrWinWhite || mode.isFloor) && (printType === 'Eco Solvent Ink 1440 Dpi' || printType === 'Epson Ink 1440 Dpi'))
    || (mode.isVehicleDieCut && printType === 'Epson Ink 1440 Dpi')
  ) && !isIcl && Boolean(material)

  const showIOpt = isIcl || isFrn
  let iOptOptions: string[] = []
  if (isFrn) {
    if (mode.isRoadtax) {
      iOptOptions = [
        'With White Ink, 2 Layer (1 Side Printing)',
        'With White Ink, 3 Layer (2 Side Printing)',
      ]
    } else if (printType === 'UV Ink 1200 Dpi') {
      iOptOptions = [
        'Normal Print',
        'With White Ink, 2 Layer (1 Side Printing)',
        'With White Ink, 3 Layer (2 Side Printing)',
      ]
    } else {
      iOptOptions = ['Cut To Size', 'With Plot Cutting']
    }
  } else if (isIcl) {
    iOptOptions = ['Normal Print', 'With White Sticker Lamination']
    if (mode.isClear ? printType === 'UV Ink 1200 Dpi' : !ecoLabel) {
      iOptOptions.push('With White Ink, 2 Layer (1 Side Printing)')
    }
    if (mode.isClear && printType === 'UV Ink 1200 Dpi') {
      iOptOptions.push('With White Ink, 3 Layer (2 Side Printing)')
    }
  }

  const lamSelected = printOption === 'With White Sticker Lamination'
  const iAppForced = isIcl && lamSelected ? 'Stick from Inside (Reverse)' : null
  const iAppOptions = lamSelected ? ['Stick from Inside (Reverse)'] : [...INK_APPLICATIONS]
  const effectiveApp = iAppForced ?? application
  const iAppNote = isIcl && effectiveApp
    ? (effectiveApp.startsWith('Stick from Inside')
      ? 'Kindly reverse your artwork, as we are unable to do it for you. Please upload file in JPEG/TIFF.'
      : 'No reverse needed. Please upload file in JPEG/TIFF.')
    : ''

  const tkx = mode.isVehicleCut || mode.isVehicleDieCut
  const isPoly = tkx && material.startsWith('Polymeric')
  const iLamOptions = STICKER_LAMINATIONS.filter((l) => {
    if (l.startsWith('Floor') && !mode.isFloor) return false
    if (l.startsWith('Polymeric') && !isPoly) return false
    if (tkx && (isPoly ? !l.startsWith('Polymeric') : !l.startsWith('Outdoor'))) return false
    return true
  })

  const showPlotCut = mode.isFrosted && printType !== 'UV Ink 1200 Dpi' && printOption === 'With Plot Cutting'
  const showInkSheet = mode.isInkjetLabel && Boolean(printType) && printType !== 'UV Ink with Varnish 1200 dpi'
  const showStdSheet = mode.isFstd
  const showMkFinish = mode.isMirrorkote
  const showWhiteInkWarn = mode.isInkjetLabel && printType === 'UV Ink with Varnish 1200 dpi'

  return {
    showUvOpt,
    showIOpt,
    iOptOptions,
    showIApp: isIcl,
    iAppOptions,
    iAppForced,
    iAppNote,
    showILam: isIlm,
    iLamOptions,
    showPlotCut,
    showInkSheet,
    showStdSheet,
    showMkFinish,
    showWhiteInkWarn,
    isIcl,
    isFrn,
    isIlm,
  }
}

export function roundStickerDimIn(
  dIn: number,
  mode: StickerMode,
  printType: string,
  material: string,
  isMagnetic: boolean,
): number {
  if (material.startsWith('Coarse')) {
    if (dIn <= 12 + 1e-9) return 12
    if (dIn <= 24 + 1e-9) return 24
    if (dIn <= 48 + 1e-9) return 48
    if (dIn <= 49 + 1e-9) return 49
    return Math.ceil(dIn / 12 - 1e-9) * 12
  }
  if (mode.isVehicleCut && material.startsWith('Polymeric')) {
    if (dIn <= 12 + 1e-9) return 12
    if (dIn <= 30 + 1e-9) return 30
    if (dIn <= 54 + 1e-9) return 54
    if (dIn <= 60 + 1e-9) return 60
    return Math.ceil(dIn / 12 - 1e-9) * 12
  }
  if (dIn <= 6 + 1e-9) return 6
  const skip49 =
    mode.isOwv
    || isMagnetic
    || (mode.isFloor && mode.sub === 'Straight Cut')
    || (mode.isWindowWhite && printType === 'UV Ink 1200 Dpi')
    || mode.isFrosted
  const steps = skip49
    ? [12, 18, 24, 30, 36, 42, 48, 54, 60]
    : [12, 18, 24, 30, 36, 42, 48, 49, 54, 60]
  const found = steps.find((x) => dIn <= x + 1e-9)
  return found ?? Math.ceil(dIn / 6 - 1e-9) * 6
}

export interface PanelSplit {
  axis: 'w' | 'h'
  count: number
  panelWIn: number
  panelHIn: number
}

export function computePanelSplit(
  ewIn: number,
  ehIn: number,
  rawMinIn: number,
  maxRollIn: number,
): PanelSplit | null {
  if (!(rawMinIn > maxRollIn + 1e-9)) return null
  const nW = Math.ceil(ewIn / maxRollIn - 1e-9)
  const nH = Math.ceil(ehIn / maxRollIn - 1e-9)
  if (nW <= nH) {
    return { axis: 'w', count: nW, panelWIn: ewIn / nW, panelHIn: ehIn }
  }
  return { axis: 'h', count: nH, panelWIn: ewIn, panelHIn: ehIn / nH }
}

const round5Sen = (n: number) => Math.round(n * 20) / 20

/** Clear / Ultra Clear, Cut To Size: supplier cost per sqft (Sticker Calculator `SUP`), × Retail markup. */
const CLEAR_COST: Record<string, Record<string, Record<string, number>>> = {
  'Eco Solvent Ink 1440 Dpi': {
    'Clear Sticker 100micron': { 'Normal Print': 1.31, 'With White Sticker Lamination': 2.41 },
    'Ultra Clear Sticker 100micron': { 'Normal Print': 1.5, 'With White Sticker Lamination': 2.6 },
  },
  'Epson Ink 1440 Dpi': {
    'Clear Sticker 100micron': { 'Normal Print': 2.15, 'With White Sticker Lamination': 3.25 },
    'Ultra Clear Sticker 100micron': { 'Normal Print': 2.31, 'With White Sticker Lamination': 3.41 },
  },
}

function floorSheetCost(sub: string, pt: string, mat: string, lam: string): number | null {
  const eco = pt === 'Eco Solvent Ink 1440 Dpi'
  const ep = pt === 'Epson Ink 1440 Dpi'
  if (!(eco || ep)) return null
  if (sub !== 'Cut To Size' && sub !== 'Kiss-Cut Singles') return null
  const k = lam.startsWith('Floor') ? 2 : lam.startsWith('Outdoor') ? 1 : 0
  const row = ep
    ? (sub === 'Kiss-Cut Singles' ? [4.29, 4.6, 5.05] : [3.89, 4.2, 4.65])
    : (sub === 'Kiss-Cut Singles' ? [3.43, 3.74, 4.19] : [3.03, 3.34, 3.79])
  return +(row[k] + (mat.includes('Grey') ? 0.06 : 0)).toFixed(2)
}

function vehicleRoadtaxSheetCost(
  mode: StickerMode,
  pt: string,
  mat: string,
  printOption: string,
): number | null {
  if (mode.isRoadtax) {
    if (printOption.includes('3 Layer')) return mode.sub === 'Kiss-Cut Singles' ? 4.9 : 4.5
    if (printOption.includes('2 Layer')) return mode.sub === 'Kiss-Cut Singles' ? 4.25 : 3.85
    return null
  }
  if (mode.isTransferTape) {
    return mat.startsWith('Polymeric') ? 9.11 : mat.includes('Grey') ? 6.34 : 6.3
  }
  if (pt === 'Epson Ink 1440 Dpi') {
    return mat.startsWith('Polymeric') ? 6.61 : mat.includes('Grey') ? 3.84 : 3.8
  }
  return mat.startsWith('Polymeric') ? 3.6 : mat.includes('Grey') ? 2.41 : 2.35
}

function inkLabelBaseCost(mat: string, pt: string, lam: string, printOption: string): number {
  if (pt === 'Eco Solvent Ink 1440 Dpi' || pt === 'Epson Ink 1440 Dpi') {
    const table = pt.startsWith('Eco') ? ECOB : EPSB
    const v = table[mat]
    if (!v) return 0
    if ('Indoor' in v) {
      const k = lam ? (lam.startsWith('Indoor') ? 'Indoor' : 'Outdoor') : ''
      return v[k] ?? 0
    }
    return v[printOption] ?? 0
  }
  const v = INKB[mat]
  if (typeof v === 'number') return v
  if (v && typeof v === 'object') return v[printOption] ?? 0
  return 0
}

export interface StickerRateParams {
  mode: StickerMode
  isAgent: boolean
  markups: StickerMarkupConfig
  printType: string
  material: string
  finishing: string
  printOption: string
  uvPrintOption: string
  lamination: string
  wMm: number
  hMm: number
  qty: number
  billedTotalArea: number
  sheetWMm: number
  sheetHMm: number
  usableWMm: number
  usableHMm: number
  gapMm: number
  mkLaminate: MkLaminate
  mkDieCut: boolean
  fsN: number
  plotCutOk: boolean
}

export function calcStickerRatePerSqft(p: StickerRateParams): number | null {
  const retail = stickerRetailRatePerSqft(p)
  return retail == null || !p.isAgent ? retail : round5Sen(retail * (1 - STICKER_AGENT_OFF))
}

function stickerRetailRatePerSqft(p: StickerRateParams): number | null {
  const {
    mode, markups, printType: pt, material: mt, finishing: f,
    printOption: iopt, uvPrintOption: uvopt, lamination: ilam,
    wMm, hMm, qty: q, billedTotalArea: TA,
    sheetWMm, sheetHMm, usableWMm, usableHMm, gapMm,
    mkLaminate, mkDieCut, fsN, plotCutOk,
  } = p

  const sheetMult = markups.sheetRetail
  const uvMult = markups.uvRetail
  const mkMult = markups.mkRetail

  // 1. Frosted Sticker
  if (mode.isFrosted && mt && pt) {
    if (!iopt) return null
    if (pt !== 'UV Ink 1200 Dpi') {
      if (iopt === 'With Plot Cutting' && !plotCutOk) return null
      return 2.95 // flat Retail, no print (Sticker Only list)
    }
    const idx = [
      'Normal Print',
      'With White Ink, 2 Layer (1 Side Printing)',
      'With White Ink, 3 Layer (2 Side Printing)',
    ].indexOf(iopt)
    if (idx < 0) return null
    const big = TA > 11 + 1e-9 ? 1 : 0
    return [[5.5, 5], [7, 6.5], [8.5, 8]][idx][big]
  }

  // 2. Vehicle Die-Cut Pages / Transfer Tape & Roadtax (TKD)
  if (mode.isVehicleDieCut) {
    if (!(fsN > 0 && (pt !== 'Epson Ink 1440 Dpi' || Boolean(ilam)))) return null
    const cost = vehicleRoadtaxSheetCost(mode, pt, mt, iopt)
    return cost != null ? round5Sen(cost * sheetMult) : null
  }

  // 3. Window White Sticker (Grey Back)
  if (mode.isWindowWhite && mt.includes('Grey')) {
    if (pt === 'UV Ink 1200 Dpi') {
      const tier = TA > 11 + 1e-9 ? 2 : TA > 4 + 1e-9 ? 1 : 0
      return [6.4, 5.85, 5.3][tier]
    }
    if (!ilam) return null
    const cost = pt === 'Epson Ink 1440 Dpi'
      ? (ilam.startsWith('Outdoor') ? 3.04 : 2.73)
      : (ilam.startsWith('Outdoor') ? 2.2 : 1.89)
    return round5Sen(cost * sheetMult)
  }

  // 4. Vehicle Cut To Size (Epson / Grey / Polymeric)
  if (mode.isVehicleCut && (pt === 'Epson Ink 1440 Dpi' || mt.includes('Grey') || mt.startsWith('Polymeric'))) {
    if (mt.startsWith('Polymeric')) {
      return round5Sen((pt === 'UV Ink 1200 Dpi' ? 2.8 : 5.81) * sheetMult)
    }
    if (pt === 'Epson Ink 1440 Dpi') {
      return round5Sen((mt.includes('Grey') ? 3.04 : 3) * sheetMult)
    }
    const tier = TA > 11 + 1e-9 ? 2 : TA > 4 + 1e-9 ? 1 : 0
    return [[6, 6.4], [5.5, 5.85], [5, 5.3]][tier][1]
  }

  // 5. Floor Sticker
  if (mode.isFloor) {
    if (mode.sub === 'Straight Cut' && pt === 'UV Ink 1200 Dpi') {
      const tier = TA > 11 + 1e-9 ? 2 : TA > 4 + 1e-9 ? 1 : 0
      const gIdx = mt.includes('Grey') ? 1 : 0
      return [[6, 6.4], [5.5, 5.85], [5, 5.3]][tier][gIdx]
    }
    if (mode.isFstd && fsN > 0 && ilam) {
      const cost = floorSheetCost(mode.sub, pt, mt, ilam)
      return cost != null ? round5Sen(cost * sheetMult) : null
    }
    return null
  }

  // 6. Window Clear / Ultra Clear
  if (mode.isClear && mt && pt && iopt) {
    if (pt === 'Epson Ink 1440 Dpi' || pt === 'Eco Solvent Ink 1440 Dpi') {
      const cost = CLEAR_COST[pt]?.[mt]?.[iopt]
      return cost != null ? round5Sen(cost * sheetMult) : null
    }
    if (pt === 'UV Ink 1200 Dpi') {
      const idx = [
        'Normal Print',
        'With White Sticker Lamination',
        'With White Ink, 2 Layer (1 Side Printing)',
        'With White Ink, 3 Layer (2 Side Printing)',
      ].indexOf(iopt)
      if (idx < 0) return null
      const big = TA > 11 + 1e-9 ? 1 : 0
      const base = [[5.5, 5], [6.75, 6.25], [7, 6.5], [8.5, 8]][idx][big]
      return base + (mt.startsWith('Ultra') ? 0.25 : 0)
    }
    return null
  }

  // 7. Window One Way Vision
  if (mode.isOwv && pt === 'UV Ink 1200 Dpi') {
    if (TA > 10 + 1e-9) return 6
    if (TA >= 5 - 1e-9) return 6.5
    return 7
  }

  // 8. Wall / Vehicle Cut (IQ White) / Window White (IQ White)
  if ((mode.isWall || mode.isVehicleCut || mode.isWindowWhite) && mt && pt) {
    if (mt.startsWith('Coarse')) {
      if (pt === 'UV Ink 1200 Dpi') return 15.96
      if (pt === 'Epson Ink 1440 Dpi') return round5Sen(7.8 * sheetMult) // supplier 7.80 × 2.30 = 17.95
      return null
    }
    if (mt === 'IQ White Sticker Matt 80micron') {
      // Sticker Calculator: UV = Blockout White base − (1.55 − 1.20) × 2.00; Eco / Epson = supplier cost × 2.30
      if (pt === 'UV Ink 1200 Dpi') return TA > 11 + 1e-9 ? 4.3 : TA > 4 + 1e-9 ? 4.8 : 5.3
      if (!ilam) return null
      const out = ilam.startsWith('Outdoor')
      if (pt === 'Epson Ink 1440 Dpi') return round5Sen((out ? 2.65 : 2.34) * sheetMult)
      if (pt === 'Eco Solvent Ink 1440 Dpi') return round5Sen((out ? 1.79 : 1.48) * sheetMult)
    }
    if (mt === 'IQ Blockout Sticker Matt (White Back) 120micron') {
      if (pt === 'UV Ink 1200 Dpi') {
        if (TA > 11 + 1e-9) return 5
        if (TA > 4 + 1e-9) return 5.5
        return 6
      }
      if (pt === 'Epson Ink 1440 Dpi' && ilam) {
        return ilam.startsWith('Outdoor') ? 6.9 : 6.2
      }
      if (pt === 'Eco Solvent Ink 1440 Dpi' && ilam) {
        return ilam.startsWith('Outdoor') ? 4.9 : 4.2
      }
    }
    return null
  }

  // 9. Inkjet Label Sticker
  if (mode.isInkjetLabel && pt && mt && TA > 0) {
    const cap = calcSheetCapacity(wMm, hMm, usableWMm, usableHMm, gapMm).cap
    let r = 0
    if (pt === 'UV Ink with Varnish 1200 dpi') {
      r = INKR[mt] ?? 0
    } else if (pt === 'UV Ink 1200 Dpi' || pt === 'Eco Solvent Ink 1440 Dpi' || pt === 'Epson Ink 1440 Dpi') {
      const base = inkLabelBaseCost(mt, pt, ilam, iopt)
      const wIn = Math.round(sheetWMm / 25.4)
      const hIn = Math.round(sheetHMm / 25.4)
      if (base > 0 && INKW[wIn]) {
        r = (base * INKW[wIn] * hIn) / 24
      }
    }
    if (!(cap > 0 && r > 0)) return null
    const cost = Math.max(1, Math.ceil(q / cap)) * r
    const baseSell = cost * uvMult
    const highSell = cost * (uvMult + 0.5)
    const capVal = 36
    const totalPrice = Math.max(baseSell, Math.min(highSell, capVal))
    return totalPrice / TA
  }

  // 10. Digital UV Label Sticker
  if (mode.isDigitalUv && mt && f && TA > 0) {
    const cap = mode.isMixedShape ? 1 : calcSheetCapacity(wMm, hMm, usableWMm, usableHMm, gapMm).cap
    const row = UVB[mt]?.[mt.startsWith('PET Transparent') ? uvopt : '']
    if (!(cap > 0 && row)) return null
    const r = f === 'Sheet Form (Single Shape)'
      ? row[0] / 50
      : f === 'Roll Form (Single Shape)'
        ? row[1] / 50
        : f === 'Sheet Form (Mixed Shapes)'
          ? row[2] / 50
          : 0
    if (!(r > 0)) return null
    const sheets = Math.max(50, mode.isMixedShape ? q : Math.ceil(q / cap))
    return (sheets * r * uvMult) / TA
  }

  // 11. Standard Mirrorkote
  if (mode.isMirrorkote && TA > 0) {
    const gap = mkDieCut ? 5 : 1
    const cap = calcSheetCapacity(wMm, hMm, 314.2, 466.6, gap).cap
    if (!(cap > 0)) return null
    const perSheet = 5 + (mkLaminate === 'none' ? 0 : 0.7) + (mkDieCut ? 0.5 : 0)
    return (Math.ceil(q / cap) * perSheet * mkMult) / TA
  }

  return null
}

export function getStickerMaterialNote(mode: StickerMode, printType: string, material: string): string {
  if (mode.isOwv) {
    return `Ready in 2-3 working days. See through from inside, image shows from outside. Stick from outside window. ${OWV_NOTE}`
  }
  if (mode.isFloor) {
    const days = mode.sub === 'Straight Cut' ? '2-3' : '5-7'
    const base = FLOOR_NOTES[material] ?? ''
    if (mode.isFstd) {
      return `Ready in ${days} working days. ${base}${
        mode.sub === 'Kiss-Cut Singles'
          ? 'Stickers are arranged edge to edge inside the selected standard sheet size and supplied as individual pieces. Keep a 10mm margin from the sheet edge, and keep text and logos 5mm inside each sticker edge.'
          : 'Stickers are placed edge to edge inside the selected standard sheet size and cut to size. Keep a 10mm margin from the sheet edge, and keep text and logos 5mm inside each sticker edge.'
      }`
    }
    return `Ready in ${days} working days. ${base}Roll 4ft (50in), maximum print width 48in. Minimum size 12in. Sizes above 12in are rounded up to 18, 24, 30, 36, 42 and 48in, and above 48in in steps of 6in. Bigger sizes are printed in panels and joined. No lamination available.`
  }
  if (mode.isRoadtax && material) {
    return `Ready in 2-3 working days. Clear roadtax sticker (transparent) printed with UV white ink, ${
      mode.sub === 'Kiss-Cut Singles'
        ? 'half-cut (kiss-cut) on a backing sheet, supplied as individual pieces. '
        : 'one piece per cut. '
    }Stickers are arranged on the selected standard sheet (print zone 33in on a 36in roll). Keep a 10mm margin from the sheet edge and 2mm spacing between stickers, extend the artwork 5mm bleed, and keep text and logos 5mm inside each sticker edge. Stick from inside the window. Please send the file in Ai CS6.`
  }
  if (mode.isVehicleDieCut && material) {
    const days = printType === 'UV Ink 1200 Dpi' ? '2-3' : '5-7'
    const intro = (VEHICLE_NOTES[material] ?? '').split(' Roll widths')[0]
    const lamReq = printType === 'Epson Ink 1440 Dpi'
      ? (material.startsWith('Polymeric') ? ' Super Clear Gloss lamination is required.' : ' Outdoor lamination is required.')
      : ''
    return `Ready in ${days} working days. ${intro} Stickers are die cut${mode.isTransferTape ? ' and supplied with transfer tape' : ''} on the selected standard sheet. Keep a 10mm margin from the sheet edge and 2mm spacing between stickers, extend the artwork 5mm bleed, and keep text and logos 5mm inside each sticker edge.${lamReq}`
  }
  if (mode.isVehicleCut && material) {
    const days = printType === 'UV Ink 1200 Dpi' ? '2-3' : '5-7'
    const panelNote = printType === 'UV Ink 1200 Dpi' && material.startsWith('IQ') ? ' Bigger sizes are printed in panels and joined.' : ''
    const lamReq = printType === 'Epson Ink 1440 Dpi'
      ? (material.startsWith('Polymeric') ? ' Super Clear Gloss lamination is required.' : ' Outdoor lamination is required.')
      : ''
    return `Ready in ${days} working days. ${VEHICLE_NOTES[material] ?? ''}${panelNote}${lamReq}`
  }
  if (mode.isFrosted && material) {
    return `Ready in 2-3 working days. Frosted vinyl 120micron. Roll width 50in, maximum print width 48in, the shorter side must be 48in or less. Minimum order 4 sqft per size, minimum size 6in. Sizes above 6in are rounded up to 12, 18, 24, 30, 36, 42 and 48in. ${printType === 'UV Ink 1200 Dpi' ? '' : 'No print, frosted film only.'}`
  }
  if (mode.isClear && material) {
    const days = printType === 'UV Ink 1200 Dpi' ? '2-3' : '5-7'
    return `Ready in ${days} working days. ${CLEAR_NOTES[material] ?? ''}${CLEAR_RULE}${printType === 'UV Ink 1200 Dpi' ? ' Bigger sizes are printed in panels and joined.' : ''}`
  }
  if (mode.isWindowWhite && material) {
    const days = printType === 'UV Ink 1200 Dpi' ? '2-3' : '5-7'
    if (printType === 'UV Ink 1200 Dpi') {
      return `Ready in ${days} working days. Roll width 50in, maximum print width 48in, the shorter side must be 48in or less. Minimum order 4 sqft per size, minimum size 6in. Sizes above 6in are rounded up to 12, 18, 24, 30, 36, 42 and 48in.`
    }
    return `Ready in ${days} working days. ${VEHICLE_NOTES[material] ?? ''} Lamination is required.`
  }
  if (mode.isWall && material) {
    const days = material.startsWith('Coarse') ? '5-6' : printType === 'UV Ink 1200 Dpi' ? '2-3' : '5-7'
    const base = WALL_NOTES[material] ?? ''
    const rule = material.startsWith('IQ') && printType === 'UV Ink 1200 Dpi'
      ? base.replace('Roll widths 25, 36, 42, 50, 54 and 60in. Minimum order 5 sqft', 'Roll widths 50in and 79in. Bigger sizes are printed in panels and joined. Minimum order 4 sqft')
      : base
    return `Ready in ${days} working days. ${rule}`
  }
  return ''
}

export function getStickerSubDesc(mode: StickerMode): string {
  if (mode.isMirrorkote) return 'Ready in 1-2 days. Minimum order 1 pc.'
  if (mode.isDigitalUv) return 'Ready in 5-7 working days. For larger quantity orders.'
  if (mode.isInkjetLabel) return 'Ready in 5-7 working days.'
  if (mode.isFloor && mode.sub) return `Ready in ${mode.sub === 'Straight Cut' ? '2-3' : '5-7'} working days.`
  return ''
}
