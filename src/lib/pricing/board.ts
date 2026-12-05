import { toInches, type Unit } from '../units'

export const BOARD_W = 48
export const BOARD_H = 96
export const BOARD_SQFT = 32

export const BOARD_MATERIALS = ['Acrylic', 'High Impact', 'PVC Board', 'ACP (Aluminium Composite)'] as const
export const BOARD_THICKNESS = [2, 3, 4, 5, 6, 7, 8, 9, 10] as const
export const BOARD_FINISHES = {
  plain: 'Plain Board',
  uv: 'UV Printed Sticker',
  reverse: 'Reverse UV Print',
  plotting: 'Plotting Sticker',
} as const
export const BOARD_CUTS = { none: 'No Cutting', size: 'Cut to Size', shape: 'Cut to Shape' } as const
export type BoardMaterial = (typeof BOARD_MATERIALS)[number]
export type BoardFinish = keyof typeof BOARD_FINISHES
export type BoardCut = keyof typeof BOARD_CUTS
export type BoardRotation = 'auto' | 'normal' | 'rotated'

/** Finishes available for a material (Reverse UV is acrylic-only, as in v1.4). */
export const finishesFor = (material: BoardMaterial): BoardFinish[] =>
  material === 'Acrylic' ? ['plain', 'uv', 'reverse', 'plotting'] : ['plain', 'uv', 'plotting']

export interface BoardInput {
  width: number
  height: number
  unit: Unit
  qty: number
  gapIn: number
  rotation: BoardRotation
  finish: BoardFinish
  cut: BoardCut
  boardRate: number | null // RM / sqft
  uvRate: number | null // RM / sqft, added when finish = uv
}

export interface Placement { x: number; y: number; w: number; h: number }
export interface SheetLayout { pieces: number; usedW: number; usedH: number; usedArea: number }

export interface BoardResult {
  valid: boolean
  fits: boolean
  pieceW: number
  pieceH: number
  areaEach: number
  areaTotal: number
  billable: number // max(1, areaTotal)
  minApplied: boolean
  perBoard: number
  boards: number
  mode: 'normal' | 'rotated' | null
  a: number // piece width on board
  b: number // piece height on board
  cols: number
  usage: number // %
  rate: number | null
  priced: boolean
  pendingReason: string | null
  total: number
  perPiece: number
}

const count = (space: number, size: number, gap: number) => Math.max(0, Math.floor((space + gap + 1e-9) / (size + gap)))

function capacity(a: number, b: number, g: number) {
  const rows = count(BOARD_H, b, g), cols = count(BOARD_W, a, g)
  return { n: rows * cols, cols }
}

export function calcBoard(i: BoardInput): BoardResult {
  const w = toInches(i.width, i.unit), h = toInches(i.height, i.unit), q = i.qty, g = i.gapIn
  const valid = w >= 0.01 && h >= 0.01 && Number.isFinite(w * h) && Number.isSafeInteger(q) && q > 0 && g >= 0 && Number.isFinite(g)

  // Auto picks whichever orientation fits more pieces per board (normal wins ties).
  let mode: 'normal' | 'rotated' | null = null, n = 0, cols = 0
  if (valid) {
    const modes: ('normal' | 'rotated')[] = i.rotation === 'auto' ? ['normal', 'rotated'] : [i.rotation]
    for (const m of modes) {
      const c = m === 'normal' ? capacity(w, h, g) : capacity(h, w, g)
      if (c.n > n) { n = c.n; cols = c.cols; mode = m }
    }
  }
  const a = mode === 'rotated' ? h : w, b = mode === 'rotated' ? w : h
  const fits = valid && n > 0
  const boards = fits ? Math.ceil(q / n) : 0
  const areaEach = valid ? (w * h) / 144 : 0
  const areaTotal = areaEach * (valid ? q : 0)
  const billable = Math.max(1, areaTotal)

  let pendingReason: string | null = null
  if (i.cut !== 'none') pendingReason = BOARD_CUTS[i.cut] + ' pricing pending'
  else if (i.finish === 'reverse') pendingReason = 'Reverse UV Print pricing pending'
  else if (i.finish === 'plotting') pendingReason = 'Plotting Sticker pricing pending'
  else if (i.boardRate === null || !Number.isFinite(i.boardRate) || i.boardRate < 0) pendingReason = 'Enter the board rate'
  else if (i.finish === 'uv' && (i.uvRate === null || !Number.isFinite(i.uvRate) || i.uvRate < 0)) pendingReason = 'Enter the UV sticker rate'

  const rate = pendingReason ? null : (i.boardRate as number) + (i.finish === 'uv' ? (i.uvRate as number) : 0)
  const priced = fits && rate !== null
  const total = priced ? billable * (rate as number) : 0
  return {
    valid, fits, pieceW: w, pieceH: h, areaEach, areaTotal, billable,
    minApplied: fits && areaTotal < 1,
    perBoard: n, boards, mode, a, b, cols,
    usage: fits ? (areaTotal / (boards * BOARD_SQFT)) * 100 : 0,
    rate, priced, pendingReason, total, perPiece: priced ? total / q : 0,
  }
}

/** Layout of `pieces` on one board, given the result's orientation and columns. */
export function sheetLayout(r: BoardResult, pieces: number, gap: number): SheetLayout {
  if (!pieces || !r.perBoard) return { pieces: 0, usedW: 0, usedH: 0, usedArea: 0 }
  const usedW = Math.min(pieces, r.cols) * (r.a + gap) - gap
  const usedH = Math.ceil(pieces / r.cols) * (r.b + gap) - gap
  return { pieces, usedW, usedH, usedArea: (usedW * usedH) / 144 }
}

export function placements(r: BoardResult, pieces: number, gap: number, limit = 3500): Placement[] {
  const out: Placement[] = []
  for (let k = 0; k < Math.min(pieces, limit); k++)
    out.push({ x: (k % r.cols) * (r.a + gap), y: Math.floor(k / r.cols) * (r.b + gap), w: r.a, h: r.b })
  return out
}

/** Pieces on each board: full boards then the remainder. */
export function piecesPerBoard(r: BoardResult, qty: number): number[] {
  if (!r.fits) return []
  return Array.from({ length: r.boards }, (_, k) => Math.min(r.perBoard, qty - k * r.perBoard))
}
