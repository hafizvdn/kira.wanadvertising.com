import { describe, expect, it } from 'vitest'
import {
  defaultInkjetState, deriveInkjet, INKJET_CATEGORIES, inkjetRateOf, LIVE_INKJET_CATEGORIES, resolveInkjetConfig,
} from '@/lib/pricing/inkjet'
import { COMPANY } from '@/lib/quote'
import { parseHash } from '@/lib/router'

describe('Inkjet Printing Calculator v2 (wan-inkjet-calculator (1).html parity)', () => {
  it('defines 9 live categories (0 coming soon), keeps 3 phone numbers, and aliases #/banner to #/inkjet', () => {
    expect(INKJET_CATEGORIES).toHaveLength(9)
    expect(LIVE_INKJET_CATEGORIES).toHaveLength(9)
    expect(LIVE_INKJET_CATEGORIES.map((c) => c.name)).toEqual([
      'Bunting', 'Banner', 'Backdrop', 'Billboard', 'Zigzag Banner', 'Poster', 'Sticker', 'Fabric', 'Magnetic Sheet',
    ])
    expect(parseHash('#/banner')).toEqual({ route: 'inkjet', sub: null })
    expect(parseHash('#/inkjet/sticker')).toEqual({ route: 'inkjet', sub: 'sticker' })
    expect(parseHash('#/inkjet/magnetic_sheet')).toEqual({ route: 'inkjet', sub: 'magnetic_sheet' })
    expect(COMPANY.phone).toContain('013-402 7669')
    expect(COMPANY.phone).not.toContain('011-1103 8075')
    expect(COMPANY.phone).toContain('011-1021 6969')
  })

  it('matches Retail & Agent tiered print rates, Solvent 1200 on Bunting/Banner, and Solvent/Synthetic rules', () => {
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 10)).toBe(2.4)
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 11)).toBe(2.0)
    expect(inkjetRateOf('Agent', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 10)).toBe(1.6)
    expect(inkjetRateOf('Agent', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 11)).toBe(1.5)
    expect(inkjetRateOf('Retail', 'UV Ink 1200 Dpi', 'Tarpaulin 510gsm', 8)).toBe(4.9)
    expect(inkjetRateOf('Retail', 'UV Ink 1200 Dpi', 'Tarpaulin 510gsm', 12)).toBe(4.5)
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Tarpaulin 340gsm', 10)).toBe(2.0)
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Tarpaulin 340gsm', 11)).toBe(1.6)
    expect(inkjetRateOf('Agent', 'Solvent Ink 1200 Dpi', 'Tarpaulin 340gsm', 10)).toBe(1.4)
    expect(inkjetRateOf('Agent', 'Solvent Ink 1200 Dpi', 'Tarpaulin 340gsm', 11)).toBe(1.3)
    expect(inkjetRateOf('Retail', 'UV Ink 1200 Dpi', 'Canvas 400micron', 9)).toBe(7.0)
    expect(inkjetRateOf('Agent', 'UV Ink 1200 Dpi', 'Canvas 400micron', 9)).toBe(6.2)
    expect(inkjetRateOf('Agent', 'UV Ink 1200 Dpi', 'Canvas 400micron', 15)).toBe(6.5)
    expect(inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Synthetic Paper 180micron', 10)).toBeNull()

    // Q2 decision: Solvent 1200 kept available on Bunting & Banner
    const b = deriveInkjet(defaultInkjetState('Bunting'))
    const bn = deriveInkjet(defaultInkjetState('Banner'))
    expect(b.printTypeOptions).toContain('Solvent Ink 1200 Dpi')
    expect(bn.printTypeOptions).toContain('Solvent Ink 1200 Dpi')
  })

  it('applies universal 10-sen floor rounding, no ringgit rounding on LO/PO, Installation, and Payment deposit notice', () => {
    const base = {
      ...defaultInkjetState('Bunting'),
      unit: '12',
      width: '2',
      height: '5',
      qty: '1',
      printType: 'Solvent Ink 720 Dpi',
      material: 'Tarpaulin 380gsm',
      finishing: 'Wood, Nail & Wire',
      design: 'No' as const,
    }
    // Gross 26.40 -> Retail cash Bunting drops 40 sen (<50) -> 26.00 (< RM30 full payment)
    const r = deriveInkjet(base)
    expect(r.ready).toBe(true)
    expect(r.total).toBe(26)
    expect(r.roundingDiscount).toBe(0.4)
    expect(r.paymentNote).toBe('Orders below RM30 require full payment.')

    // LO/PO + 4 Tripods: sub0 = 24 + 2.4 + 120 = 146.40; +15% = 21.96; gross = 168.36 -> 10-sen floor ONLY -> 168.30
    const loTripod = deriveInkjet({ ...base, tripodCount: 4, paymentTerm: 'lo' })
    expect(loTripod.creditSurcharge).toBe(21.96)
    expect(loTripod.roundingDiscount).toBe(0.06)
    expect(loTripod.total).toBe(168.3)
    expect(loTripod.paymentNote).toBe('50% deposit required: RM 84.15, balance RM 84.15.')

    // Installation add-on flows into sub0 before LO/PO
    const withInst = deriveInkjet({ ...base, installation: 'Yes', installationPrice: '50', installationNote: 'Shopfront' })
    expect(withInst.installationCost).toBe(50)
    // 24 + 2.4 + 50 = 76.40 -> drops 0.40 -> 76.00
    expect(withInst.total).toBe(76)
  })

  it('applies 10-sen floor rounding on Banner and Billboard', () => {
    const bn = deriveInkjet({
      ...defaultInkjetState('Banner'),
      unit: '12',
      width: '6',
      height: '2',
      qty: '1',
      printType: 'Solvent Ink 720 Dpi',
      material: 'Tarpaulin 380gsm',
      finishing: '4 Eyelet with String',
      design: 'No',
      stringFoldCount: '2',
      stringOutsideFt: '1',
    })
    // Gross 26.08 -> 10-sen floor drops 0.08 -> 26.00
    expect(bn.finishingTotal).toBe(2.08)
    expect(bn.roundingDiscount).toBe(0.08)
    expect(bn.total).toBe(26)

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
    // White space 31 sqft × RM 0.60 (380gsm) × 0.7 Billboard = 13.02; gross 413.02 -> 10-sen floor -> 413.00
    expect(bb.finishingTotal).toBe(13.02)
    expect(bb.roundingDiscount).toBe(0.02)
    expect(bb.total).toBe(413)
  })

  it('enforces Poster 2in/6in minimums, 144 sq in total minimum (pLow), Canvas rounding, and lead time', () => {
    // 5×5 in qty 1 -> 6×12 = 72 sq in < 144 -> blocked until qty 2
    const p1 = deriveInkjet({
      ...defaultInkjetState('Poster'),
      unit: '1',
      width: '5',
      height: '5',
      qty: '1',
      printType: 'UV Ink 1200 Dpi',
      material: 'Synthetic Paper 180micron',
      design: 'No',
    })
    expect(p1.posterLowArea).toBe(true)
    expect(p1.posterMinQtyNeeded).toBe(2)
    expect(p1.ready).toBe(false)

    // qty 2 -> 144 sq in OK, min order 4 sqft -> 4 × 5.20 = 20.80, lead time 2-3 working days
    const p2 = deriveInkjet({ ...defaultInkjetState('Poster'), unit: '1', width: '5', height: '5', qty: '2', printType: 'UV Ink 1200 Dpi', material: 'Synthetic Paper 180micron', design: 'No' })
    expect(p2.ready).toBe(true)
    expect(p2.billedTotalArea).toBe(4)
    expect(p2.minOrderBoard).not.toBeNull()
    expect(p2.leadTimeText).toBe('2-3 working days (ready design only)')

    // Canvas 400micron: 25×37 in rounds up to 36×42 in (10.5 sqft >= 9 min)
    const cv = deriveInkjet({
      ...defaultInkjetState('Poster'),
      unit: '1',
      width: '25',
      height: '37',
      qty: '1',
      printType: 'UV Ink 1200 Dpi',
      material: 'Canvas 400micron',
      design: 'No',
    })
    expect(cv.chargedWidthIn).toBe(36)
    expect(cv.chargedHeightIn).toBe(42)
    expect(cv.billedTotalArea).toBe(10.5)
    expect(cv.packagePrice).toBe(73.5)
    expect(cv.leadTimeText).toBe('5-7 working days (ready design only)')
  })

  it('prices Fabric (Cut To Size RM7.00 vs Stitching/Pocket RM7.50) and custom artwork guide', () => {
    const cut = deriveInkjet({
      ...defaultInkjetState('Fabric'),
      unit: '12',
      width: '3',
      height: '5',
      qty: '1',
      material: 'Pongee',
      finishing: 'Cut To Size',
      design: 'No',
    })
    expect(cut.ready).toBe(true)
    expect(cut.ratePerSqft).toBe(7)
    expect(cut.total).toBe(105)
    expect(cut.leadTimeText).toBe('2-3 working days (ready design only)')

    const pocket = deriveInkjet({
      ...defaultInkjetState('Fabric'),
      unit: '12',
      width: '3',
      height: '5',
      qty: '1',
      material: 'Polymesh',
      finishing: '2in Pocket Left + 2 Tails',
      design: 'No',
      customerType: 'Agent',
    })
    expect(pocket.ratePerSqft).toBe(7.5)
    expect(pocket.total).toBe(112.5)
    expect(pocket.guideIntro).toContain('2in pocket is sewn on the left side, with 2 tails')
  })

  it('prices Magnetic Sheet 0.8mm (Magnet Only & UV 1200 Dpi, 48in roll limit, 4 sqft min)', () => {
    const magOnly = deriveInkjet({
      ...defaultInkjetState('Magnetic Sheet'),
      unit: '1',
      width: '24',
      height: '24',
      qty: '1',
      printType: 'No Print (Magnet Only)',
      material: 'Magnetic Sheet 0.8mm',
      design: 'No',
    })
    expect(magOnly.ready).toBe(true)
    expect(magOnly.ratePerSqft).toBe(4.6)
    expect(magOnly.packagePrice).toBe(18.4)
    expect(magOnly.total).toBe(18) // Retail cash < 50 sen drops 40 sen

    const magAgent = deriveInkjet({
      ...defaultInkjetState('Magnetic Sheet'),
      unit: '1',
      width: '24',
      height: '24',
      qty: '1',
      printType: 'No Print (Magnet Only)',
      material: 'Magnetic Sheet 0.8mm',
      design: 'No',
      customerType: 'Agent',
    })
    expect(magAgent.ratePerSqft).toBe(4.0)
    expect(magAgent.total).toBe(16)

    // Magnetic + UV tiers (<=4 -> 10.60 / 7.70, 4-11 -> 10.10 / 7.60, >11 -> 9.60 / 7.50)
    const uvSmall = deriveInkjet({
      ...defaultInkjetState('Magnetic Sheet'),
      unit: '1',
      width: '24',
      height: '24',
      qty: '1',
      printType: 'UV Ink 1200 Dpi',
      material: 'Magnetic Sheet 0.8mm',
      design: 'No',
    })
    expect(uvSmall.ratePerSqft).toBe(10.6)

    const uvBig = deriveInkjet({
      ...defaultInkjetState('Magnetic Sheet'),
      unit: '1',
      width: '48',
      height: '48',
      qty: '1',
      printType: 'UV Ink 1200 Dpi',
      material: 'Magnetic Sheet 0.8mm',
      design: 'No',
    })
    expect(uvBig.ratePerSqft).toBe(9.6)

    // Roll limit 48 in (both sides > 48 fails)
    const tooBig = deriveInkjet({
      ...defaultInkjetState('Magnetic Sheet'),
      unit: '1',
      width: '50',
      height: '50',
      qty: '1',
      printType: 'UV Ink 1200 Dpi',
      material: 'Magnetic Sheet 0.8mm',
      design: 'No',
    })
    expect(tooBig.widthExceedsMax).toBe(true)
    expect(tooBig.sizeValid).toBe(false)
  })

  it('prices Sticker suite: Label (Mirrorkote, Digital UV, Inkjet), Window Frosted Plot Cut & OWV Panels', () => {
    // Standard Mirrorkote: 50×50 mm, Gloss + Die Cut (gap 5mm), 100 pcs
    const mk = deriveInkjet({
      ...defaultInkjetState('Sticker'),
      stickerType: 'Label Sticker',
      stickerOption: 'Standard Mirrorkote',
      unit: '0.03937007874', // MM
      width: '50',
      height: '50',
      qty: '100',
      mkLaminate: 'gloss',
      mkDieCut: true,
      design: 'DX', // RM 5
    })
    expect(mk.ready).toBe(true)
    expect(mk.hideInstallation).toBe(true)
    expect(mk.allowedDesignCodes).toEqual(['No', 'DX', 'CU'])
    // floor((314.2+5)/55)=5, floor((466.6+5)/55)=8 -> cap 40 -> 3 sheets × (5+0.7+0.5=6.2) × 2.0 = 37.20 + 5.00 = 42.20 -> drops 0.20 = 42.00
    expect(mk.sheetCapacity.cap).toBe(40)
    expect(mk.sheetsNeeded).toBe(3)
    expect(mk.packagePrice).toBe(37.2)
    expect(mk.total).toBe(42)

    // Digital UV Label MOQ 50 sheets
    const uvLow = deriveInkjet({
      ...defaultInkjetState('Sticker'),
      stickerType: 'Label Sticker',
      stickerOption: 'Digital UV Label Sticker',
      stickerSubOption: 'Single Shape Labels',
      unit: '0.03937007874',
      width: '50',
      height: '50',
      qty: '100',
      material: 'Mirrorcoat White Sticker 80gsm',
      finishing: 'Sheet Form (Single Shape)',
      design: 'No',
    })
    expect(uvLow.ready).toBe(false)
    expect(uvLow.moqError).toContain('Minimum order is 50 sheets')

    // Window OWV oversized 60×96 in -> 48in panel split
    const owv = deriveInkjet({
      ...defaultInkjetState('Sticker'),
      stickerType: 'Window Sticker',
      stickerOption: 'One Way Vision Sticker',
      unit: '1',
      width: '60',
      height: '96',
      qty: '1',
      printType: 'UV Ink 1200 Dpi',
      material: 'One Way Vision Sticker 180 Micron',
      design: 'No',
    })
    expect(owv.ready).toBe(true)
    expect(owv.panelSplit).toEqual({ axis: 'w', count: 2, panelWIn: 30, panelHIn: 96 })
    expect(owv.ratePerSqft).toBe(6) // >10 sqft Retail

    // Window Frosted No Print + With Plot Cutting (24×24 in = 4 sqft @ 2.95 = 11.80 + plot 12×12 in = 1 sqft @ 4.00 = 15.80)
    const frosted = deriveInkjet({
      ...defaultInkjetState('Sticker'),
      stickerType: 'Window Sticker',
      stickerOption: 'Frosted Sticker',
      unit: '1',
      width: '24',
      height: '24',
      qty: '1',
      printType: 'No Print (Frosted Only)',
      material: 'Frosted Sticker 120micron',
      inkPrintOption: 'With Plot Cutting',
      plotCutW: '12',
      plotCutH: '12',
      design: 'No',
    })
    expect(frosted.ready).toBe(true)
    expect(frosted.plotCutValid).toBe(true)
    expect(frosted.plotCutFee).toBe(4)
    expect(frosted.packagePrice).toBe(14.8) // 4 sqft × 2.70 (Frosted no print, up to 4 sqft) + plot cut 4.00
    expect(frosted.total).toBe(14.8)
  })

  it('matches the client price seed (20 Dec 2026): own Agent prices, Clear floor / cap rates, Frosted tiers', () => {
    const sticker = (over: Partial<ReturnType<typeof defaultInkjetState>>) =>
      deriveInkjet({ ...defaultInkjetState('Sticker'), unit: '1', width: '24', height: '24', qty: '1', design: 'No', ...over })
    const white = (customerType: 'Retail' | 'Agent') => sticker({
      customerType, stickerType: 'Window Sticker', stickerOption: 'White Sticker',
      printType: 'UV Ink 1200 Dpi', material: 'IQ Blockout Sticker Matt (Grey Back) 120micron',
    })
    expect(white('Retail').ratePerSqft).toBe(6.4)
    expect(white('Agent').ratePerSqft).toBe(3.95) // seed Agent tier, up to 4 sqft

    const clear = (printType: string, inkPrintOption: string) => sticker({
      stickerType: 'Window Sticker', stickerOption: 'Clear Sticker', printType, material: 'Clear Sticker 100micron', inkPrintOption,
    })
    // 5 sqft minimum: RM30 ÷ 5 = 6.00 per sqft, between the floor and cap rates
    expect(clear('Eco Solvent Ink 1440 Dpi', 'Normal Print').ratePerSqft).toBe(3.15) // cap rate (floor 3.00)
    expect(clear('Epson Ink 1440 Dpi', 'With White Sticker Lamination').ratePerSqft).toBe(6.2) // floor 6.20, cap 6.50

    const frostedAgent = sticker({
      customerType: 'Agent', stickerType: 'Window Sticker', stickerOption: 'Frosted Sticker',
      printType: 'No Print (Frosted Only)', material: 'Frosted Sticker 120micron', inkPrintOption: 'With Plot Cutting', plotCutW: '12', plotCutH: '12',
    })
    expect(frostedAgent.ratePerSqft).toBe(2.3) // seed Agent, up to 4 sqft
    expect(frostedAgent.plotCutFee).toBe(3.5)
  })

  it('matches README1212 worked examples for Floor, Vehicle & Roadtax sheet auto best-fit', () => {
    // Floor Sticker Eco Cut To Size: 10 pcs 6×6 in, Floor Matt Lamination 200micron -> 24×34 (1 sheet, 6 sqft × 8.70 = RM 52.20? Wait: let's check README §23)
    // README §23: 10 pcs 6×6in Eco Cut To Size Indoor Matt (3.03×2.30=6.95 × 6 sqft = 41.70)!
    const fl10 = deriveInkjet({
      ...defaultInkjetState('Sticker'),
      stickerType: 'Floor Sticker',
      stickerOption: 'Cut To Size',
      unit: '1',
      width: '6',
      height: '6',
      qty: '10',
      printType: 'Eco Solvent Ink 1440 Dpi',
      material: 'IQ Blockout Sticker Matt (White Back) 120micron',
      lamination: 'Indoor Matt Lam 55micron',
      design: 'No',
    })
    expect(fl10.ready).toBe(true)
    expect(fl10.effectiveStdSheet).toBe('24"(H) × 34"(W)')
    expect(fl10.sheetsNeeded).toBe(1)
    expect(fl10.ratePerSqft).toBe(6.95)
    expect(fl10.packagePrice).toBe(41.7)

    // Floor 100 pcs 6×6in -> auto picks 36"(H) × 48"(W), 3 sheets (36 sqft × 6.95 = RM 250.20)
    const fl100 = deriveInkjet({
      ...defaultInkjetState('Sticker'),
      stickerType: 'Floor Sticker',
      stickerOption: 'Cut To Size',
      unit: '1',
      width: '6',
      height: '6',
      qty: '100',
      printType: 'Eco Solvent Ink 1440 Dpi',
      material: 'IQ Blockout Sticker Matt (White Back) 120micron',
      lamination: 'Indoor Matt Lam 55micron',
      design: 'No',
    })
    expect(fl100.effectiveStdSheet).toBe('36"(H) × 48"(W)')
    expect(fl100.sheetsNeeded).toBe(3)
    expect(fl100.packagePrice).toBe(250.2)

    // Vehicle Die-Cut Pages: 10 pcs 6×6in UV White -> RM 32.40 (6 sqft × 5.40)
    const vehUv = deriveInkjet({
      ...defaultInkjetState('Sticker'),
      stickerType: 'Vehicle Sticker',
      stickerOption: 'Car Sticker',
      stickerSubOption: 'Die-Cut Pages',
      unit: '1',
      width: '6',
      height: '6',
      qty: '10',
      printType: 'UV Ink 1200 Dpi',
      material: 'IQ Blockout Sticker Matt (White Back) 120micron',
      design: 'No',
    })
    expect(vehUv.ready).toBe(true)
    expect(vehUv.packagePrice).toBe(32.4)

    // Vehicle Die-Cut with Transfer Tape: Polymeric -> 9.11 × 2.30 = 20.95 × 6 sqft = RM 125.70
    const vehTape = deriveInkjet({
      ...defaultInkjetState('Sticker'),
      stickerType: 'Vehicle Sticker',
      stickerOption: 'Car Sticker',
      stickerSubOption: 'Die-Cut with Transfer Tape',
      unit: '1',
      width: '6',
      height: '6',
      qty: '10',
      printType: 'Epson Ink 1440 Dpi',
      material: 'Polymeric Bubble Free Stk Gloss 85micron',
      lamination: 'Polymeric Super Clear Gloss Lam 85micron',
      design: 'No',
    })
    expect(vehTape.ready).toBe(true)
    expect(vehTape.packagePrice).toBe(125.7)

    // Roadtax Sticker: Kiss-Cut Singles, 2 Layer, 10 pcs 4×4 in -> 12"(H) × 33"(W) (3 sqft × 9.75 = RM 29.25)
    const rt = deriveInkjet({
      ...defaultInkjetState('Sticker'),
      stickerType: 'Roadtax Sticker',
      stickerOption: 'Kiss-Cut Singles',
      unit: '1',
      width: '4',
      height: '4',
      qty: '10',
      printType: 'UV Ink 1200 Dpi',
      material: 'Roadtax Sticker (Transparent) 180micron',
      inkPrintOption: 'With White Ink, 2 Layer (1 Side Printing)',
      design: 'No',
    })
    expect(rt.ready).toBe(true)
    expect(rt.hideInstallation).toBe(true)
    expect(rt.effectiveStdSheet).toBe('12"(H) × 33"(W)')
    expect(rt.ratePerSqft).toBe(9.75)
    expect(rt.packagePrice).toBe(29.25)
  })

  it('applies live Admin overrides for existing & new Fabric / Magnetic / Sticker levers', () => {
    const customPrices = {
      'inkjet.rate.solvent720.hi': 2.0,
      'inkjet.mat.tarp380': 0.5,
      'inkjet.agent_disc.hi': 0.4,
      'inkjet.lopo_pct': 20,
      'inkjet.finish.eyelet': 0.5,
      'inkjet.tripod.retail': 40,
      'inkjet.design.w1': 8,
      'inkjet.fabric.cut': 8.0,
      'inkjet.magnetic.cost': 2.5,
    }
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
    // sub0 = 30 + 0.5 + 8 + 80 = 118.50; LO/PO 20% = 23.70; total = 142.20 (no ringgit drop on LO/PO!)
    expect(res.creditSurcharge).toBe(23.7)
    expect(res.total).toBe(142.2)

    const fab = deriveInkjet(
      { ...defaultInkjetState('Fabric'), unit: '12', width: '2', height: '5', qty: '1', material: 'Pongee', finishing: 'Cut To Size', design: 'No' },
      null,
      customPrices,
    )
    expect(fab.ratePerSqft).toBe(8)
    expect(fab.total).toBe(80)

    const mag = deriveInkjet(
      { ...defaultInkjetState('Magnetic Sheet'), unit: '1', width: '24', height: '24', qty: '1', printType: 'No Print (Magnet Only)', material: 'Magnetic Sheet 0.8mm', design: 'No' },
      null,
      customPrices,
    )
    // 2.5 * 2.2 = 5.50
    expect(mag.ratePerSqft).toBe(5.5)
  })
})

describe('Admin rates of 0', () => {
  it('a 0 print rate or markup falls back to the default; a 0 Agent discount is kept', () => {
    const cfg = resolveInkjetConfig({ 'inkjet.rate.uv1200.lo': 0, 'inkjet.fabric.cut': 0, 'inkjet.agent_disc.lo': 0 })
    expect(cfg.base['UV Ink 1200 Dpi'][0]).toBe(3.9)
    expect(cfg.agentDiscLo).toBe(0)
  })
})
