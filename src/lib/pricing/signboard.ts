import { toInches, type Unit } from '../units'

/**
 * Signboard: DRAFT model — pricing rules not confirmed yet.
 * Price = max(area × type rate (+ lighting rate), minimum) + installation + transport.
 */
export const SIGNBOARD_TYPES = {
  lightbox: 'Lightbox (1-side)',
  lightbox2: 'Lightbox (2-side)',
  boxup: '3D Box-up Letters',
  acp: 'ACP Signboard + Frame',
  plain: 'Flat Signboard (no frame)',
} as const
export type SignboardType = keyof typeof SIGNBOARD_TYPES

export const LIGHTING = { none: 'No lighting', led: 'LED module', spot: 'Spotlight' } as const
export type Lighting = keyof typeof LIGHTING

export interface SignboardInput {
  type: SignboardType
  lighting: Lighting
  width: number
  height: number
  unit: Unit
  qty: number
  typeRate: number | null
  lightingRate: number | null
  minimum: number
  installation: number
  transport: number
}

export interface SignboardResult {
  valid: boolean
  priced: boolean
  areaEach: number
  areaTotal: number
  rate: number
  supply: number
  minApplied: boolean
  total: number
  perPiece: number
  pendingReason: string | null
}

export function calcSignboard(i: SignboardInput): SignboardResult {
  const w = toInches(i.width, i.unit), h = toInches(i.height, i.unit)
  const valid = [w, h, i.minimum, i.installation, i.transport].every(Number.isFinite) && w > 0 && h > 0 &&
    Number.isInteger(i.qty) && i.qty >= 1 && i.minimum >= 0 && i.installation >= 0 && i.transport >= 0
  const areaEach = valid ? (w * h) / 144 : 0
  const areaTotal = areaEach * (valid ? i.qty : 0)
  let pendingReason: string | null = null
  if (i.typeRate === null || !Number.isFinite(i.typeRate)) pendingReason = 'Enter the signboard rate'
  else if (i.lighting !== 'none' && (i.lightingRate === null || !Number.isFinite(i.lightingRate))) pendingReason = 'Enter the lighting rate'
  const priced = valid && !pendingReason
  const rate = priced ? (i.typeRate as number) + (i.lighting !== 'none' ? (i.lightingRate as number) : 0) : 0
  const raw = areaTotal * rate
  const supply = priced ? Math.max(raw, i.minimum) : 0
  const total = priced ? supply + i.installation + i.transport : 0
  return { valid, priced, areaEach, areaTotal, rate, supply, minApplied: priced && i.minimum > raw, total, perPiece: priced ? total / i.qty : 0, pendingReason }
}
