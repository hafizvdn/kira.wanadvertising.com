import { toInches, type Unit } from '../units'

export const SIGNBOARD_TYPES = {
  standard: 'Standard Signboard',
  lightboard: 'Lightboard',
  road: 'Road Signs',
  boxup: '2D Box Up LED',
} as const
export type SignboardType = keyof typeof SIGNBOARD_TYPES

export const STANDARD_BASES = {
  direct: 'Direct Wall Mount',
  acp: 'ACP Board',
  metal: 'Metal Sheet',
  acrylic: 'Acrylic Board',
  pvc: 'PVC Foam Board',
  tarpaulin: 'Tarpaulin',
  polycarbonate: 'Polycarbonate',
} as const

export const LIGHTBOARD_BASES = {
  poly_lightbox: 'Polycarbonate (Lightbox) 6mm',
} as const

export const ALL_SIGNBOARD_BASES = { ...STANDARD_BASES, ...LIGHTBOARD_BASES } as const
export type StandardBase = keyof typeof STANDARD_BASES
export type SignboardBase = keyof typeof ALL_SIGNBOARD_BASES

export const STANDARD_FINISHES = {
  plain: 'Plain Board',
  uv: 'UV Printed',
  spray: 'Spray Painted',
  vinyl: 'Colored Vinyl',
} as const

export const LIGHTBOARD_FINISHES = {
  plain: 'Plain Board',
  uv1200: 'UV Printed 1200dpi',
  vinyl: 'Colored Vinyl',
} as const

export const ALL_BOARD_FINISHES = { ...STANDARD_FINISHES, ...LIGHTBOARD_FINISHES } as const
export type StandardFinish = keyof typeof STANDARD_FINISHES
export type LightboardFinish = keyof typeof LIGHTBOARD_FINISHES
export type BoardFinish = keyof typeof ALL_BOARD_FINISHES

export const CONTENT_TYPES = {
  uv: 'UV Printed',
  pvc2d: '2D PVC Board',
} as const
export type ContentType = keyof typeof CONTENT_TYPES

export const STEEL_FRAME_SIZES = ['1', '1.5', '2'] as const
export type SteelFrameSize = (typeof STEEL_FRAME_SIZES)[number]

export const BOX_DEPTHS = [3, 4, 5, 6, 8, 10, 12] as const
export type BoxDepth = (typeof BOX_DEPTHS)[number]

export const DEFAULT_LIGHTBOX_UV_RATE = 30

export interface SignboardFieldState {
  isLightboard: boolean
  direct: boolean
  bases: Record<string, string>
  finishes: Record<string, string>
  showFinish: boolean
  showSteelFrame: boolean
  showContent: boolean
  forcePvc2d: boolean
}

/** Shared source of truth for which options/fields are visible & active for a given signboard type + base. */
export function signboardOptions(type: SignboardType, base: SignboardBase): SignboardFieldState {
  const isLightboard = type === 'lightboard'
  const direct = !isLightboard && base === 'direct'
  return {
    isLightboard,
    direct,
    bases: isLightboard ? LIGHTBOARD_BASES : STANDARD_BASES,
    finishes: isLightboard ? LIGHTBOARD_FINISHES : STANDARD_FINISHES,
    showFinish: !direct,
    showSteelFrame: (type === 'standard' || type === 'road') && !direct,
    showContent: !isLightboard,
    forcePvc2d: direct,
  }
}

export interface SignboardInput {
  type: SignboardType
  base: SignboardBase
  finish: BoardFinish
  width: number
  height: number
  unit: Unit
  qty: number
  materialRate: number | null
  packageRate?: number | null
  frame: number
  finishing: number
  lighting: number
  installation: number
  minimum: number
}

export interface SignboardResult {
  valid: boolean
  priced: boolean
  pendingReason: string | null
  areaEach: number
  areaTotal: number
  unitPrice: number
  total: number
  minApplied: boolean
  packageUV: boolean
  direct: boolean
  hasSteelFrame: boolean
}

export function calcSignboard(i: SignboardInput): SignboardResult {
  const opts = signboardOptions(i.type, i.base)
  const packageUV = opts.isLightboard && i.finish === 'uv1200'
  const w = toInches(i.width, i.unit)
  const h = toInches(i.height, i.unit)
  const valid =
    [w, h, i.frame, i.finishing, i.lighting, i.installation, i.minimum].every(Number.isFinite) &&
    w > 0 &&
    h > 0 &&
    Number.isInteger(i.qty) &&
    i.qty >= 1 &&
    i.frame >= 0 &&
    i.finishing >= 0 &&
    i.lighting >= 0 &&
    i.installation >= 0 &&
    i.minimum >= 0

  const pkgRate = i.packageRate === undefined ? DEFAULT_LIGHTBOX_UV_RATE : i.packageRate
  let pendingReason: string | null = null
  if (packageUV) {
    if (pkgRate === null || !Number.isFinite(pkgRate) || pkgRate < 0) pendingReason = 'Enter package rate'
  } else if (!opts.direct) {
    if (i.materialRate === null || !Number.isFinite(i.materialRate) || i.materialRate < 0) pendingReason = 'Enter material rate'
  }

  const priced = valid && !pendingReason
  const areaEach = valid ? (w * h) / 144 : 0
  const areaTotal = areaEach * (valid ? i.qty : 0)

  const rawUnit = priced
    ? packageUV
      ? areaEach * (pkgRate as number) + i.finishing
      : (opts.direct ? 0 : areaEach * (i.materialRate as number) + i.frame) + i.finishing + i.lighting
    : 0

  const unitPrice = priced ? Math.max(i.minimum, rawUnit) : 0
  const minApplied = priced && i.minimum > rawUnit
  const total = priced ? unitPrice * i.qty + i.installation : 0

  return {
    valid,
    priced,
    pendingReason,
    areaEach,
    areaTotal,
    unitPrice,
    total,
    minApplied,
    packageUV,
    direct: opts.direct,
    hasSteelFrame: opts.showSteelFrame,
  }
}
