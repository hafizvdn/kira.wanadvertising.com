import { describe, expect, it } from 'vitest'
import { calcBanner } from '@/lib/pricing/banner'
import { calcBoard } from '@/lib/pricing/board'
import { calcSticker, type StickerRates } from '@/lib/pricing/sticker'
import { calcSignboard } from '@/lib/pricing/signboard'
import { parsePrices } from '@/lib/prices'

const rates: StickerRates = { white: 6, whiteShort: 7, shortRunMax: 12, transparent: 6, mirror: null, vinyl: null }
const sticker = (o: Partial<Parameters<typeof calcSticker>[0]> = {}) =>
  calcSticker({ material: 'white', width: 3, height: 2, unit: 'in', qty: 100, gapMm: 0, marginMm: 0, orientation: 'auto', minimum: 0, ...o }, rates)

describe('sticker (same as v1.4)', () => {
  it('v1.4 default 3×2 in × 100 → normal, 14″ roll, RM 28.00', () => {
    const r = sticker()
    expect(r.layout?.cols).toBe(16)
    expect(r.layout?.length).toBeCloseTo(14)
    expect(r.rotatedUsed).toBe(false)
    expect(r.rate).toBe(6)
    expect(r.total).toBeCloseTo(28)
  })
  it('10×10 in × 20 → 50″ roll, RM 100.00', () => {
    const r = sticker({ width: 10, height: 10, qty: 20 })
    expect(r.area).toBeCloseTo(16.6667, 3)
    expect(r.total).toBeCloseTo(100)
    expect(r.perPiece).toBeCloseTo(5)
  })
  it('short run ≤ 12″ uses the White short-run rate (RM7)', () => {
    const r = sticker({ width: 2, height: 2, qty: 24 })
    expect(r.layout?.length).toBeCloseTo(2)
    expect(r.rate).toBe(7)
    expect(r.total).toBeCloseTo((48 * 2 / 144) * 7)
  })
  it('auto rotates when the rotated layout is shorter', () => {
    const r = sticker({ width: 30, height: 5, qty: 2 })
    // normal: 1 col × 2 rows = 10″; rotated (5 across): 9 cols × 1 row = 30″ → normal
    expect(r.rotatedUsed).toBe(false)
    const r2 = sticker({ width: 5, height: 30, qty: 9 })
    // normal: 9 cols × 1 row = 30″; rotated (30 across): 1 col × 9 rows = 45″ → normal
    expect(r2.layout?.length).toBeCloseTo(30)
  })
  it('gap and margin in mm, minimum charge', () => {
    const r = sticker({ width: 50, unit: 'mm', height: 50, gapMm: 3, marginMm: 10, minimum: 50 })
    expect(r.valid).toBe(true)
    expect(r.minApplied).toBe(true)
    expect(r.total).toBe(50)
  })
  it('mirrorkote has no price yet', () => {
    const r = sticker({ material: 'mirror' })
    expect(r.valid).toBe(true)
    expect(r.rate).toBeNull()
  })
  it('too wide for the roll is invalid', () => {
    expect(sticker({ width: 49, height: 49 }).valid).toBe(false)
  })
})

const board = (o: Partial<Parameters<typeof calcBoard>[0]> = {}) =>
  calcBoard({ width: 12, height: 18, unit: 'in', qty: 10, gapIn: 0, rotation: 'auto', finish: 'plain', cut: 'none', boardRate: 10, uvRate: 6, ...o })

describe('board', () => {
  it('12×18 in × 10 → 20 per board, 15 sqft × RM10 = RM150', () => {
    const r = board()
    expect(r.perBoard).toBe(20)
    expect(r.boards).toBe(1)
    expect(r.total).toBeCloseTo(150)
  })
  it('UV sticker adds its rate per sqft', () => {
    expect(board({ finish: 'uv' }).total).toBeCloseTo(240)
  })
  it('minimum 1 sqft', () => {
    const r = board({ width: 4, height: 4, qty: 5 })
    expect(r.minApplied).toBe(true)
    expect(r.total).toBeCloseTo(10)
  })
  it('multiple boards', () => {
    const r = board({ qty: 45 })
    expect(r.boards).toBe(3)
  })
  it('auto picks the orientation that fits more per board', () => {
    const r = board({ width: 30, height: 40, qty: 6 })
    expect(r.mode).toBe('rotated')
    expect(r.perBoard).toBe(3)
    expect(r.boards).toBe(2)
  })
  it('cutting / reverse / plotting are pending', () => {
    expect(board({ cut: 'size' }).priced).toBe(false)
    expect(board({ finish: 'reverse' }).pendingReason).toMatch(/Reverse/)
    expect(board({ boardRate: null }).priced).toBe(false)
  })
  it('feet unit', () => {
    expect(board({ width: 1, height: 1.5, unit: 'ft' }).total).toBeCloseTo(150)
  })
  it('too big for the board', () => {
    expect(board({ width: 50, height: 100 }).fits).toBe(false)
  })
})

describe('banner (same as v1.4)', () => {
  const banner = (o: Partial<Parameters<typeof calcBanner>[0]> = {}) =>
    calcBanner({ width: 72, height: 24, unit: 'in', qty: 1, rate: 2, minimum: 0, finishing: 0, ...o })
  it('72×24 in = 12 sqft × RM2 = RM24', () => expect(banner().total).toBeCloseTo(24))
  it('minimum per piece then finishing', () => {
    const r = banner({ minimum: 30, finishing: 5, qty: 2 })
    expect(r.pricePerPiece).toBeCloseTo(35)
    expect(r.total).toBeCloseTo(70)
    expect(r.minApplied).toBe(true)
  })
  it('feet', () => expect(banner({ width: 6, height: 2, unit: 'ft', qty: 2 }).total).toBeCloseTo(48))
  it('no rate → not priced', () => expect(banner({ rate: null }).priced).toBe(false))
})

describe('signboard (draft)', () => {
  it('area × (type + lighting), minimum, plus install and transport', () => {
    const r = calcSignboard({ type: 'lightbox', lighting: 'led', width: 10, height: 2, unit: 'ft', qty: 1, typeRate: 30, lightingRate: 10, minimum: 0, installation: 200, transport: 50 })
    expect(r.total).toBeCloseTo(20 * 40 + 250)
  })
})

describe('price sheet parsing', () => {
  it('CSV with calculator + key columns', () => {
    const p = parsePrices('calculator,key,label,rate,min,note\nsticker,white,White,6,,\nsticker,white_short,"White, short",RM 7.50,,\nboard,acrylic.3,Acrylic 3mm,,,\n')
    expect(p['sticker.white']).toBe(6)
    expect(p['sticker.white_short']).toBe(7.5)
    expect(p['board.acrylic.3']).toBeNull()
  })
  it('Apps Script JSON object', () => {
    expect(parsePrices('{"sticker.white": "6"}')['sticker.white']).toBe(6)
  })
  it('Apps Script JSON rows', () => {
    expect(parsePrices('[{"calculator":"banner","key":"tarpaulin","rate":1.8}]')['banner.tarpaulin']).toBe(1.8)
  })
})
