import { describe, expect, it } from 'vitest'
import { ADMIN_CATALOG_BY_ID } from '../src/lib/admin-catalog'
import { INKJET_COST_KEYS } from '../src/lib/admin-costs'
import { INKJET_TILES } from '../src/lib/admin-inkjet-tiles'
import { resolveInkjetConfig } from '../src/lib/pricing/inkjet'
import { INKJET_PRICE_ROWS, inkjetRowDefaults } from '../src/lib/pricing/inkjet-price-list'
import { tierOf } from '../src/lib/pricing/sticker-cost'

const keysOf = (r: (typeof INKJET_PRICE_ROWS)[number]) => [r.retail, r.agent, r.single].filter((k): k is string => !!k)

describe('Inkjet price list', () => {
  it('every row has a catalog item per Sheet key, and every generated key has a positive fallback', () => {
    const defaults = inkjetRowDefaults(resolveInkjetConfig())
    for (const r of INKJET_PRICE_ROWS) {
      expect(keysOf(r).length, r.id).toBeGreaterThan(0)
      for (const k of keysOf(r)) {
        expect(ADMIN_CATALOG_BY_ID.has(k), k).toBe(true)
        if (r.catalog) expect(defaults[k], k).toBeGreaterThan(0)
      }
    }
    expect(Object.keys(defaults)).toHaveLength(INKJET_PRICE_ROWS.reduce((n, r) => n + (r.fallback ? keysOf(r).length : 0), 0))
  })

  it('row ids and Sheet keys are unique', () => {
    const ids = INKJET_PRICE_ROWS.map((r) => r.id)
    const keys = INKJET_PRICE_ROWS.flatMap(keysOf)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('every tile row is a list row, with its own cost keys in the catalog', () => {
    for (const tile of INKJET_TILES) for (const tab of tile.tabs) for (const p of tab.panels) for (const g of p.groups) for (const r of g.rows) {
      expect(INKJET_PRICE_ROWS).toContain(r)
    }
    for (const k of INKJET_COST_KEYS.keys()) expect(ADMIN_CATALOG_BY_ID.get(k)?.fallbackOnly, k).toBe(true)
  })

  it('white space may be RM 0; print rows fall back from 0', () => {
    const rows = resolveInkjetConfig({ 'inkjet.ws.tarp340.retail': 0, 'inkjet.print.uv1200.tarp340.lo.retail': 0 }).rows
    expect(rows['inkjet.ws.tarp340.retail']).toBe(0)
    expect(rows['inkjet.print.uv1200.tarp340.lo.retail']).toBeGreaterThan(0)
  })

  it('area tier: up to 4, over 4 to 11, over 11 sqft', () => {
    expect([4, 4.01, 11, 11.01].map(tierOf)).toEqual([0, 1, 1, 2])
  })
})
