// Sticker Calculator, ported 1:1 from the client's file (sticker-calculator, 17 Dec 2026).
// Tables and maths are kept exactly as the client wrote them; deriveSticker() mirrors its update().

export const CATS = {
  'Sticker Only': { desc: 'Plain sticker, cut to size. No printing.', plot: false, print: false },
  'Sticker + Plot Cut': { desc: 'Grande Sheet with plot cutting. Enter the sheet width and height (no maximum, wide orders are joined). Minimum height 1in, minimum charge 1 sqft (12in x 12in). Small Plot Cutting RM 13.00 / sqft or Big Plot Cutting RM 10.00 / sqft (Agent less 20%). The rate includes the sticker.', plot: true, print: false },
  'Sticker + Printed + Cut': { desc: 'Printed sticker, cut to the selected finish.', plot: false, print: true },
} as const
export type Cat = keyof typeof CATS

import {
  ECO, EPS, FINS, LAMS, ORULES, RULES, UV, agentRate, plainRetailRate, plotCutRate, printedRetailRate, roundUp, uvMinimum,
  DEFAULT_MARKUP, type PlotType,
} from './sticker-cost'
export { ECO, EPS, FINS, LAMS, UV, type PlotType }
const E = 1e-9
const C1 = '1 Layer Print (CMYK)', W1 = '1 Layer Print (White)', WL = 'With White Sticker Lamination', L2 = '2 Layer Print (1 Side Printing)', L3 = '3 Layer Print (2 Side Printing)'
const FW2 = 'With White Ink, 2 Layer', FW3 = 'With White Ink, 3 Layer (2 Side Printing)'


export const MAT_PT: Record<string, string[]> = {
  'IQ White Sticker Matt 80micron': [ECO, UV, EPS],
  'IQ Blockout Sticker Matt (White Back) 120micron': [ECO, UV, EPS],
  'IQ Blockout Sticker Matt (Grey Back) 120micron': [ECO, UV, EPS],
  'Clear Sticker 100micron': [ECO, UV, EPS],
  'Ultra Clear Sticker 100micron': [ECO, UV, EPS],
  'Frosted Sticker 120micron': [UV],
  'Coarse Aluminum Foil Sticker 420micron': [UV, EPS],
}



export const MATERIALS: Record<Cat, string[]> = {
  'Sticker Only': Object.keys(ORULES), 'Sticker + Plot Cut': ['Grande Sheet'], 'Sticker + Printed + Cut': Object.keys(MAT_PT),
}
export const PTNOTE: Record<string, string> = {
  [ECO]: 'Colour lasts around 8 months. For indoor and outdoor use.',
  [UV]: 'Colour lasts around 24 months. For indoor and outdoor use.',
  [EPS]: 'Colour lasts around 24 months. For indoor and outdoor use.',
}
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

export const OPTM: Record<string, string[]> = {
  'Clear Sticker 100micron': [C1, WL], 'Ultra Clear Sticker 100micron': [C1, WL], 'Frosted Sticker 120micron': [C1, W1, FW2, FW3],
}
const OPTUV: Record<string, string[]> = { 'Clear Sticker 100micron': [C1, W1, WL, L2, L3], 'Ultra Clear Sticker 100micron': [C1, W1, WL, L2, L3] }

export const PCN = { Small: 'Small Plot Cutting', Big: 'Big Plot Cutting' } as const

export interface StickerInput {
  cat: Cat | ''; mat: string; gcol: '' | 'Black' | 'White'; gfin: '' | 'Matte' | 'Glossy'
  ptype: string; lam: string; opt: string; app: string; fin: string
  unit: string; w: number; h: number; q: number; pct: '' | PlotType
  ctype: 'Retail' | 'Agent'; pay: 'cash' | 'lo'; design: '' | 'No' | 'CU'; addf: number; dbrief: string
  inst: 'No' | 'Yes'; instp: number; instn: string
  /** Custom package price typed by staff (only used when no rate exists). NaN = empty. */
  custom: number
  /** Retail markup on supplier cost (Admin: inkjet.sticker.sheet_retail_mult). Default 2.30. */
  markup?: number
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
  const uvMin = printed && ptype === UV ? uvMinimum(s.mat) : undefined
  const minA = R ? uvMin ?? R.min : 0
  const curTA = R && valid && q >= 1 ? (cw * ch / 144) * q : 0
  const ca = R && valid && q >= 1 && !tooBig ? Math.max(curTA, pcx ? 1 : minA) : 0

  const rl = pcx && valid && wi > 0
    ? (wi > 46 + E ? { t: '4ft roll (48in)', n: wi <= 48 + E ? 1 : Math.ceil(wi / 46 - E), pw: 46 } : { t: '2ft roll (24in)', n: Math.ceil(wi / 23 - E), pw: 23 })
    : null
  const rlTxt = rl ? rl.t + (rl.n > 1 ? `, ${rl.n} panels joined (print-safe ${rl.pw}in each)` : ', single piece') : ''

  const option = isClr ? opt : needLam ? s.lam : ''
  const retail = sox ? plainRetailRate(s.mat) : printedRetailRate({ material: s.mat, printType: ptype, finishing: fin, option, area: curTA }, s.markup ?? DEFAULT_MARKUP)
  const agent = s.ctype === 'Agent'
  const rate = retail == null ? null : agent ? agentRate(retail) : retail
  const pcRate = pct ? plotCutRate(pct, agent) : 0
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
