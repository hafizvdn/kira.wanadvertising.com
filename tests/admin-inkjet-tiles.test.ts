import { describe, expect, it } from 'vitest'
import { INKJET_TILES, tileKeys } from '../src/lib/admin-inkjet-tiles'
import { ADMIN_CATALOG_BY_ID } from '../src/lib/admin-catalog'
import { inkjetRateOf, resolveInkjetConfig } from '../src/lib/pricing/inkjet'

describe('per-row Inkjet prices (client Admin layout)', () => {
  it('has the 58 client print rows (116 Retail + Agent keys) with the old formula values', () => {
    const keys = Object.keys(resolveInkjetConfig().rows).filter((k) => k.startsWith('inkjet.print.'))
    expect(keys).toHaveLength(116)
    // seed rows
    expect(inkjetRateOf('Agent', 'Epson Ink 1440 Dpi', 'Synthetic Paper 210micron', 5)).toBe(5.7)
    expect(inkjetRateOf('Agent', 'UV Ink 1200 Dpi', 'Canvas 400micron', 20)).toBe(6.5)
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Mesh Vinyl 380gsm', 20)).toBe(2.3)
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Synthetic Paper 180micron', 20)).toBeNull()
  })

  it('a per-row Sheet value beats the formula, only for that row', () => {
    const prices = { 'inkjet.print.uv1200.tarp340.hi.retail': 3.8 }
    expect(inkjetRateOf('Retail', 'UV Ink 1200 Dpi', 'Tarpaulin 340gsm', 20, prices)).toBe(3.8)
    expect(inkjetRateOf('Agent', 'UV Ink 1200 Dpi', 'Tarpaulin 340gsm', 20, prices)).toBe(3)
    expect(inkjetRateOf('Retail', 'UV Ink 1200 Dpi', 'Tarpaulin 340gsm', 5, prices)).toBe(3.9)
  })

  it('empty per-row prices follow the legacy formula keys; 0 is ignored except for white space', () => {
    const prices = { 'inkjet.rate.uv1200.hi': 3.6, 'inkjet.print.uv1200.tarp380.hi.retail': 0, 'inkjet.ws.tarp340.retail': 0 }
    expect(inkjetRateOf('Retail', 'UV Ink 1200 Dpi', 'Tarpaulin 380gsm', 20, prices)).toBe(4)
    expect(resolveInkjetConfig(prices).rows['inkjet.ws.tarp340.retail']).toBe(0)
    expect(resolveInkjetConfig().rows['inkjet.ws.tarp380.agent']).toBe(0.5) // Along's database
  })

  it('every key a tile edits is in the Admin catalog', () => {
    for (const t of INKJET_TILES) for (const k of tileKeys(t)) expect(ADMIN_CATALOG_BY_ID.has(k), k).toBe(true)
  })
})

import { INKJET_COST_KEYS, marginOf, marginTone, totalCost } from '../src/lib/admin-costs'

describe('Admin cost columns (staff only)', () => {
  it("prefills costs from Along's database", () => {
    expect(INKJET_COST_KEYS.get('inkjet.print.uv1200.tarp340.lo.cost.material')).toBe(0.1432)
    expect(INKJET_COST_KEYS.get('inkjet.print.uv1200.tarp340.lo.cost.transport')).toBe(0.0143)
    expect(INKJET_COST_KEYS.get('inkjet.print.solvent720.tarp510.hi.cost.supplier')).toBe(0.82)
    expect(INKJET_COST_KEYS.get('inkjet.magnetic.uv.t1.retail.cost.material')).toBeUndefined()
    expect(INKJET_COST_KEYS.get('inkjet.magnetic.uv.t1.cost.material')).toBe(1.1819)
    expect(INKJET_COST_KEYS.get('inkjet.fabric.pongee.cut.cost.material')).toBe(4)
    expect(INKJET_COST_KEYS.has('inkjet.ws.billboard_factor.cost.material')).toBe(false)
    for (const k of INKJET_COST_KEYS.keys()) expect(ADMIN_CATALOG_BY_ID.has(k), k).toBe(true)
  })

  it('works out total, margin and colour like the client', () => {
    expect(totalCost([null, 0.15, undefined, 0.015])).toBeCloseTo(0.165)
    expect(totalCost([null, null])).toBeNull()
    expect(marginOf(3.9, 2)).toBeCloseTo(0.487, 3)
    expect(marginOf(3.9, null)).toBeNull()
    expect([0.3, 0.29, 0.09].map(marginTone)).toEqual(['good', 'warn', 'bad'])
  })
})

import { priceForMargin } from '../src/lib/admin-costs'

describe('Typing a margin % sets the price (client Admin)', () => {
  it('price = cost / (1 - margin), under RM 1 to 3 decimals else 2', () => {
    expect(priceForMargin(0.16, 40)).toBe(0.267)
    expect(priceForMargin(1.2, 40)).toBe(2)
    expect(priceForMargin(0.82, 70)).toBe(2.73)
    expect(marginOf(priceForMargin(2.35, 30)!, 2.35)).toBeCloseTo(0.3, 2)
  })
  it('refuses no cost, 100% or more, and negatives', () => {
    expect(priceForMargin(0, 40)).toBeNull()
    expect(priceForMargin(1, 100)).toBeNull()
    expect(priceForMargin(1, -5)).toBeNull()
    expect(priceForMargin(1, NaN)).toBeNull()
  })
})
