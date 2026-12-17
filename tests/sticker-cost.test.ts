import { describe, expect, it } from 'vitest'
import { agentRate, plainRetailRate, plotCutRate, printedRetailRate, STICKER_FROM_RATE } from '../src/lib/pricing/sticker-cost'
import { deriveSticker } from '../src/lib/pricing/sticker-client'
import { defaultInkjetState, deriveInkjet } from '../src/lib/pricing/inkjet'

const UV = 'UV Ink 1200 Dpi', ECO = 'Eco Solvent Ink 1440 Dpi'
const BW = 'IQ Blockout Sticker Matt (White Back) 120micron'

describe('Sticker cost module', () => {
  it('prices printed stickers: supplier cost × markup, UV base + extras, 5 sen rounding', () => {
    const q = { material: BW, printType: ECO, finishing: 'Cut To Size', option: 'Indoor Matt Lam 55micron', area: 5 }
    expect(printedRetailRate(q)).toBe(4.2) // 1.83 × 2.30
    expect(printedRetailRate(q, 2.5)).toBe(4.6) // Admin markup 2.50
    expect(printedRetailRate({ ...q, option: '' })).toBeNull() // lamination required
    expect(printedRetailRate({ ...q, material: 'Coarse Aluminum Foil Sticker 420micron', printType: UV, option: '' })).toBe(15.95)
    expect(printedRetailRate({ ...q, material: 'Clear Sticker 100micron', printType: UV, option: '2 Layer Print (1 Side Printing)', area: 12 })).toBe(6.5)
    expect(agentRate(6.4)).toBe(5.1)
    expect(plainRetailRate('Frosted Sticker 120micron')).toBe(2.95)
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
