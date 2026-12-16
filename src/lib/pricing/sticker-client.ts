// Sticker Calculator, ported 1:1 from the client's file (sticker-calculator, 17 Dec 2026).
// Tables and maths are kept exactly as the client wrote them; deriveSticker() mirrors its update().

export const CATS = {
  'Sticker Only': { desc: 'Plain sticker, cut to size. No printing.', plot: false, print: false },
  'Sticker + Plot Cut': { desc: 'Grande Sheet with plot cutting. Enter the sheet width and height (no maximum, wide orders are joined). Minimum height 1in, minimum charge 1 sqft (12in x 12in). Small Plot Cutting RM 13.00 / sqft or Big Plot Cutting RM 10.00 / sqft (Agent less 20%). The rate includes the sticker.', plot: true, print: false },
  'Sticker + Printed + Cut': { desc: 'Printed sticker, cut to the selected finish.', plot: false, print: true },
} as const
export type Cat = keyof typeof CATS

export const ECO = 'Eco Solvent Ink 1440 Dpi', UV = 'UV Ink 1200 Dpi', EPS = 'Epson Ink 1440 Dpi'

export const MAT_PT: Record<string, string[]> = {
  'IQ White Sticker Matt 80micron': [ECO, UV, EPS],
  'IQ Blockout Sticker Matt (White Back) 120micron': [ECO, UV, EPS],
  'IQ Blockout Sticker Matt (Grey Back) 120micron': [ECO, UV, EPS],
  'Clear Sticker 100micron': [ECO, UV, EPS],
  'Ultra Clear Sticker 100micron': [ECO, UV, EPS],
  'Frosted Sticker 120micron': [UV],
  'Coarse Aluminum Foil Sticker 420micron': [UV, EPS],
}

interface Rule { rolls: string; min: number; maxCut: number; steps: number[]; every: number; desc: string; fw?: number }
const STD = { rolls: '25, 36, 42, 50, 54 and 60in', min: 5, maxCut: 58, steps: [12, 18, 24, 30, 36, 42, 48, 49, 54, 60], every: 6 }
export const RULES: Record<string, Rule> = {
  'IQ White Sticker Matt 80micron': { ...STD, desc: 'Permanent vinyl with white glue. Face film 80mic, paper 100g. Outdoor and indoor use.' },
  'IQ Blockout Sticker Matt (White Back) 120micron': { ...STD, desc: 'Permanent vinyl with white glue. Face film 120mic, paper 140g. Outdoor and indoor use.' },
  'IQ Blockout Sticker Matt (Grey Back) 120micron': { ...STD, desc: 'Removable vinyl with grey glue. Face film 120mic, paper 140g. Outdoor and indoor use.' },
  'Clear Sticker 100micron': { ...STD, desc: 'Removable transparent PVC vinyl. Face film 100mic, paper 120g. Not Ultra Clear, about 70 to 80% clear. Outdoor and indoor use.' },
  'Ultra Clear Sticker 100micron': { ...STD, desc: 'Removable ultra clear PVC film. Face film 100mic, PET 50mic. About 99% clear. Outdoor and indoor use.' },
  'Frosted Sticker 120micron': { rolls: '36, 50 and 60in', min: 5, maxCut: 58, steps: [24, 36, 48, 49, 60], every: 12, desc: 'Frosted film. Face film 120mic, paper 120g. Outdoor and indoor use.' },
  'Coarse Aluminum Foil Sticker 420micron': { rolls: '50in', min: 16, maxCut: 48, steps: [24, 48, 49], every: 12, desc: 'For rough wall and road. Anti-scratch, sun-resistant. Face film 420mic, PET liner 80mic. Outdoor and indoor use.' },
}
const E = 1e-9
export const roundUp = (d: number, r: Rule) => d <= 6 + E ? 6 : (r.steps.find((x) => d <= x + E) || Math.ceil(d / r.every - E) * r.every)

