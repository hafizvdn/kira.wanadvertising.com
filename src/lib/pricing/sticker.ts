import { toInches, type Unit } from '../units'

export const ROLL_WIDTH = 50 // inches
export const PRINT_WIDTH = 48 // printable inches

export const STICKER_MATERIALS = {
  white: 'White Sticker (UV)',
  transparent: 'Transparent Sticker',
  mirror: 'Mirrorkote Sticker',
  vinyl: 'Vinyl Sticker',
} as const
export type StickerMaterial = keyof typeof STICKER_MATERIALS
export type Orientation = 'auto' | 'normal' | 'rotate'

export interface StickerRates {
  white: number | null
  whiteShort: number | null // used when roll length ≤ shortRunMax
  shortRunMax: number // inches
  transparent: number | null
  mirror: number | null
  vinyl: number | null
}

export interface StickerInput {
  material: StickerMaterial
  width: number
  height: number
  unit: Unit
  qty: number
  gapMm: number
  marginMm: number
  orientation: Orientation
  minimum: number
  rateOverride?: number | null
}

export interface RollLayout {
  a: number // piece width across the roll (in)
  b: number // piece length along the roll (in)
  cols: number
  rows: number
  length: number // roll length used (in), Infinity if it doesn't fit
}

export interface StickerResult {
  valid: boolean
  layout: RollLayout | null
  normal: RollLayout
  rotated: RollLayout
  rotatedUsed: boolean
  rate: number | null
  area: number // billed sqft (48″ × length)
  utilization: number // %
  total: number
  perPiece: number
  minApplied: boolean
  gapIn: number
}

export function rollLayout(a: number, b: number, qty: number, gap: number, margin: number): RollLayout {
  const cols = Math.floor((PRINT_WIDTH - 2 * margin + gap) / (a + gap) + 1e-9)
  const rows = cols > 0 ? Math.ceil(qty / cols) : 0
  return { a, b, cols, rows, length: rows ? rows * b + (rows - 1) * gap : Infinity }
}

/** Sticker rate per v1.4: White = short-run rate if length ≤ 12″, otherwise normal. */
export function stickerRate(material: StickerMaterial, length: number, r: StickerRates): number | null {
  if (material === 'white') return length <= r.shortRunMax + 1e-9 ? r.whiteShort ?? r.white : r.white
  return r[material]
}

export function calcSticker(i: StickerInput, rates: StickerRates): StickerResult {
  const w = toInches(i.width, i.unit), h = toInches(i.height, i.unit)
  const g = i.gapMm / 25.4, m = i.marginMm / 25.4
  const normal = rollLayout(w, h, i.qty, g, m)
  const rotated = rollLayout(h, w, i.qty, g, m)
  const rotatedUsed = i.orientation === 'rotate' || (i.orientation === 'auto' && rotated.length < normal.length)
  const b = rotatedUsed ? rotated : normal
  const valid =
    [w, h, i.qty, g, m, i.minimum].every(Number.isFinite) &&
    w > 0 && h > 0 && Number.isSafeInteger(i.qty) && i.qty > 0 && g >= 0 && m >= 0 && i.minimum >= 0 &&
    b.cols > 0 && Number.isFinite(b.length) && b.length > 0
  const empty = { valid, layout: null, normal, rotated, rotatedUsed, rate: null, area: 0, utilization: 0, total: 0, perPiece: 0, minApplied: false, gapIn: g }
  if (!valid) return { ...empty, valid: false }
  const override = i.rateOverride
  const rate = override !== undefined && override !== null && Number.isFinite(override) ? override : stickerRate(i.material, b.length, rates)
  const area = (PRINT_WIDTH * b.length) / 144
  const utilization = ((w * h * i.qty) / (area * 144)) * 100
  if (rate === null) return { ...empty, layout: b, area, utilization }
  const raw = area * rate
  const total = Math.max(raw, i.minimum)
  return { ...empty, layout: b, rate, area, utilization, total, perPiece: total / i.qty, minApplied: i.minimum > raw }
}
