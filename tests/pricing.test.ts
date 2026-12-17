import { describe, expect, it } from 'vitest'
import { calcBanner } from '@/lib/pricing/banner'
import { calcBoard } from '@/lib/pricing/board'
import { parsePrices } from '@/lib/prices'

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
