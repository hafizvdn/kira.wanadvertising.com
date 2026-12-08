import { describe, expect, it } from 'vitest'
import {
  defaultInkjetState, deriveInkjet, INKJET_CATEGORIES, inkjetRateOf, LIVE_INKJET_CATEGORIES,
} from '@/lib/pricing/inkjet'
import { parseHash } from '@/lib/router'

describe('Inkjet Printing Calculator (wan-inkjet-calculator parity)', () => {
  it('defines 10 categories (6 live, 4 coming soon) and aliases #/banner to #/inkjet', () => {
    expect(INKJET_CATEGORIES).toHaveLength(10)
    expect(LIVE_INKJET_CATEGORIES.map((c) => c.name)).toEqual([
      'Bunting', 'Banner', 'Backdrop', 'Billboard', 'Zigzag Banner', 'Poster',
    ])
    expect(parseHash('#/banner')).toEqual({ route: 'inkjet', sub: null })
    expect(parseHash('#/inkjet/bunting')).toEqual({ route: 'inkjet', sub: 'bunting' })
  })

  it('matches Retail & Agent tiered print rates (<11 sqft vs >=11 sqft), overrides, and Solvent/Synthetic rules', () => {
    // Reference Tarpaulin 380gsm (step 0)
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 10)).toBe(2.4)
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 11)).toBe(2.0)
    expect(inkjetRateOf('Agent', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 10)).toBe(1.6)
    expect(inkjetRateOf('Agent', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 11)).toBe(1.5)

    // Material step +0.30/step: Tarpaulin 510gsm (step 2) on UV 1200 -> 4.3+0.6=4.9 / 3.9+0.6=4.5
    expect(inkjetRateOf('Retail', 'UV Ink 1200 Dpi', 'Tarpaulin 510gsm', 8)).toBe(4.9)
    expect(inkjetRateOf('Retail', 'UV Ink 1200 Dpi', 'Tarpaulin 510gsm', 12)).toBe(4.5)

    // Tarpaulin 340gsm explicit overrides
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Tarpaulin 340gsm', 10)).toBe(2.0)
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Tarpaulin 340gsm', 11)).toBe(1.6)
    expect(inkjetRateOf('Agent', 'Solvent Ink 1200 Dpi', 'Tarpaulin 340gsm', 10)).toBe(1.4)
    expect(inkjetRateOf('Agent', 'Solvent Ink 1200 Dpi', 'Tarpaulin 340gsm', 11)).toBe(1.3)

    // Canvas 400micron (UV only)
    expect(inkjetRateOf('Retail', 'UV Ink 1200 Dpi', 'Canvas 400micron', 9)).toBe(7.0)
    expect(inkjetRateOf('Agent', 'UV Ink 1200 Dpi', 'Canvas 400micron', 9)).toBe(6.2)
    expect(inkjetRateOf('Agent', 'UV Ink 1200 Dpi', 'Canvas 400micron', 15)).toBe(6.5)

    // Solvent never uses Synthetic Paper
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Synthetic Paper 180micron', 10)).toBeNull()
    expect(inkjetRateOf('Retail', 'Solvent Ink 1200 Dpi', 'Synthetic Paper 210micron', 10)).toBeNull()
  })

  it('calculates Bunting wood/pipe finishing, Tripod volume pricing, LO/PO +15%, and Retail rounding discount', () => {
    const base = {
      ...defaultInkjetState('Bunting'),
      unit: '12', // Feet
      width: '2',
      height: '5',
      qty: '1',
      printType: 'Solvent Ink 720 Dpi',
      material: 'Tarpaulin 380gsm',
      finishing: 'Wood, Nail & Wire',
      design: 'No' as const,
    }
    // 2×5 ft = 10 sqft (<11) -> RM 2.40/sqft = RM 24.00
    // Wood 2ft × 2 (RM 2.00) + 2 nails (RM 0.20) + 2 wires (RM 0.20) = RM 2.40
    // Gross = RM 26.40 -> Retail Bunting rounding drops 40 sen (<50) -> RM 26.00!
    const r = deriveInkjet(base)
    expect(r.ready).toBe(true)
    expect(r.packagePrice).toBe(24)
    expect(r.finishingTotal).toBe(2.4)
    expect(r.roundingDiscount).toBe(0.4)
    expect(r.total).toBe(26)

    // Agent does NOT get rounding discount; wood 2ft Agent = 0.70 × 2 = 1.40 + 0.40 = 1.80
    // Area 10 sqft × 1.60 = 16.00 -> total 17.80
    const ag = deriveInkjet({ ...base, customerType: 'Agent' })
    expect(ag.packagePrice).toBe(16)
    expect(ag.finishingTotal).toBe(1.8)
    expect(ag.roundingDiscount).toBe(0)
    expect(ag.total).toBe(17.8)

    // Tripod stand: Retail 4 stands (>3) = 4 × 30 = RM 120; LO/PO adds 15%
    const loTripod = deriveInkjet({ ...base, tripodCount: 4, paymentTerm: 'lo' })
    expect(loTripod.tripodCost).toBe(120)
    // sub0 = 24 + 2.4 + 120 = 146.40; surcharge 15% = 21.96; gross = 168.36 -> rounding drops 0.36 -> 168.00
    expect(loTripod.creditSurcharge).toBe(21.96)
    expect(loTripod.roundingDiscount).toBe(0.36)
    expect(loTripod.total).toBe(168)
  })

  it('calculates Banner eyelets, 1in fold, fold-through string, and applies NO rounding discount', () => {
    const base = {
      ...defaultInkjetState('Banner'),
      unit: '12',
      width: '6',
      height: '2',
      qty: '1',
      printType: 'Solvent Ink 720 Dpi',
      material: 'Tarpaulin 380gsm',
      finishing: '4 Eyelet with String',
      design: 'No' as const,
      stringFoldCount: '2',
      stringOutsideFt: '1',
    }
    // 6×2 ft = 12 sqft (>=11) -> RM 2.00/sqft = RM 24.00
    // Perimeter = 2*(72+24) = 192 in -> free eyelets = floor(192/60) = 3 -> 4 eyelets = 1 paid (RM 0.40)
    // String: 2 strings × (6 + 2*1 = 8 ft) × 0.105 = 2 × RM 0.84 = RM 1.68
    // Finishing = 0.40 + 1.68 = RM 2.08 -> total RM 26.08 (NO rounding discount on Banner!)
    const r = deriveInkjet(base)
    expect(r.ready).toBe(true)
    expect(r.eyeletFree).toBe(3)
    expect(r.eyeletPaid).toBe(1)
    expect(r.finishingTotal).toBe(2.08)
    expect(r.hasRoundingRule).toBe(false)
    expect(r.roundingDiscount).toBe(0)
    expect(r.total).toBe(26.08)
  })

  it('calculates Billboard 0.7 blank rate and Zigzag Banner perimeter eyelet spacing', () => {
    const bb = deriveInkjet({
      ...defaultInkjetState('Billboard'),
      unit: '12',
      width: '20',
      height: '10',
      qty: '1',
      printType: 'Solvent Ink 720 Dpi',
      material: 'Tarpaulin 380gsm',
      finishing: 'All Round 6in White Space + 3in Pocket',
      design: 'No',
    })
    // 20×10 ft = 200 sqft × RM 2.00 = RM 400.00
    // All round 6in white space: ((240+12)*(120+12) - 240*120)/144 = 31 sqft
    // Blank rate = 0.50 * 0.7 = 0.35 -> 31 × 0.35 = RM 10.85
    expect(bb.packagePrice).toBe(400)
    expect(bb.finishingTotal).toBe(10.85)
    expect(bb.total).toBe(410.85)

    const zg = deriveInkjet({
      ...defaultInkjetState('Zigzag Banner'),
      unit: '12',
      width: '10',
      height: '3',
      qty: '1',
      printType: 'Solvent Ink 720 Dpi',
      material: 'Tarpaulin 380gsm',
      finishing: 'All Round 12in 1 Eyelet',
      design: 'No',
    })
    // W=120in, H=36in -> 2*(ceil(120/12)+ceil(36/12)) = 2*(10+3) = 26 eyelets
    // Free = floor(2*(120+36)/60) = floor(312/60) = 5 -> paid = 21 × 0.40 = RM 8.40
    expect(zg.eyeletCount).toBe(26)
    expect(zg.eyeletFree).toBe(5)
    expect(zg.eyeletPaid).toBe(21)
    expect(zg.finishingTotal).toBe(8.4)
  })

  it('enforces Poster charged-size rounding, 4/9 sqft minimum order, max width limits, and Epson lamination note', () => {
    // 5×5 in -> both <= 6 in -> charged 6×12 in = 0.5 sqft -> min 4 sqft applies!
    const small = deriveInkjet({
      ...defaultInkjetState('Poster'),
      unit: '1',
      width: '5',
      height: '5',
      qty: '1',
      printType: 'Epson Ink 1440 Dpi',
      material: 'Synthetic Paper 180micron',
      design: 'No',
    })
    expect(small.chargedWidthIn).toBe(6)
    expect(small.chargedHeightIn).toBe(12)
    expect(small.billedTotalArea).toBe(4)
    expect(small.laminationNote).toContain('Custom Quote')
    // Epson 1440 (5.30) + step 3 (0.90) = 6.20/sqft × 4 = RM 24.80
    expect(small.packagePrice).toBe(24.8)

    // Canvas 400micron minimum 9 sqft & max width 70 in
    const canvasSmall = deriveInkjet({
      ...defaultInkjetState('Poster'),
      unit: '1',
      width: '24',
      height: '36',
      qty: '1',
      printType: 'UV Ink 1200 Dpi',
      material: 'Canvas 400micron',
      design: 'No',
    })
    expect(canvasSmall.billedTotalArea).toBe(9) // 6 sqft actual < 9 min
    expect(canvasSmall.packagePrice).toBe(63) // 9 × RM 7.00

    const tooWide = deriveInkjet({
      ...defaultInkjetState('Poster'),
      unit: '1',
      width: '65',
      height: '36',
      qty: '1',
      printType: 'UV Ink 1200 Dpi',
      material: 'Synthetic Paper 180micron',
      design: 'No',
    })
    expect(tooWide.widthExceedsMax).toBe(true)
    expect(tooWide.sizeValid).toBe(false)
    expect(tooWide.sizeError).toContain('maximum width is 60 in')
  })

  it('applies live Google Sheet overrides for base rates, material add-ons, finishing, tripod, design, and LO/PO', () => {
    const customPrices = {
      'inkjet.rate.solvent720.hi': 2.0,
      'inkjet.mat.tarp380': 0.5,
      'inkjet.agent_disc.hi': 0.4,
      'inkjet.lopo_pct': 20,
      'inkjet.finish.eyelet': 0.5,
      'inkjet.tripod.retail': 40,
      'inkjet.design.w1': 8,
    }
    // Solvent 720 hi (2.0) + Tarp 380 (+0.5) = 2.50 Retail, 2.10 Agent
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 12, customPrices)).toBe(2.5)
    expect(inkjetRateOf('Agent', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 12, customPrices)).toBe(2.1)

    const res = deriveInkjet(
      {
        ...defaultInkjetState('Bunting'),
        unit: '12',
        width: '2',
        height: '6',
        qty: '1',
        printType: 'Solvent Ink 720 Dpi',
        material: 'Tarpaulin 380gsm',
        finishing: '4 Eyelet Only',
        design: 'W1',
        tripodCount: 2,
        paymentTerm: 'lo',
      },
      null,
      customPrices,
    )
    // 12 sqft * 2.50 = 30.00; eyelets: perimeter 192in -> 3 free, 1 paid * 0.50 = 0.50; design = 8; tripod = 2*40 = 80
    // sub0 = 118.50; LO/PO 20% = 23.70; subtotal = 142.20; Retail rounding (-0.20) -> 142.00
    expect(res.packagePrice).toBe(30)
    expect(res.finishingTotal).toBe(0.5)
    expect(res.designFee).toBe(8)
    expect(res.tripodCost).toBe(80)
    expect(res.creditSurcharge).toBe(23.7)
    expect(res.total).toBe(142)
  })
})
