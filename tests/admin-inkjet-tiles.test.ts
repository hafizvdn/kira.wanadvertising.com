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
    expect(resolveInkjetConfig().rows['inkjet.ws.tarp380.agent']).toBe(0.4)
  })

  it('every key a tile edits is in the Admin catalog', () => {
    for (const t of INKJET_TILES) for (const k of tileKeys(t)) expect(ADMIN_CATALOG_BY_ID.has(k), k).toBe(true)
  })
})