const O4 = { rolls: '4ft (1.27m)', min: 4, maxCut: 48, steps: [12, 18, 24, 30, 36, 42, 48], every: 6 }
export const ORULES: Record<string, Rule> = {
  'Grande Sheet': { ...O4, min: 2, desc: 'Grande Sheet. White comes in Glossy only, Black in Matte only.' },
  'IQ White Sticker Matt 80micron': { ...O4, desc: 'Permanent vinyl with white glue. Face film 80mic.' },
  'IQ Blockout Sticker Matt (White Back) 120micron': { ...O4, desc: 'Permanent vinyl with white glue. Face film 120mic, paper 140g.' },
  'IQ Blockout Sticker Matt (Grey Back) 120micron': { ...O4, desc: 'Removable vinyl with grey glue. Face film 100mic, paper 120g.' },
  'Clear Sticker 100micron': { ...O4, desc: 'Removable transparent PVC vinyl. Face film 100mic, paper 120g. About 70 to 80% clear.' },
  'Ultra Clear Sticker 100micron': { ...O4, desc: 'Removable ultra clear PVC film. Face film 100mic, PET 50mic. About 99% clear.' },
  'Frosted Sticker 120micron': { ...O4, desc: 'Frosted film. Face film 120mic, paper 120g.' },
  'One Way Vision 180micron': { ...O4, desc: 'One way vision film. Face film 200mic, paper 120g.' },
  'Roadtax Sticker (Clear) (No Glue) 180micron': { ...O4, desc: 'Printable static cling, no glue. Face film 180mic, paper 160g.' },
  'Reflective Sticker 280micron': { ...O4, rolls: '4ft (1.24m)', desc: 'Reflective sticker. 280mic.' },
  'Polymeric Bubble Free Stk Gloss 85micron': { ...O4, rolls: '4.5ft (1.37m)', fw: 54, min: 4.5, desc: 'Full curved wrapping film, removable grey glue. Face film 85mic.' },
  'Coarse Aluminum Foil Sticker 420micron': { ...O4, desc: 'For rough wall and road. Anti-scratch, sun-resistant. Face film 420mic.' },
}
// Retail per sqft, Sticker Only (flat across area tiers)
export const ORATE: Record<string, number> = {
  'IQ White Sticker Matt 80micron': 1.65, 'IQ Blockout Sticker Matt (White Back) 120micron': 2.45, 'IQ Blockout Sticker Matt (Grey Back) 120micron': 2.60,
  'Clear Sticker 100micron': 1.90, 'Ultra Clear Sticker 100micron': 2.70, 'Frosted Sticker 120micron': 2.95, 'One Way Vision 180micron': 3.85,
  'Roadtax Sticker (Clear) (No Glue) 180micron': 3.25, 'Reflective Sticker 280micron': 3.55, 'Polymeric Bubble Free Stk Gloss 85micron': 4.15,
  'Coarse Aluminum Foil Sticker 420micron': 9.85, 'Grande Sheet': 3.00,
}

export const MATERIALS: Record<Cat, string[]> = {
  'Sticker Only': Object.keys(ORULES), 'Sticker + Plot Cut': ['Grande Sheet'], 'Sticker + Printed + Cut': Object.keys(MAT_PT),
}
export const PTNOTE: Record<string, string> = {
  [ECO]: 'Colour lasts around 8 months. For indoor and outdoor use.',
  [UV]: 'Colour lasts around 24 months. For indoor and outdoor use.',
  [EPS]: 'Colour lasts around 24 months. For indoor and outdoor use.',
}
export const LAMS = ['Indoor Matt Lam 55micron', 'Indoor Gloss Lam 55micron', 'Outdoor Matt Lam 100micron', 'Outdoor Gloss Lam 100micron', 'Floor Matt Lamination 200micron']
export const FINS = ['Cut To Size', 'Kiss-Cut Singles', 'Die-Cut with Transfer Tape']
export const APPS = ['Stick from Inside (Reverse)', 'Stick from Outside (No Reverse)']
export const GFIN = { White: 'Glossy', Black: 'Matte' } as const
export const UNITS = { '1': 'Inch', '12': 'Feet', '0.3937007874': 'CM', '0.03937007874': 'MM' } as const
const UNIT_AB: Record<string, string> = { '1': 'in', '12': 'ft', '0.3937007874': 'cm', '0.03937007874': 'mm' }

