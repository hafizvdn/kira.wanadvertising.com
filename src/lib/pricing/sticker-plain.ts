/**
 * Plain stickers (no print) from the Sticker Calculator (README 16 Dec 2026):
 * "Sticker Only" and "Sticker + Plot Cut" (Grande Sheet). Agent = Retail less 20%, rounded to 5 sen.
 */

const round5Sen = (n: number) => Math.round(n * 20) / 20
export const agentRate = (retail: number) => round5Sen(retail * 0.8)

/** Retail RM/sqft. fw = roll width (in), fixed; min = minimum billed sqft per size. */
export const PLAIN_STICKERS: Record<string, { rate: number; fw: number; min: number; roll: string }> = {
  'Grande Sheet': { rate: 3.0, fw: 24, min: 2, roll: '2ft' },
  'IQ White Sticker Matt 80micron': { rate: 1.65, fw: 48, min: 4, roll: '4ft (1.27m)' },
  'IQ Blockout Sticker Matt (White Back) 120micron': { rate: 2.45, fw: 48, min: 4, roll: '4ft (1.27m)' },
  'IQ Blockout Sticker Matt (Grey Back) 120micron': { rate: 2.6, fw: 48, min: 4, roll: '4ft (1.27m)' },
  'Clear Sticker 100micron': { rate: 1.9, fw: 48, min: 4, roll: '4ft (1.27m)' },
  'Ultra Clear Sticker 100micron': { rate: 2.7, fw: 48, min: 4, roll: '4ft (1.27m)' },
  'Frosted Sticker 120micron': { rate: 2.95, fw: 48, min: 4, roll: '4ft (1.27m)' },
  'One Way Vision 180micron': { rate: 3.85, fw: 48, min: 4, roll: '4ft (1.27m)' },
  'Roadtax Sticker (Clear) (No Glue) 180micron': { rate: 3.25, fw: 48, min: 4, roll: '4ft (1.27m)' },
  'Reflective Sticker 280micron': { rate: 3.55, fw: 48, min: 4, roll: '4ft (1.24m)' },
  'Polymeric Bubble Free Stk Gloss 85micron': { rate: 4.15, fw: 54, min: 4.5, roll: '4.5ft (1.37m)' },
  'Coarse Aluminum Foil Sticker 420micron': { rate: 9.85, fw: 48, min: 4, roll: '4ft (1.27m)' },
}

/** Grande Sheet: White comes in Glossy only, Black in Matte only. */
export const GRANDE_FINISH = { White: 'Glossy', Black: 'Matte' } as const
export type GrandeColour = keyof typeof GRANDE_FINISH

/** Plot cut rate per sqft, sticker included (not added to the RM3.00 sheet rate). */
export const PLOT_CUT_RATES = { Small: 13, Big: 10 } as const
export type PlotCutType = keyof typeof PLOT_CUT_RATES

export interface PlainResult {
  valid: boolean
  error: string | null
  widthIn: number
  chargedHIn: number
  area: number // actual charged area before minimum (sqft, all pieces)
  billed: number // after minimum
  minApplied: boolean
  rate: number
  total: number
}

const whole = (q: number) => Number.isSafeInteger(q) && q >= 1

/** Sticker Only: width locked to the roll; height ≥ 12in, rounded up in 6in steps. */
export function calcStickerOnly(material: string, heightIn: number, qty: number, agent: boolean): PlainResult {
  const m = PLAIN_STICKERS[material]
  const rate = agent ? agentRate(m.rate) : m.rate
  const ok = Number.isFinite(heightIn) && heightIn >= 12 - 1e-9 && whole(qty)
  const chargedHIn = ok ? Math.ceil(heightIn / 6 - 1e-9) * 6 : 0
  const area = ok ? (m.fw * chargedHIn) / 144 * qty : 0
  const billed = ok ? Math.max(area, m.min) : 0
  return {
    valid: ok,
    error: ok || !(heightIn > 0) ? null : heightIn < 12 ? `Minimum sale is ${m.fw / 12}ft × 1ft. Height must be 12in (1ft) or more.` : null,
    widthIn: m.fw, chargedHIn, area, billed, minApplied: ok && billed > area + 1e-9, rate, total: rate * billed,
  }
}

/** Sticker + Plot Cut (Grande Sheet): actual W × H, height ≥ 1in, minimum 1 sqft. */
export function calcPlotCut(type: PlotCutType, widthIn: number, heightIn: number, qty: number, agent: boolean): PlainResult & { roll: string } {
  const rate = agent ? agentRate(PLOT_CUT_RATES[type]) : PLOT_CUT_RATES[type]
  const ok = widthIn > 0 && Number.isFinite(widthIn) && heightIn >= 1 - 1e-9 && Number.isFinite(heightIn) && whole(qty)
  const area = ok ? (widthIn * heightIn) / 144 * qty : 0
  const billed = ok ? Math.max(area, 1) : 0
  return {
    valid: ok,
    error: !ok && heightIn > 0 && heightIn < 1 ? 'Minimum height is 1in.' : null,
    widthIn, chargedHIn: heightIn, area, billed, minApplied: ok && billed > area + 1e-9, rate, total: rate * billed,
    roll: ok ? plotCutRoll(widthIn) : '',
  }
}

/** Roll choice for plot cut (does not change the price). */
export function plotCutRoll(widthIn: number): string {
  if (widthIn > 46 + 1e-9) {
    const n = widthIn <= 48 + 1e-9 ? 1 : Math.ceil(widthIn / 46 - 1e-9)
    return n > 1 ? `4ft roll (48in), ${n} panels joined (46in each)` : '4ft roll (48in), single piece'
  }
  const n = Math.ceil(widthIn / 23 - 1e-9)
  return n > 1 ? `2ft roll (24in), ${n} panels joined (23in each)` : '2ft roll (24in), single piece'
}
