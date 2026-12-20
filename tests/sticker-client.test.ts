import { describe, expect, it } from 'vitest'
import { deriveSticker, type StickerInput } from '../src/lib/pricing/sticker-client'
import { defaultInkjetState, deriveInkjet } from '../src/lib/pricing/inkjet'

const base: StickerInput = {
  cat: '', mat: '', gcol: '', gfin: '', ptype: '', lam: '', opt: '', app: '', fin: '', unit: '1', w: NaN, h: NaN, q: 1, pct: '',
  ctype: 'Retail', pay: 'cash', design: 'No', addf: 0, dbrief: '', inst: 'No', instp: 0, instn: '', custom: NaN,
}
const run = (p: Partial<StickerInput>) => deriveSticker({ ...base, ...p })
const printed = (p: Partial<StickerInput>) => run({ cat: 'Sticker + Printed + Cut', w: 12, h: 12, ...p })

describe('Sticker Calculator (client file, 17 Dec 2026)', () => {
  it('Sticker Only: width fixed to the roll, height rounded up, min per size, Frosted by area tier', () => {
    const r = run({ cat: 'Sticker Only', mat: 'IQ White Sticker Matt 80micron', h: 13 })
    expect(r.w).toBe(48)
    expect(r.ch).toBe(18)
    expect(r.ca).toBe(6)
    expect(r.pk).toBeCloseTo(9.9)
    expect(r.tot).toBe(9.9) // 90 sen is 50 sen or more: kept
    expect(run({ cat: 'Sticker Only', mat: 'Frosted Sticker 120micron', h: 12 }).tot).toBe(10.8) // 4 sqft × 2.70 (seed: up to 4 sqft)
    expect(run({ cat: 'Sticker Only', mat: 'Grande Sheet', gcol: 'White', gfin: 'Glossy', h: 12, ctype: 'Agent' }).pk).toBeCloseTo(4.8)
    expect(run({ cat: 'Sticker Only', mat: 'Polymeric Bubble Free Stk Gloss 85micron', h: 12, ctype: 'Agent' }).rate).toBe(3.3)
    const small = run({ cat: 'Sticker Only', mat: 'Clear Sticker 100micron', h: 10 })
    expect(small.ready).toBe(false)
    expect(small.error).toContain('12in')
    // Width shown in the chosen unit
    expect(run({ cat: 'Sticker Only', mat: 'IQ White Sticker Matt 80micron', unit: '0.3937007874' }).w).toBe(121.92)
  })

  it('Plot Cut: actual area, 1 sqft minimum, rate includes sticker, roll by width', () => {
    const g = { cat: 'Sticker + Plot Cut' as const, mat: 'Grande Sheet', gcol: 'Black' as const, gfin: 'Matte' as const }
    const s = run({ ...g, pct: 'Small', w: 10, h: 10, design: 'No' })
    expect(s.minApplied).toBe(true)
    expect(s.pk).toBe(13)
    expect(run({ ...g, pct: 'Big', w: 24, h: 24, q: 2, ctype: 'Agent' }).pk).toBe(64)
    expect(run({ ...g, pct: 'Small', w: 10, h: 0.5 }).error).toBe('Minimum height is 1in.')
    expect(run({ ...g, w: 20, h: 12 }).rlTxt).toBe('2ft roll (24in), single piece')
    expect(run({ ...g, w: 40, h: 12 }).rlTxt).toBe('2ft roll (24in), 2 panels joined (print-safe 23in each)')
    expect(run({ ...g, w: 48, h: 12 }).rlTxt).toBe('4ft roll (48in), single piece')
    expect(run({ ...g, w: 100, h: 12 }).rlTxt).toBe('4ft roll (48in), 3 panels joined (print-safe 46in each)')
  })

  it('Printed: Eco = supplier cost × 2.30 (Agent × 1.91), UV = own base + extras × 2.00', () => {
    const fin = 'Cut To Size'
    // Blockout White Eco Indoor: 1.83 × 2.3 = 4.209 -> 4.20 × 5 sqft min
    const eco = printed({ mat: 'IQ Blockout Sticker Matt (White Back) 120micron', ptype: 'Eco Solvent Ink 1440 Dpi', lam: 'Indoor Matt Lam 55micron', fin })
    expect(eco.rate).toBe(4.2)
    expect(eco.ca).toBe(5)
    expect(eco.pk).toBeCloseTo(21)
    // Grey UV: base 6.40, Agent 3.95 (seed)
    expect(printed({ mat: 'IQ Blockout Sticker Matt (Grey Back) 120micron', ptype: 'UV Ink 1200 Dpi', fin }).rate).toBe(6.4)
    expect(printed({ mat: 'IQ Blockout Sticker Matt (Grey Back) 120micron', ptype: 'UV Ink 1200 Dpi', fin, ctype: 'Agent' }).rate).toBe(3.95)
    // IQ White UV = Blockout base 6.00 + (1.20 - 1.55) × 2 = 5.30; Kiss-Cut adds (2.80 - 1.20) × 2 = 3.20
    expect(printed({ mat: 'IQ White Sticker Matt 80micron', ptype: 'UV Ink 1200 Dpi', fin }).rate).toBe(5.3)
    expect(printed({ mat: 'IQ White Sticker Matt 80micron', ptype: 'UV Ink 1200 Dpi', fin: 'Kiss-Cut Singles' }).rate).toBe(8.5)
    // UV has no Transfer Tape; White Sticker Lamination forces Stick from Inside
    expect(printed({ mat: 'Clear Sticker 100micron', ptype: 'UV Ink 1200 Dpi', fin: 'Die-Cut with Transfer Tape' }).fin).toBe('')
    expect(printed({ mat: 'Clear Sticker 100micron', ptype: 'UV Ink 1200 Dpi', opt: 'With White Sticker Lamination', app: 'Stick from Outside (No Reverse)' }).app)
      .toBe('Stick from Inside (Reverse)')
    // Frosted only has UV, auto-selected
    expect(printed({ mat: 'Frosted Sticker 120micron' }).ptype).toBe('UV Ink 1200 Dpi')
    // Die-cut over the max height is refused
    expect(printed({ mat: 'Coarse Aluminum Foil Sticker 420micron', ptype: 'UV Ink 1200 Dpi', fin: 'Kiss-Cut Singles', h: 50 }).error).toContain('48in or less')
  })

  it('Totals: LO/PO +15%, 10 sen rounding for all, ringgit rounding for Retail under 50 sen, deposit note', () => {
    const p = { cat: 'Sticker + Printed + Cut' as const, mat: 'IQ Blockout Sticker Matt (White Back) 120micron', ptype: 'Eco Solvent Ink 1440 Dpi',
      lam: 'Indoor Matt Lam 55micron', fin: 'Cut To Size', w: 12, h: 12 }
    const lo = run({ ...p, pay: 'lo' }) // 21.00 + 3.15 = 24.15 -> 24.10
    expect(lo.sur).toBeCloseTo(3.15)
    expect(lo.tot).toBe(24.1)
    expect(lo.payNote).toBe('Orders below RM30 require full payment.')
    // 24 × 24 × 3 = 12 sqft × 4.20 = 50.40 + design 10.37 = 60.77 -> 60.70 (77 sen kept, 7 sen dropped)
    const big = run({ ...p, w: 24, h: 24, q: 3, design: 'CU', addf: 10.37 })
    expect(big.tot).toBe(60.7)
    expect(big.disc).toBeCloseTo(0.07)
    expect(big.payNote).toBe('50% deposit required: RM 30.35, balance RM 30.35.')
    // 50.40 + design 10.00 = 60.40 -> 60.00 (Retail, under 50 sen dropped)
    expect(run({ ...p, w: 24, h: 24, q: 3, design: 'CU', addf: 10 }).tot).toBe(60)
    // Agent 1.83 × 1.91 = 3.50 × 12 = 42.00 + 10.37 = 52.37 -> 52.30 (10 sen only)
    expect(run({ ...p, w: 24, h: 24, q: 3, design: 'CU', addf: 10.37, ctype: 'Agent' }).tot).toBe(52.3)
    expect(run({ ...p, design: 'CU', addf: 0 }).ready).toBe(false)
    expect(run({ ...p, inst: 'Yes', instp: 0 }).ready).toBe(false)
  })

  it('Coarse Epson: supplier 7.80 × 2.10 = 16.38 (seed), 16 sqft minimum per size', () => {
    const r = printed({ mat: 'Coarse Aluminum Foil Sticker 420micron', ptype: 'Epson Ink 1440 Dpi', fin: 'Cut To Size' })
    expect(r.rate).toBe(16.38)
    expect(r.ca).toBe(16)
    expect(r.pk).toBeCloseTo(262.08)
    expect(printed({ mat: 'Coarse Aluminum Foil Sticker 420micron', ptype: 'Epson Ink 1440 Dpi', fin: 'Cut To Size', ctype: 'Agent' }).rate).toBe(13.26)
    expect(r.ready).toBe(true)
  })

  it('Inkjet Wall Sticker offers IQ White 80mic at Sticker Calculator rates', () => {
    const wall = (printType: string, lamination = '', customerType: 'Retail' | 'Agent' = 'Retail') => deriveInkjet({
      ...defaultInkjetState('Sticker'), stickerType: 'Wall Sticker', unit: '1', width: '24', height: '24', qty: '1', design: 'No',
      printType, material: 'IQ White Sticker Matt 80micron', lamination, customerType,
    }).ratePerSqft
    expect(wall('UV Ink 1200 Dpi')).toBe(5.3)
    expect(wall('Eco Solvent Ink 1440 Dpi', 'Indoor Matt Lam 55micron')).toBe(3.4)
    expect(wall('Epson Ink 1440 Dpi', 'Outdoor Matt Lam 100micron')).toBe(6.1)
    expect(wall('UV Ink 1200 Dpi', '', 'Agent')).toBe(3.1) // Agent base 3.70 + (1.20 - 1.55) × 1.70 = 3.105 -> 3.10
  })
})
