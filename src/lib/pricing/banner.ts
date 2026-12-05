import { toInches, type Unit } from '../units'

export const BANNER_MATERIALS = ['Tarpaulin', 'Bunting', 'Mesh Banner'] as const
export const BANNER_FINISHES = ['No Finishing', 'Eyelet', 'Rope', 'Pole Pocket'] as const
export type BannerMaterial = (typeof BANNER_MATERIALS)[number]
export type BannerFinish = (typeof BANNER_FINISHES)[number]

export interface BannerInput {
  width: number
  height: number
  unit: Unit
  qty: number
  rate: number | null // RM / sqft
  minimum: number // RM per piece, before finishing
  finishing: number // RM per piece
}

export interface BannerResult {
  valid: boolean
  priced: boolean
  areaEach: number
  areaTotal: number
  minApplied: boolean
  pricePerPiece: number
  total: number
}

/** v1.4: price/pc = max(area × rate, minimum) + finishing; total = price/pc × qty. */
export function calcBanner(i: BannerInput): BannerResult {
  const nums = [i.width, i.height, i.qty, i.minimum, i.finishing]
  const valid =
    nums.every(Number.isFinite) && i.width > 0 && i.height > 0 && Number.isInteger(i.qty) && i.qty >= 1 && i.minimum >= 0 && i.finishing >= 0
  const w = toInches(i.width, i.unit), h = toInches(i.height, i.unit)
  const areaEach = valid ? (w * h) / 144 : 0
  const priced = valid && i.rate !== null && Number.isFinite(i.rate) && i.rate >= 0
  const base = priced ? areaEach * (i.rate as number) : 0
  const pricePerPiece = priced ? Math.max(base, i.minimum) + i.finishing : 0
  return {
    valid,
    priced,
    areaEach,
    areaTotal: areaEach * (valid ? i.qty : 0),
    minApplied: priced && i.minimum > base,
    pricePerPiece,
    total: pricePerPiece * (valid ? i.qty : 0),
  }
}
