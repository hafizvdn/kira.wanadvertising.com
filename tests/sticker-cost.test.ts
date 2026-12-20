import { describe, expect, it } from 'vitest'
import { agentRate, plainRate, plotCutRate, printedRate, STICKER_FROM_RATE } from '../src/lib/pricing/sticker-cost'
import { deriveSticker } from '../src/lib/pricing/sticker-client'
import { defaultInkjetState, deriveInkjet } from '../src/lib/pricing/inkjet'

const UV = 'UV Ink 1200 Dpi', ECO = 'Eco Solvent Ink 1440 Dpi'
const BW = 'IQ Blockout Sticker Matt (White Back) 120micron'

describe('Sticker cost module', () => {
  it('prices printed stickers: supplier cost × markup, UV base + extras, 5 sen rounding', () => {
    const q = { material: BW, printType: ECO, finishing: 'Cut To Size', option: 'Indoor Matt Lam 55micron', area: 5 }
    expect(printedRate(q)).toBe(4.2) // 1.83 × 2.30
    expect(printedRate(q, 2.5)).toBe(4.6) // Admin markup 2.50
    expect(printedRate(q, 2.5, true)).toBe(3.5) // Agent 1.83 × 1.91 = 3.495, markup doesn't apply
    expect(printedRate({ ...q, option: '' })).toBeNull() // lamination required
    expect(printedRate({ ...q, material: 'Coarse Aluminum Foil Sticker 420micron', printType: UV, option: '' })).toBe(15.96) // 7.60 × 2.10
    expect(printedRate({ ...q, material: 'Coarse Aluminum Foil Sticker 420micron', printType: UV, option: '' }, 2.3, true)).toBe(12.92) // 7.60 × 1.70
    const clearUv = { ...q, material: 'Clear Sticker 100micron', printType: UV, option: '2 Layer Print (1 Side Printing)', area: 12 }
    expect(printedRate(clearUv)).toBe(6.5)
    expect(printedRate(clearUv, 2.3, true)).toBe(4.75)
    // Clear Epson: RM30 job value between floor 4.95 and cap 5.15
    const clearEps = { ...q, material: 'Clear Sticker 100micron', printType: 'Epson Ink 1440 Dpi', option: '1 Layer Print (CMYK)' }
    expect(printedRate({ ...clearEps, area: 2 })).toBe(5.15)
    expect(printedRate({ ...clearEps, area: 10 })).toBe(4.95)
    expect(printedRate({ ...clearEps, area: 10 }, 2.3, true)).toBe(4.1)
    expect(agentRate(6.4)).toBe(5.1)
    expect([3, 8, 12].map((a) => plainRate('Frosted Sticker 120micron', a, false))).toEqual([2.7, 2.6, 2.5])
    expect([3, 8, 12].map((a) => plainRate('Frosted Sticker 120micron', a, true))).toEqual([2.3, 2.2, 2.1])
    expect(plainRate('IQ White Sticker Matt 80micron', 5, true)).toBe(1.3) // Sticker Only list: Agent less 20%
    expect(plotCutRate('Small', true)).toBe(10.4)
    expect(STICKER_FROM_RATE).toBe(1.65)
  })

  it('Inkjet Wall Sticker and the Sticker page give the same rate, and both follow the Admin markup', () => {
    const inkjet = (markup: number) => deriveInkjet({
      ...defaultInkjetState('Sticker'), stickerType: 'Wall Sticker', unit: '1', width: '24', height: '24', qty: '1', design: 'No',
      printType: ECO, material: BW, lamination: 'Outdoor Matt Lam 100micron',
    }, null, { 'inkjet.sticker.sheet_retail_mult': markup }).ratePerSqft
    const page = (markup: number) => deriveSticker({
      cat: 'Sticker + Printed + Cut', mat: BW, gcol: '', gfin: '', ptype: ECO, lam: 'Outdoor Matt Lam 100micron', opt: '', app: '',
      fin: 'Cut To Size', unit: '1', w: 24, h: 24, q: 1, pct: '', ctype: 'Retail', pay: 'cash', design: 'No', addf: 0, dbrief: '',
      inst: 'No', instp: 0, instn: '', custom: NaN, markup,
    }).rate
    expect(inkjet(2.3)).toBe(4.9) // 2.14 × 2.30
    expect(page(2.3)).toBe(4.9)
    expect(inkjet(2.5)).toBe(5.35) // 2.14 × 2.50
    expect(page(2.5)).toBe(5.35)
  })
})
