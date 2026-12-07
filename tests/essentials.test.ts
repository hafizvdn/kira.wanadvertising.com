import { describe, expect, it } from 'vitest'
import {
  calcEssentials, defaultOptionsFor, ESSENTIAL_PRODUCTS, findEssentialProduct, formatEssentialSpecs,
} from '@/lib/pricing/essentials'
import { parseHash } from '@/lib/router'

describe('Business Essentials catalog & routing', () => {
  it('defines all 6 required Business Essentials products', () => {
    const ids = ESSENTIAL_PRODUCTS.map((p) => p.id)
    expect(ids).toEqual([
      'arch_file',
      'bill_book',
      'business_card',
      'envelope',
      'folder',
      'hardcover_menu',
    ])
  })

  it('finds products by id and formats bilingual specs', () => {
    const card = findEssentialProduct('business_card')!
    expect(card).not.toBeNull()
    const opts = defaultOptionsFor(card)
    expect(formatEssentialSpecs(card, opts, 'en')[0]).toContain('Card material')
    expect(formatEssentialSpecs(card, opts, 'ms')[0]).toContain('Jenis kertas')
    expect(findEssentialProduct('unknown')).toBeNull()
  })

  it('parses sub-routes for #/essentials/<product>', () => {
    expect(parseHash('#/essentials')).toEqual({ route: 'essentials', sub: null })
    expect(parseHash('#/essentials/bill_book')).toEqual({ route: 'essentials', sub: 'bill_book' })
    expect(parseHash('#/banner')).toEqual({ route: 'inkjet', sub: null })
    expect(parseHash('#/inkjet/bunting')).toEqual({ route: 'inkjet', sub: 'bunting' })
    expect(parseHash('#/unknown')).toEqual({ route: 'home', sub: null })
  })
})

describe('calcEssentials', () => {
  it('calculates qty * unitRate + addon and per-unit price', () => {
    const r = calcEssentials({ qty: 50, unitRate: 18, addon: 40, minimum: 0 })
    expect(r.valid).toBe(true)
    expect(r.priced).toBe(true)
    expect(r.total).toBe(940)
    expect(r.pricePerUnit).toBeCloseTo(18.8)
    expect(r.minApplied).toBe(false)
  })

  it('applies minimum charge when subtotal is below minimum', () => {
    const r = calcEssentials({ qty: 100, unitRate: 0.45, addon: 0, minimum: 120 })
    expect(r.priced).toBe(true)
    expect(r.subtotal).toBeCloseTo(45)
    expect(r.total).toBe(120)
    expect(r.pricePerUnit).toBeCloseTo(1.2)
    expect(r.minApplied).toBe(true)
  })

  it('returns unpriced when unitRate is null and invalid for non-integer qty', () => {
    expect(calcEssentials({ qty: 10, unitRate: null, addon: 0, minimum: 0 })).toMatchObject({ valid: true, priced: false })
    expect(calcEssentials({ qty: 0, unitRate: 10, addon: 0, minimum: 0 })).toMatchObject({ valid: false, priced: false })
    expect(calcEssentials({ qty: 1.5, unitRate: 10, addon: 0, minimum: 0 })).toMatchObject({ valid: false, priced: false })
  })
})