export function materialNote(cat: Cat | '', m: string): string {
  if (!cat || !m) return ''
  if (cat === 'Sticker + Printed + Cut') {
    const r = RULES[m]
    return r ? `${r.desc} Roll widths ${r.rolls}. Minimum order ${r.min} sqft per size, minimum size 1in, maximum die cut size ${r.maxCut}in. Sizes above 6in are rounded up to ${r.steps.join(', ')}in, above ${r.steps[r.steps.length - 1]}in every ${r.every}in. Not all materials can be printed at full actual size.` : ''
  }
  if (m === 'Grande Sheet') return 'Grande Sheet. White comes in Glossy only, Black in Matte only. Minimum sale 2ft (width) x 1ft (height).'
  const r = ORULES[m]
  if (!r) return ''
  const f = (r.fw || 48) / 12
  return `${r.desc} Roll ${r.rolls} only, so the width is fixed at ${f}ft. Minimum sale ${f}ft x 1ft; enter the height (length) only.`
}

// Supplier cost per sqft: SUP[material][print type][finishing][lamination or print option or 'none']
type Costs = Record<string, number>
const LT = (i: number, o: number, f: number): Costs => ({ [LAMS[0]]: i, [LAMS[1]]: i, [LAMS[2]]: o, [LAMS[3]]: o, [LAMS[4]]: f })
const N = (v: number): Costs => ({ none: v })
const C1 = '1 Layer Print (CMYK)', W1 = '1 Layer Print (White)', WL = 'With White Sticker Lamination', L2 = '2 Layer Print (1 Side Printing)', L3 = '3 Layer Print (2 Side Printing)'
const FW2 = 'With White Ink, 2 Layer', FW3 = 'With White Ink, 3 Layer (2 Side Printing)'
const CLR = (a: number, b: number): Costs => ({ [C1]: a, [WL]: b })
const CLRUV = (a: number, b: number, c: number, d: number): Costs => ({ [C1]: a, [W1]: a, [WL]: b, [L2]: c, [L3]: d })
const [CUT, KISS, TT] = FINS
export const SUP: Record<string, Record<string, Record<string, Costs>>> = {
  'IQ White Sticker Matt 80micron': {
    [ECO]: { [CUT]: LT(1.48, 1.79, 2.24), [KISS]: LT(3.08, 3.39, 3.84), [TT]: LT(4.78, 5.09, 5.54) },
    [UV]: { [CUT]: N(1.20), [KISS]: N(2.80) },
    [EPS]: { [CUT]: LT(2.34, 2.65, 3.10), [KISS]: LT(3.94, 4.25, 4.70), [TT]: LT(5.64, 5.95, 6.40) },
  },
  'IQ Blockout Sticker Matt (White Back) 120micron': {
    [ECO]: { [CUT]: LT(1.83, 2.14, 2.59), [KISS]: LT(3.43, 3.74, 4.19), [TT]: LT(5.13, 5.44, 5.89) },
    [UV]: { [CUT]: N(1.55), [KISS]: N(3.15) },
    [EPS]: { [CUT]: LT(2.69, 3.00, 3.45), [KISS]: LT(4.29, 4.60, 5.05), [TT]: LT(5.99, 6.30, 6.75) },
  },
  'IQ Blockout Sticker Matt (Grey Back) 120micron': {
    [ECO]: { [CUT]: LT(1.89, 2.20, 2.65), [KISS]: LT(3.49, 3.80, 4.25), [TT]: LT(5.19, 5.50, 5.95) },
    [UV]: { [CUT]: N(1.61), [KISS]: N(3.21) },
    [EPS]: { [CUT]: LT(2.73, 3.04, 3.49), [KISS]: LT(4.33, 4.64, 5.09), [TT]: LT(6.03, 6.34, 6.79) },
  },
  'Clear Sticker 100micron': {
    [ECO]: { [CUT]: CLR(1.31, 2.41), [KISS]: CLR(2.91, 4.01), [TT]: CLR(4.61, 5.71) },
    [UV]: { [CUT]: CLRUV(1.47, 2.57, 2.77, 4.07), [KISS]: CLRUV(3.07, 4.17, 4.37, 5.67) },
    [EPS]: { [CUT]: CLR(2.15, 3.25), [KISS]: CLR(3.75, 4.85), [TT]: CLR(5.45, 6.55) },
  },
  'Ultra Clear Sticker 100micron': {
    [ECO]: { [CUT]: CLR(1.50, 2.60), [KISS]: CLR(3.10, 4.20), [TT]: CLR(4.80, 5.90) },
    [UV]: { [CUT]: CLRUV(1.68, 2.78, 2.98, 4.28), [KISS]: CLRUV(3.28, 4.38, 4.58, 5.88) },
    [EPS]: { [CUT]: CLR(2.31, 3.41), [KISS]: CLR(3.91, 5.01), [TT]: CLR(5.61, 6.71) },
  },
  'Frosted Sticker 120micron': {
    [UV]: { [CUT]: { [C1]: 1.47, [W1]: 1.47, [FW2]: 2.77, [FW3]: 4.07 }, [KISS]: { [C1]: 3.07, [W1]: 3.07, [FW2]: 4.37, [FW3]: 5.67 } },
  },
  'Coarse Aluminum Foil Sticker 420micron': {
    [UV]: { [CUT]: N(7.60), [KISS]: N(9.20) }, [EPS]: { [CUT]: N(7.80), [KISS]: N(9.40) },
  },
}
export const OPTM: Record<string, string[]> = {
  'Clear Sticker 100micron': [C1, WL], 'Ultra Clear Sticker 100micron': [C1, WL], 'Frosted Sticker 120micron': [C1, W1, FW2, FW3],
}
const OPTUV: Record<string, string[]> = { 'Clear Sticker 100micron': [C1, W1, WL, L2, L3], 'Ultra Clear Sticker 100micron': [C1, W1, WL, L2, L3] }

