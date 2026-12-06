import { describe, expect, it } from 'vitest'
import {
  BC_CORNER_CHOICES, BC_DESIGN_FEES_SEN, defaultBcState, deriveBcSpec, findBcPrice, formatCornerLabel,
} from '@/lib/pricing/business-card'

describe('Business Card v73 parity', () => {
  it('starts with exact v73 blank defaults until staff selects Size, Paper, Lamination & Quantity', () => {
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
    expect(d.pendingMessage).toBe('Choose a size from the list.')
  })

  it('matches published Standard Card Gloss Lamination selling prices (2-sided & 1-sided)', () => {
    const base = { ...defaultBcState(), size: '89 × 54 mm' }
    // Gloss Art 250gsm, 2-sided, Gloss Lam, 300 pcs -> RM 55.12 (5512 sen)
    const d250Both = deriveBcSpec({ ...base, stock: 'Gloss Art Card 250 gsm', sides: '2 muka', surface: 'Laminasi gloss', quantity: '300' })
    expect(d250Both.price).toEqual({ base: 5512, extra: 0, design: 0 })

    // Gloss Art 250gsm, 1-sided -> round((4504 + 5512) / 2) = 5008 sen (RM 50.08)
    const d250Front = deriveBcSpec({ ...base, stock: 'Gloss Art Card 250 gsm', sides: '1 muka', surface: 'Laminasi gloss', quantity: '300' })
    expect(d250Front.price).toEqual({ base: 5008, extra: 0, design: 0 })

    // Gloss Art 310gsm, 2-sided, 1000 pcs -> 16448 sen (RM 164.48)
    const d310 = deriveBcSpec({ ...base, stock: 'Gloss Art Card 310 gsm', sides: '2 muka', surface: 'Laminasi gloss', quantity: '1000' })
    expect(d310.price).toEqual({ base: 16448, extra: 0, design: 0 })

    // Gloss Art 360gsm, 1-sided uses final selling table directly -> 14600 sen at 1000 pcs
    const d360Front = deriveBcSpec({ ...base, stock: 'Gloss Art Card 360 gsm', sides: '1 muka', surface: 'Laminasi gloss', quantity: '1000' })
    expect(d360Front.price).toEqual({ base: 14600, extra: 0, design: 0 })

    // Uncoated Linen 240gsm (surface becomes Tiada), 2-sided, 500 pcs -> 7896 sen
    const dLinen = deriveBcSpec({ ...base, stock: 'Linen 240 gsm', sides: '2 muka', quantity: '500' })
    expect(dLinen.surfaceVisible).toBe(false)
    expect(dLinen.effectiveSurface).toBe('Tiada')
    expect(dLinen.price).toEqual({ base: 7896, extra: 0, design: 0 })
  })

  it('matches WM cost + max(RM 15, 60%) markup for Matte Lamination & Silkscreen Spot UV', () => {
    const base = { ...defaultBcState(), size: '89 × 54 mm' }
    // Gloss Art 250gsm, 2-sided, Matte Lam, 300 pcs: WM cost 2290 -> 2290 + max(1500, round(1374)) = 3790 sen
    const matte300 = deriveBcSpec({ ...base, stock: 'Gloss Art Card 250 gsm', sides: '2 muka', surface: 'Laminasi matte', quantity: '300' })
    expect(matte300.price).toEqual({ base: 3790, extra: 0, design: 0 })

    // Gloss Art 250gsm, 2-sided, Matte Lam, 1000 pcs: WM cost 5660 -> 5660 + round(5660 * 0.6 = 3396) = 9056 sen
    const matte1000 = deriveBcSpec({ ...base, stock: 'Gloss Art Card 250 gsm', sides: '2 muka', surface: 'Laminasi matte', quantity: '1000' })
    expect(matte1000.price).toEqual({ base: 9056, extra: 0, design: 0 })

    // Silkscreen Spot UV (Both sides) on Gloss Art 310gsm, 2-sided, Matte Lam, 500 pcs: WM cost 5755 -> 5755 + round(3453) = 9208 sen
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

    // Spot UV incompatible with Embossing
    expect(uvBoth.canEmboss).toBe(false)
    expect(uvBoth.effectiveEmbossing).toBe('Not Required')
  })

  it('enforces custom size validation and orientation for Standard Card', () => {
    const base = defaultBcState()
    // Equal sides (50 × 50) rejected for Standard Card
    const equal = deriveBcSpec({ ...base, size: 'custom', customH: '50', customW: '50' })
    expect(equal.wrongEqualDims).toBe(true)
    expect(equal.sizeReady).toBe(false)
    expect(equal.lockedBySize).toBe(true)
    expect(equal.key).toBeNull()

    // Valid custom size (50 × 85) -> Landscape = 85 × 50, Portrait = 50 × 85
    const validLand = deriveBcSpec({ ...base, size: 'custom', customH: '50', customW: '85', orientation: 'Landscape' })
    expect(validLand.sizeReady).toBe(true)
    expect(validLand.previewWidth).toBe(85)
    expect(validLand.previewHeight).toBe(50)

    const validPort = deriveBcSpec({ ...base, size: 'custom', customH: '50', customW: '85', orientation: 'Portrait' })
    expect(validPort.previewWidth).toBe(50)
    expect(validPort.previewHeight).toBe(85)
  })

  it('supports 1-10 In 1 multi-design packages, 15 corner patterns, design fees, and saved overrides', () => {
    const base = { ...defaultBcState(), size: '89 × 54 mm', stock: 'Gloss Art Card 250 gsm', surface: 'Laminasi gloss' }
    expect(BC_CORNER_CHOICES).toHaveLength(15)
    expect(BC_DESIGN_FEES_SEN).toEqual({ none: 0, one: 2000, double: 3000 })

    const multi = deriveBcSpec({ ...base, quantity: '300', packageCount: 4, roundCorner: 'yes', cornerPattern: 'RC0612' })
    expect(multi.multiDesign).toBe(true)
    expect(multi.totalCards).toBe(1200)
    expect(multi.roundedPattern).toBe('RC0612')
    expect(formatCornerLabel('RC0601')).toBe('RC0601 — All 4 corners')
    expect(formatCornerLabel('RC0612')).toBe('RC0612 — Top left')
    expect(multi.key).not.toBeNull()

    // Saved override takes precedence over built-in table lookup
    const override = { base: 19900, extra: 2500, design: 1000 }
    expect(findBcPrice(multi.key, { [multi.key!]: override })).toEqual(override)
  })

  it('auto-prices Round Corner (v74) across Gloss Lam, Uncoated, Matte Lam, 1-sided & 2-sided', () => {
    const base = { ...defaultBcState(), size: '89 × 54 mm', roundCorner: 'yes' as const, cornerPattern: 'RC0601' }

    // Direct WM cost: Gloss Art 250gsm, 2-sided, Gloss Lam, 300 pcs -> WM 4075 + round(4075*0.6=2445) = 6520 sen
    const g250Both = deriveBcSpec({ ...base, stock: 'Gloss Art Card 250 gsm', sides: '2 muka', surface: 'Laminasi gloss', quantity: '300' })
    expect(g250Both.price).toEqual({ base: 6520, extra: 0, design: 0 })
    expect(g250Both.extraLabels).toContain('Round Corner — RC0601 — All 4 corners')

    // 4C (Front) derives from Both surcharge: frontPlain (5008) + (6520 - 5512) = 6016 sen
    const g250Front = deriveBcSpec({ ...base, stock: 'Gloss Art Card 250 gsm', sides: '1 muka', surface: 'Laminasi gloss', quantity: '300' })
    expect(g250Front.price).toEqual({ base: 6016, extra: 0, design: 0 })

    // Estimated surcharge paper: Linen 240gsm (uncoated), 2-sided, 500 pcs
    const linen500 = deriveBcSpec({ ...base, stock: 'Linen 240 gsm', sides: '2 muka', quantity: '500' })
    expect(linen500.price).toBeDefined()
    expect(linen500.price!.base).toBeGreaterThan(7896)

    // Matte Lamination + Round Corner: Gloss Art 250gsm, 2-sided, Matte Lam, 300 pcs -> WM (2290 + 630 = 2920) -> 2920 + 1752 = 4672 sen
    const matteRc = deriveBcSpec({ ...base, stock: 'Gloss Art Card 250 gsm', sides: '2 muka', surface: 'Laminasi matte', quantity: '300', cornerPattern: 'RC0615' })
    expect(matteRc.price).toEqual({ base: 4672, extra: 0, design: 0 })
  })

  it('handles Plastic Card category rules cleanly', () => {
    const plastic = deriveBcSpec({ ...defaultBcState(), category: 'Plastic Card' })
    expect(plastic.plastic).toBe(true)
    expect(plastic.sizeOptions).toEqual(['89 × 54 mm'])
    expect(plastic.sideOptions.map((s) => s.value)).toEqual(['plastic-4c', 'plastic-white'])
    expect(plastic.legacyExtras).toEqual(['Tiada', 'Round Corner'])
  })
})
