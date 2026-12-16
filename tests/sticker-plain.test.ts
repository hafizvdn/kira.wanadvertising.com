import { describe, expect, it } from 'vitest'
import { calcPlotCut, calcStickerOnly, plotCutRoll } from '../src/lib/pricing/sticker-plain'
import { defaultInkjetState, deriveInkjet } from '../src/lib/pricing/inkjet'

describe('Sticker Calculator (16 Dec 2026): plain stickers', () => {
  it('Sticker Only: width fixed, height rounded up in 6in, minimum per size, Agent less 20%', () => {
    // IQ White 48 × 13in -> charged 48 × 18 = 6 sqft × 1.65
    const r = calcStickerOnly('IQ White Sticker Matt 80micron', 13, 1, false)
    expect(r.chargedHIn).toBe(18)
    expect(r.billed).toBe(6)
    expect(r.total).toBeCloseTo(9.9)
    // Grande Sheet 24 × 12in = 2 sqft (its minimum) × 3.00; Agent 2.40
    expect(calcStickerOnly('Grande Sheet', 12, 1, true).total).toBeCloseTo(4.8)
    // Polymeric 54 × 12 = 4.5 sqft × 4.15 Agent 3.30 (4.15 × 0.8 = 3.32 -> 3.30)
    expect(calcStickerOnly('Polymeric Bubble Free Stk Gloss 85micron', 12, 1, true).rate).toBe(3.3)
    // Under 1ft is not sold
    const small = calcStickerOnly('Clear Sticker 100micron', 10, 1, false)
    expect(small.valid).toBe(false)
    expect(small.error).toContain('12in')
  })

  it('Plot Cut: actual area, 1 sqft minimum, rate includes sticker, roll by width', () => {
    // 10 × 10in = 0.69 sqft -> 1 sqft minimum × RM13
    const s = calcPlotCut('Small', 10, 10, 1, false)
    expect(s.minApplied).toBe(true)
    expect(s.total).toBe(13)
    // Big, Agent: 24 × 24 × 2 = 8 sqft × 8.00
    expect(calcPlotCut('Big', 24, 24, 2, true).total).toBe(64)
    expect(calcPlotCut('Small', 10, 0.5, 1, false).error).toBe('Minimum height is 1in.')
    expect(plotCutRoll(20)).toBe('2ft roll (24in), single piece')
    expect(plotCutRoll(40)).toBe('2ft roll (24in), 2 panels joined (23in each)')
    expect(plotCutRoll(48)).toBe('4ft roll (48in), single piece')
    expect(plotCutRoll(100)).toBe('4ft roll (48in), 3 panels joined (46in each)')
  })

  it('Inkjet Wall Sticker offers IQ White 80mic at Sticker Calculator rates', () => {
    const wall = (printType: string, lamination = '', customerType: 'Retail' | 'Agent' = 'Retail') => deriveInkjet({
      ...defaultInkjetState('Sticker'), stickerType: 'Wall Sticker', unit: '1', width: '24', height: '24', qty: '1', design: 'No',
      printType, material: 'IQ White Sticker Matt 80micron', lamination, customerType,
    }).ratePerSqft
    expect(wall('UV Ink 1200 Dpi')).toBe(5.3)
    expect(wall('Eco Solvent Ink 1440 Dpi', 'Indoor Matt Lam 55micron')).toBe(3.4)
    expect(wall('Epson Ink 1440 Dpi', 'Outdoor Matt Lam 100micron')).toBe(6.1)
    expect(wall('UV Ink 1200 Dpi', '', 'Agent')).toBe(4.25) // 5.30 × 0.8 = 4.24 -> 4.25
  })
})