const MK_RETAIL = 2.30, ADD_RETAIL = 2.00, AGENT_OFF = 0.20
type Tier = [number, number, number]
const CLB: Record<string, Tier> = { N: [5.5, 5.5, 5], WL: [6.75, 6.75, 6.25], L2: [7, 7, 6.5], L3: [8.5, 8.5, 8] }
const optK = (o: string) => /3 Layer/.test(o) ? 'L3' : /2 Layer/.test(o) ? 'L2' : /White Sticker Lam/.test(o) ? 'WL' : 'N'
const UVB: Record<string, { min: number; ref?: string; base?: (o: string) => Tier }> = {
  'IQ Blockout Sticker Matt (White Back) 120micron': { min: 4, base: () => [6, 5.5, 5] },
  'IQ Blockout Sticker Matt (Grey Back) 120micron': { min: 4, base: () => [6.4, 5.85, 5.3] },
  'IQ White Sticker Matt 80micron': { min: 4, ref: 'IQ Blockout Sticker Matt (White Back) 120micron' },
  'Coarse Aluminum Foil Sticker 420micron': { min: 16, base: () => [15.96, 15.96, 15.96] },
  'Clear Sticker 100micron': { min: 5, base: (o) => CLB[optK(o)] },
  'Ultra Clear Sticker 100micron': { min: 5, base: (o) => CLB[optK(o)].map((x) => x + 0.25) as Tier },
  'Frosted Sticker 120micron': { min: 4, base: (o) => CLB[optK(o) === 'WL' ? 'N' : optK(o)] },
}
export const PCRATE = { Small: 13, Big: 10 } as const
export const PCN = { Small: 'Small Plot Cutting', Big: 'Big Plot Cutting' } as const
export type PlotType = keyof typeof PCRATE
const r5 = (n: number) => Math.round(n * 20) / 20
const supAt = (m: string, f: string, k: string) => SUP[m]?.[UV]?.[f]?.[k] ?? null

export interface StickerInput {
  cat: Cat | ''; mat: string; gcol: '' | 'Black' | 'White'; gfin: '' | 'Matte' | 'Glossy'
  ptype: string; lam: string; opt: string; app: string; fin: string
  unit: string; w: number; h: number; q: number; pct: '' | PlotType
  ctype: 'Retail' | 'Agent'; pay: 'cash' | 'lo'; design: '' | 'No' | 'CU'; addf: number; dbrief: string
  inst: 'No' | 'Yes'; instp: number; instn: string
  /** Custom package price typed by staff (only used when no rate exists). NaN = empty. */
  custom: number
}

const fmt = (n: number) => String(+n.toFixed(2))
export const rm = (n: number) => 'RM ' + n.toFixed(2)

