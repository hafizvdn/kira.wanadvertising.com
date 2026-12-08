import { describe, expect, it } from 'vitest'
import {
  BC_CORNER_CHOICES, BC_DESIGN_FEES_SEN, defaultBcState, deriveBcSpec, findBcPrice, formatCornerLabel,
  isLockedBcCategory, resolveBcConfig,
} from '@/lib/pricing/business-card'

describe('Business Card v95 parity', () => {
  it('starts with exact v95 blank defaults until staff selects Size, Paper, Lamination & Quantity', () => {
    const def = defaultBcState()
    expect(def).toMatchObject({
      category: 'Standard Card',
      size: '',
      orientation: 'Landscape',
      designOption: 'none',
      stock: '',
      sides: '1 muka',
      surface: '',
      spotUV: '',
      quantity: '',
      packageCount: 1,
    })
    const d = deriveBcSpec(def)
    expect(d.key).toBeNull()
    expect(d.price).toBeUndefined()
    expect(d.priceLocked).toBe(false)
    expect(d.pendingMessage).toBe('Choose a size from the list.')
  })

  it('matches all 3 worked examples in BUSINESS-CARD-CALCULATOR-SPEC.md (v95) to the exact sen', () => {
    const base = { ...defaultBcState(), size: '89 × 54 mm', stock: 'Gloss Art Card 250 gsm', sides: '1 muka', surface: 'Laminasi gloss' }

    // Example 1: Gloss 250, 4C Front, Gloss Lam, 500 pcs, no finishing -> WM 4,095 -> 6,552 sen (RM65.52)
    const ex1 = deriveBcSpec({ ...base, quantity: '500' })
    expect(ex1.price).toEqual({ base: 6552, extra: 0, design: 0 })
    expect(ex1.priceLocked).toBe(true)

    // Example 2: Gloss 250, 4C Front, Gloss Lam, 1,000 pcs, Hot Stamping 1C Front + Round Corner -> WM 7,970 + 5,660 + 1,500 = 15,130 -> 24,208 sen (RM242.08)
    const ex2 = deriveBcSpec({
      ...base,
      quantity: '1000',
      hotStamping: '1C (Front)',
      foilFront1: 'Gold',
      roundCorner: 'yes',
      cornerPattern: 'RC0601',
    })
    expect(ex2.price).toEqual({ base: 24208, extra: 0, design: 0 })
    expect(ex2.priceLocked).toBe(true)

    // Example 3: Same as (1) but Package 2 In 1 -> WM 4,095 * 2 = 8,190 -> 13,104 sen (RM131.04)
    const ex3 = deriveBcSpec({ ...base, quantity: '500', packageCount: 2 })
    expect(ex3.multiDesign).toBe(true)
    expect(ex3.totalCards).toBe(1000)
    expect(ex3.price).toEqual({ base: 13104, extra: 0, design: 0 })
  })

  it('matches WM tables across Varnish, Soft Touch, Matte Lam, Gloss Lam, Spot UV & fine cards', () => {
    const base = { ...defaultBcState(), size: '89 × 54 mm' }

    // Gloss Art 250gsm, 2-sided, Matte Lam, 300 pcs: WM 2290 -> 2290 + max(1500, 1374) = 3790 sen
    expect(deriveBcSpec({ ...base, stock: 'Gloss Art Card 250 gsm', sides: '2 muka', surface: 'Laminasi matte', quantity: '300' }).price)
      .toEqual({ base: 3790, extra: 0, design: 0 })

    // Gloss Art 250gsm, 2-sided, Matte Lam, 1000 pcs: WM 5660 -> 5660 + 3396 = 9056 sen
    expect(deriveBcSpec({ ...base, stock: 'Gloss Art Card 250 gsm', sides: '2 muka', surface: 'Laminasi matte', quantity: '1000' }).price)
      .toEqual({ base: 9056, extra: 0, design: 0 })

    // Varnish: Gloss 250, 1-sided, 500 pcs: WM 2310 -> 2310 + 1500 = 3810 sen
    expect(deriveBcSpec({ ...base, stock: 'Gloss Art Card 250 gsm', sides: '1 muka', surface: 'Varnis gloss', quantity: '500' }).price)
      .toEqual({ base: 3810, extra: 0, design: 0 })

    // Soft Touch: Gloss 310, 2-sided, 500 pcs: WM 5565 -> 5565 + 3339 = 8904 sen
    expect(deriveBcSpec({ ...base, stock: 'Gloss Art Card 310 gsm', sides: '2 muka', surface: 'Soft Touch Lamination', quantity: '500' }).price)
      .toEqual({ base: 8904, extra: 0, design: 0 })

    // Fine card Linen 240 (uses Varnish Gloss 310 table): 2-sided, 500 pcs -> WM 4515 -> 4515 + 2709 = 7224 sen
    const dLinen = deriveBcSpec({ ...base, stock: 'Linen 240 gsm', sides: '2 muka', quantity: '500' })
    expect(dLinen.surfaceVisible).toBe(false)
    expect(dLinen.effectiveSurface).toBe('Tiada')
    expect(dLinen.price).toEqual({ base: 7224, extra: 0, design: 0 })

    // Fine card Super White 250 promo (2-sided, 500 pcs): WM 3310 -> 3310 + 1986 = 5296 sen
    expect(deriveBcSpec({ ...base, stock: 'Super White 250 gsm', sides: '2 muka', quantity: '500' }).price)
      .toEqual({ base: 5296, extra: 0, design: 0 })

    // Silkscreen Spot UV (Both sides) on Gloss Art 310gsm, 2-sided, Matte Lam, 500 pcs: WM 5755 -> 9208 sen
    const uvBoth = deriveBcSpec({
      ...base,
      stock: 'Gloss Art Card 310 gsm',
      sides: '2 muka',
      surface: 'Laminasi matte',
      quantity: '500',
      spotUV: 'Both sides',
    })
    expect(uvBoth.spotAvailable).toBe(true)
    expect(uvBoth.price).toEqual({ base: 9208, extra: 0, design: 0 })
    expect(uvBoth.canEmboss).toBe(false)
    expect(uvBoth.effectiveEmbossing).toBe('Not Required')
  })

  it('auto-prices Round Corner, Hole Punching, Embossing, Hot Stamping (1C-4C) & combined finishes', () => {
    const base = { ...defaultBcState(), size: '89 × 54 mm', stock: 'Gloss Art Card 250 gsm', sides: '2 muka', surface: 'Laminasi gloss' }
    expect(BC_CORNER_CHOICES).toHaveLength(15)
    expect(formatCornerLabel('RC0601')).toBe('RC0601 — All 4 corners')
    expect(formatCornerLabel('RC0612')).toBe('RC0612 — Top left')
    expect(BC_DESIGN_FEES_SEN).toEqual({ none: 0, one: 2000, double: 3000 })

    // Round Corner: Gloss 250 Both, Gloss Lam, 300 pcs -> WM 3445 + 630 = 4075 -> 6520 sen
    const rc = deriveBcSpec({ ...base, quantity: '300', roundCorner: 'yes', cornerPattern: 'RC0601' })
    expect(rc.price).toEqual({ base: 6520, extra: 0, design: 0 })

    // Hole Punching 3mm === 5mm === Round Corner surcharge
    const hole3 = deriveBcSpec({ ...base, quantity: '300', holePunching: '3 mm' })
    const hole5 = deriveBcSpec({ ...base, quantity: '300', holePunching: '5 mm' })
    expect(hole3.price).toEqual({ base: 6520, extra: 0, design: 0 })
    expect(hole5.price).toEqual(hole3.price)

    // Embossing Front === Back: Gloss 250 Both, Gloss Lam, 500 pcs -> WM 4935 + 7875 = 12810 -> 20496 sen
    const embFront = deriveBcSpec({ ...base, quantity: '500', embossing: 'Front' })
    const embBack = deriveBcSpec({ ...base, quantity: '500', embossing: 'Back' })
    expect(embFront.price).toEqual({ base: 20496, extra: 0, design: 0 })
    expect(embBack.price).toEqual(embFront.price)

    // Hot Stamping: 1C (Front) + 1C (Back) === 2C (Front) on coated card
    const hs1f1b = deriveBcSpec({ ...base, quantity: '500', hotStamping: '1C (Front) + 1C (Back)' })
    const hs2f = deriveBcSpec({ ...base, quantity: '500', hotStamping: '2C (Front)' })
    // WM 4935 + 6720 = 11655 -> 11655 + round(6993) = 18648 sen
    expect(hs1f1b.price).toEqual({ base: 18648, extra: 0, design: 0 })
    expect(hs2f.price).toEqual(hs1f1b.price)

    // Fine card allows 1C/2C Front or Back, but NOT Front + Back combos
    const fineCard = deriveBcSpec({ ...defaultBcState(), size: '89 × 54 mm', stock: 'Linen 240 gsm', sides: '2 muka', quantity: '500' })
    expect(fineCard.stampingModes.map((m) => m.label)).toEqual([
      'No Hot Stamping', '1C (Front)', '1C (Back)', '2C (Front)', '2C (Back)',
    ])

    // Spot UV + Round Corner combined: Gloss 250 Both, Matte Lam, 500 pcs, Spot UV Front (WM 3780) + RC (840) = 4620 -> 7392 sen
    const spotRc = deriveBcSpec({
      ...defaultBcState(),
      size: '89 × 54 mm',
      stock: 'Gloss Art Card 250 gsm',
      sides: '2 muka',
      surface: 'Laminasi matte',
      quantity: '500',
      spotUV: 'Front',
      roundCorner: 'yes',
      cornerPattern: 'RC0615',
    })
    expect(spotRc.price).toEqual({ base: 7392, extra: 0, design: 0 })
  })

  it('locks calculated built-in prices over saved prices, while allowing saved manual prices for Custom Size', () => {
    const std = deriveBcSpec({
      ...defaultBcState(),
      size: '89 × 54 mm',
      stock: 'Gloss Art Card 250 gsm',
      sides: '1 muka',
      surface: 'Laminasi gloss',
      quantity: '500',
    })
    // Even if a stale browser-saved price exists, built-in v95 price wins in deriveBcSpec
    const withSaved = deriveBcSpec(
      {
        ...defaultBcState(),
        size: '89 × 54 mm',
        stock: 'Gloss Art Card 250 gsm',
        sides: '1 muka',
        surface: 'Laminasi gloss',
        quantity: '500',
      },
      { [std.key!]: { base: 99999, extra: 0, design: 0 } },
    )
    expect(withSaved.priceLocked).toBe(true)
    expect(withSaved.price).toEqual({ base: 6552, extra: 0, design: 0 })

    // Custom size has no built-in price, so saved manual price works
    const customSpec = {
      ...defaultBcState(),
      size: 'custom',
      customH: '50',
      customW: '85',
      stock: 'Gloss Art Card 250 gsm',
      sides: '2 muka',
      surface: 'Laminasi matte',
      quantity: '300',
    }
    const customDerived = deriveBcSpec(customSpec)
    expect(customDerived.priceLocked).toBe(false)
    expect(customDerived.price).toBeUndefined()
    const override = { base: 19900, extra: 0, design: 1000 }
    expect(findBcPrice(customDerived.key, { [customDerived.key!]: override })).toEqual(override)
    expect(deriveBcSpec(customSpec, { [customDerived.key!]: override }).isCustomSavedPrice).toBe(true)
  })

  it('enforces custom size validation, orientation, and locked non-standard categories', () => {
    const base = defaultBcState()
    const equal = deriveBcSpec({ ...base, size: 'custom', customH: '50', customW: '50' })
    expect(equal.wrongEqualDims).toBe(true)
    expect(equal.sizeReady).toBe(false)
    expect(equal.lockedBySize).toBe(true)
    expect(equal.key).toBeNull()

    const validLand = deriveBcSpec({ ...base, size: 'custom', customH: '50', customW: '85', orientation: 'Landscape' })
    expect(validLand.sizeReady).toBe(true)
    expect(validLand.previewWidth).toBe(85)
    expect(validLand.previewHeight).toBe(50)

    const validPort = deriveBcSpec({ ...base, size: 'custom', customH: '50', customW: '85', orientation: 'Portrait' })
    expect(validPort.previewWidth).toBe(50)
    expect(validPort.previewHeight).toBe(85)

    // v95 locked categories
    expect(isLockedBcCategory('Standard Card')).toBe(false)
    expect(isLockedBcCategory('Thin Fold')).toBe(true)
    expect(isLockedBcCategory('Fat Fold')).toBe(true)
    expect(isLockedBcCategory('Custom Die-Cut')).toBe(true)
    expect(isLockedBcCategory('Plastic Card')).toBe(true)
  })

  it('applies live Google Sheet markup, min profit floor, and design fees', () => {
    const sheet = {
      'essentials.bc_markup_pct': 80,
      'essentials.bc_min_markup': 25,
      'essentials.bc_design_1': 25,
      'essentials.bc_design_2': 40,
    }
    const cfg = resolveBcConfig(sheet)
    expect(cfg.designFeesSen).toEqual({ none: 0, one: 2500, double: 4000 })

    // Gloss Art Card 250gsm, 2 sides, Matte, 300 pcs -> WM cost = 2290 sen
    // 80% of 2290 = 1832 < min floor 2500 -> 2290 + 2500 = 4790 sen (RM 47.90)
    const derived = deriveBcSpec(
      {
        ...defaultBcState(),
        size: '89 × 54 mm',
        stock: 'Gloss Art Card 250 gsm',
        sides: '2 muka',
        surface: 'Laminasi matte',
        quantity: '300',
      },
      {},
      sheet,
    )
    expect(derived.price).toEqual({ base: 4790, extra: 0, design: 0 })

    // Higher qty (1000 pcs -> WM 5660 sen): 80% = 4528 > floor 2500 -> 10188 sen
    const larger = deriveBcSpec(
      {
        ...defaultBcState(),
        size: '89 × 54 mm',
        stock: 'Gloss Art Card 250 gsm',
        sides: '2 muka',
        surface: 'Laminasi matte',
        quantity: '1000',
      },
      {},
      sheet,
    )
    expect(larger.price).toEqual({ base: 10188, extra: 0, design: 0 })
  })
})