export function deriveSticker(s: StickerInput) {
  const c = s.cat ? CATS[s.cat] : null
  const printed = !!c?.print, plot = !!c?.plot
  const so = s.cat === 'Sticker Only', pcx = s.cat === 'Sticker + Plot Cut', sox = so || pcx
  const isGS = sox && s.mat === 'Grande Sheet'
  const gcol = isGS ? s.gcol : '', gfin = isGS ? s.gfin : ''
  const pct = plot ? s.pct : ''
  const ptypes = printed ? MAT_PT[s.mat] ?? [] : []
  const ptype = ptypes.includes(s.ptype) ? s.ptype : ptypes.length === 1 ? ptypes[0] : ''
  const opts = (ptype === UV && OPTUV[s.mat]) || OPTM[s.mat] || []
  const opt = opts.includes(s.opt) ? s.opt : ''
  const isClr = printed && !!OPTM[s.mat]
  const needLam = printed && !isClr && ptype !== UV && !s.mat.startsWith('Coarse')
  const noTT = ptype === UV || s.mat.startsWith('Coarse')
  const fins = noTT ? FINS.slice(0, 2) : FINS
  const fin = fins.includes(s.fin) ? s.fin : ''
  const wlOpt = opt === WL
  const apps = wlOpt ? APPS.slice(0, 1) : APPS
  const app = wlOpt ? APPS[0] : s.app
  const appNote = isClr && app ? (app.startsWith('Stick from Inside') ? 'Kindly reverse your artwork, as we are unable to do it for you. Please upload file in JPEG/TIFF.' : 'No reverse needed. Please upload file in JPEG/TIFF.') + (wlOpt ? ' White sticker lamination is stuck from inside only.' : '') : ''
  const design = so ? 'No' : s.design
  const u = +s.unit || 0
  const fw = isGS ? 24 : ORULES[s.mat]?.fw || 48
  // Sticker Only: width is fixed to the roll, shown in the chosen unit
  const w = so ? (u > 0 ? +(fw / u).toFixed(2) : NaN) : s.w
  const h = s.h, q = Math.floor(s.q)
  const valid = u > 0 && w > 0 && h > 0
  const un = UNITS[s.unit as keyof typeof UNITS] ?? ''
  const area = valid ? (w * u * h * u) / 144 : 0

  const R = printed ? RULES[s.mat] ?? null : sox ? ORULES[s.mat] ?? null : null
  const wi = w * u, hi = h * u
  const tooSmall = sox && !!R && valid && (pcx ? hi < 1 - E : hi < 12 - E || (isGS && wi < 24 - E))
  const gsWide = isGS && !pcx && valid && wi > 48 + E
  const tooBig = !!R && valid && (sox ? tooSmall || gsWide : fin !== 'Cut To Size' && hi > R.maxCut + E)
  const cw = R && valid ? (pcx ? wi : roundUp(wi, R)) : 0
  const ch = R && valid ? (pcx ? hi : roundUp(hi, R)) : 0
  const isUVp = printed && ptype === UV && !!UVB[s.mat]
  const minA = R ? (isUVp ? UVB[s.mat].min : R.min) : 0
  const curTA = R && valid && q >= 1 ? (cw * ch / 144) * q : 0
  const ca = R && valid && q >= 1 && !tooBig ? Math.max(curTA, pcx ? 1 : minA) : 0
  const tier = curTA > 11 + E ? 2 : curTA > 4 + E ? 1 : 0

  const rl = pcx && valid && wi > 0
    ? (wi > 46 + E ? { t: '4ft roll (48in)', n: wi <= 48 + E ? 1 : Math.ceil(wi / 46 - E), pw: 46 } : { t: '2ft roll (24in)', n: Math.ceil(wi / 23 - E), pw: 23 })
    : null
  const rlTxt = rl ? rl.t + (rl.n > 1 ? `, ${rl.n} panels joined (print-safe ${rl.pw}in each)` : ', single piece') : ''

  const key = isClr ? opt : needLam ? s.lam : 'none'
  const supRate = SUP[s.mat]?.[ptype]?.[fin]?.[key] || null
  const uvSell = () => {
    const u0 = UVB[s.mat], bm = u0.ref || s.mat
    let r = UVB[bm].base!(key)[tier]
    if (u0.ref) r += (supAt(s.mat, CUT, 'none')! - supAt(bm, CUT, 'none')!) * ADD_RETAIL
    if (fin !== CUT) {
      const c0 = supAt(s.mat, CUT, key), c1 = supAt(s.mat, fin, key)
      if (c0 == null || c1 == null) return null
      r += (c1 - c0) * ADD_RETAIL
    }
    return r5(r)
  }
  const retail = sox ? ORATE[s.mat] ?? null : isUVp ? (supRate != null ? uvSell() : null) : supRate ? r5(supRate * MK_RETAIL) : null
  const agent = s.ctype === 'Agent'
  const rate = retail == null ? null : agent ? r5(retail * (1 - AGENT_OFF)) : retail
  const pcRate = pct ? r5(PCRATE[pct] * (agent ? 1 - AGENT_OFF : 1)) : 0
  const priceOf = (a: number) => rate == null || !(a > 0) ? null : plot ? (pct ? pcRate * a : null) : rate * a

  const optOk = !R || (isClr ? !!opt && !!app : needLam ? !!s.lam : true)
  const specDone = !!c && !!s.mat && (!isGS || (!!gcol && !!gfin)) && (!printed || (!!ptype && optOk && !!fin)) && valid && q >= 1 && !tooBig && (!plot || !!pct)
  const auto = specDone && R ? priceOf(ca) : null
  const manual = auto == null && Number.isFinite(s.custom)
  const pk = auto ?? (manual ? s.custom : NaN)
  const pkOk = Number.isFinite(pk) && pk >= 0
  const dCu = design === 'CU'
  const df = dCu ? Math.max(0, s.addf || 0) : 0
  const ip = s.inst === 'Yes' ? Math.max(0, s.instp || 0) : 0
  const ready = specDone && !!design && (!dCu || s.addf > 0) && pkOk && (s.inst !== 'Yes' || ip > 0)

  const sub0 = (pkOk ? pk : 0) + df + ip
  const lo = s.ctype === 'Retail' && s.pay === 'lo'
  const sur = lo ? Math.round(sub0 * 15) / 100 : 0
  const gross = sub0 + sur, gc = Math.round(gross * 100), cents = gc % 100
  const d0 = s.ctype === 'Retail' && !lo && cents < 50 ? cents : 0
  const d5 = (gc - d0) % 10
  const disc = (d0 + d5) / 100, tot = (gc - d0 - d5) / 100
  const each = q >= 1 && pkOk ? pk / q : 0
  const payNote = tot < 30 ? 'Orders below RM30 require full payment.' : `50% deposit required: ${rm(tot / 2)}, balance ${rm(tot - tot / 2)}.`

  const matTxt = s.mat + (isGS && (gcol || gfin) ? ` (${[gcol, gfin].filter(Boolean).join(', ')})` : '')
  const fwFt = (R?.fw || 48) / 12
  const error = tooSmall
    ? (pcx ? 'Minimum height is 1in.' : isGS ? 'Minimum sale is 2ft x 1ft. The width is fixed at 2ft, so the height must be 1ft (12in) or more.' : `Minimum sale is ${fwFt}ft x 1ft. The width is fixed at ${fwFt}ft, so the height must be 1ft (12in) or more.`)
    : gsWide ? 'Width must be 4ft (48in) or less (4ft roll).'
    : tooBig ? `For ${fin} on this material, the height must be ${R!.maxCut}in or less. The width can be longer.` : ''
  const notSet = specDone && !!R && auto == null && !manual
  const note = ready
    ? (manual || auto == null ? 'Custom package price.' : `Rate ${rm(rate!)} / sqft × ${fmt(ca)} sqft charged area.`) + (df ? ` Includes design fee ${rm(df)}.` : '') + (disc ? ` Rounding discount ${rm(disc)} applied.` : '')
    : !c ? 'Select a category.' : !s.mat ? 'Select the material.' : isGS && !(gcol && gfin) ? 'Select the colour and finish.'
    : plot && !pct ? 'Select the plot cutting type.' : printed && !ptype ? 'Select the print type.'
    : printed && !optOk ? (isClr ? 'Select the print option and application.' : 'Select the lamination.')
    : printed && !fin ? 'Select the finishing.' : !u ? 'Select the unit.' : !valid ? 'Enter width and height.'
    : tooSmall ? (pcx ? 'Minimum height is 1in.' : isGS ? 'Minimum sale is 2ft x 1ft.' : `Minimum sale is ${fwFt}ft x 1ft.`)
    : tooBig ? 'Size is too big for this material.' : !(q >= 1) ? 'Enter the quantity.'
    : notSet ? 'Price for this combination is not set yet. Enter a custom package price in 02 Pricing.'
    : !pkOk ? 'Enter the package price in 02 Pricing.' : !design ? 'Choose whether design is needed.'
    : dCu && !(s.addf > 0) ? 'Enter the custom design price.' : 'Enter the installation price.'

  const rateTxt = R && rate != null ? (plot ? (pct ? `${PCN[pct]} ${rm(pcRate)}` : '—') : rm(rate)) + ' / sqft' : R && specDone ? 'Not set yet' : '—'
  const sizeTxt = valid ? `${fmt(w)} × ${fmt(h)} ${un}` : ''
  const optTxt = isClr ? [opt, app].filter(Boolean).join(' · ') : needLam ? s.lam : ''
  const designTxt = design === 'CU' ? 'Yes' : design === 'No' ? 'Not required' : ''
  const spec: [string, string][] = [
    ['Customer', s.ctype],
    ...(s.ctype === 'Retail' ? [['Payment', lo ? 'LO / PO (Credit Terms)' : 'Cash / Bank Transfer'] as [string, string]] : []),
    ['Category', s.cat], ['Material', matTxt],
    ...(printed ? [['Print type', ptype], ...(isClr ? [['Print option', opt], ['Application', app]] : needLam ? [['Lamination', s.lam]] : []), ['Finishing', fin]] as [string, string][] : []),
    ['Size', sizeTxt],
    ...(R && valid && !tooBig ? [['Charged size', `${fmt(cw)} × ${fmt(ch)} in`] as [string, string]] : []),
    ...(rl ? [['Roll', rlTxt] as [string, string]] : []),
    ...(pct ? [['Plot cut', PCN[pct]] as [string, string]] : []),
    ['Quantity', q >= 1 ? String(q) : ''], ['Design', designTxt],
  ]
  const prices: [string, string][] = [
    ['Package price', pkOk ? rm(pk) : ''],
    ['Design fee', dCu ? rm(df) : design === 'No' ? 'RM 0.00' : ''],
    ...(s.inst === 'Yes' ? [['Installation', rm(ip)] as [string, string]] : []),
    ...(ready && lo ? [['Credit surcharge (15%)', rm(sur)] as [string, string]] : []),
    ...(ready ? [['Subtotal', rm(gross)], ...(lo && !disc ? [] : [['Rounding discount', disc ? '− ' + rm(disc) : 'RM 0.00']])] as [string, string][] : []),
  ]
  // Lines for the quote (same order as the client's quote text)
  const quoteSpec = ready ? [
    `Category: ${s.cat}`, `Material: ${matTxt}`,
    ...(printed ? [`Print type: ${ptype}${PTNOTE[ptype] ? ` (${PTNOTE[ptype]})` : ''}`, ...(optTxt ? [(isClr ? 'Print option: ' : 'Lamination: ') + optTxt] : []), `Finishing: ${fin}`] : []),
    `Size: ${sizeTxt}`, ...(pct ? [`Plot cut: ${PCN[pct]}`] : []), ...(rl ? [`Roll: ${rlTxt}`] : []),
    `Printing: ${rm(pk)}`,
    `Design: ${dCu ? `Yes ${rm(df)}${s.dbrief.trim() ? ` (${s.dbrief.trim()})` : ''}` : 'Not required'}`,
    ...(s.inst === 'Yes' && ip ? [`Installation: ${rm(ip)}${s.instn.trim() ? ` (${s.instn.trim()})` : ''}`] : []),
    ...(lo ? [`Credit surcharge (LO/PO 15%): ${rm(sur)}`] : []),
    `Subtotal: ${rm(gross)}`, ...(disc ? [`Rounding discount: -${rm(disc)}`] : []),
  ] : []
  const storageKey = ['wanstk', s.ctype, s.cat, s.mat, gcol, gfin, ptype, s.lam, opt, app, fin, s.unit, w, h, q, '', '', pct].join('|')

  return {
    printed, plot, so, isGS, gcol, gfin, pct, ptypes, ptype, opts, opt, isClr, needLam, fins, fin, apps, app, appNote, design,
    w, valid, unitAb: UNIT_AB[s.unit] ?? '', wi, hi, area, cw, ch, ca, minA: pcx ? 1 : minA, minApplied: ca > 0 && curTA < (pcx ? 1 : minA) - E,
    rate, rateTxt, rl, rlTxt, error, specDone, auto, manual, pk, pkOk, df, ip, lo, sur, gross, disc, tot, each, ready, payNote, note,
    spec, prices, quoteSpec, matTxt, sizeTxt, storageKey,
  }
}
export type StickerResult = ReturnType<typeof deriveSticker>
