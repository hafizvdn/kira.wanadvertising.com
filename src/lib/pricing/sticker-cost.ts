// Sticker cost module: the one place for sticker prices (supplier costs, own UV base rates,
// Sticker Only list, plot cut fees, size rules, Retail markup and the Agent rule).
// Used by the Sticker page (sticker-client.ts) and Inkjet Wall / Window / Vehicle Cut stickers (inkjet-sticker.ts).
// Numbers come from the client's Sticker Calculator (17 Dec 2026). Names follow the client's file.

export const ECO = 'Eco Solvent Ink 1440 Dpi', UV = 'UV Ink 1200 Dpi', EPS = 'Epson Ink 1440 Dpi'

export interface Rule { rolls: string; min: number; maxCut: number; steps: number[]; every: number; desc: string; fw?: number }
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

export const LAMS = ['Indoor Matt Lam 55micron', 'Indoor Gloss Lam 55micron', 'Outdoor Matt Lam 100micron', 'Outdoor Gloss Lam 100micron', 'Floor Matt Lamination 200micron']
export const FINS = ['Cut To Size', 'Kiss-Cut Singles', 'Die-Cut with Transfer Tape']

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

/** Default Retail markup on supplier cost; the live value is the Admin rate inkjet.sticker.sheet_retail_mult. */
export const DEFAULT_MARKUP = 2.30
const ADD_RETAIL = 2.00, AGENT_OFF = 0.20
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
export type PlotType = keyof typeof PCRATE
const r5 = (n: number) => Math.round(n * 20) / 20
const supAt = (m: string, f: string, k: string) => SUP[m]?.[UV]?.[f]?.[k] ?? null

/** Agent = Retail less 20%, rounded to 5 sen (every sticker). */
export const agentRate = (retail: number) => r5(retail * (1 - AGENT_OFF))

/** Sticker Only (no print): Retail per sqft, or null if the material has no rate. */
export const plainRetailRate = (material: string): number | null => ORATE[material] ?? null

/** Cheapest Retail sticker rate, for the Home page "from" label. */
export const STICKER_FROM_RATE = Math.min(...Object.values(ORATE))

/** Plot cut fee per sqft (the rate includes the Grande Sheet). */
export const plotCutRate = (type: PlotType, agent: boolean) => agent ? agentRate(PCRATE[type]) : PCRATE[type]

/** Minimum charged sqft per size for UV prints with an own base rate (undefined: use the material's size rule). */
export const uvMinimum = (material: string): number | undefined => UVB[material]?.min

export interface PrintedRateQuery {
  material: string; printType: string; finishing: string
  /** Lamination or print option (client names); ignored for materials priced without one. */
  option: string
  /** Total sqft of the order, picks the UV area tier (over 4, over 11). */
  area: number
}

/**
 * Printed sticker, Retail per sqft. UV with an own base rate: base by area tier, plus supplier
 * differences × 2.00. Otherwise supplier cost × markup. Rounded to 5 sen; null = no price for this combination.
 */
export function printedRetailRate(q: PrintedRateQuery, markup = DEFAULT_MARKUP): number | null {
  const costs = SUP[q.material]?.[q.printType]?.[q.finishing]
  if (!costs) return null
  const key = 'none' in costs ? 'none' : q.option
  const cost = costs[key]
  if (!cost) return null
  const u = q.printType === UV ? UVB[q.material] : undefined
  if (!u) return r5(cost * markup)
  const tier = q.area > 11 + E ? 2 : q.area > 4 + E ? 1 : 0
  const bm = u.ref || q.material
  let r = UVB[bm].base!(key)[tier]
  if (u.ref) r += (supAt(q.material, CUT, 'none')! - supAt(bm, CUT, 'none')!) * ADD_RETAIL
  if (q.finishing !== CUT) {
    const c0 = supAt(q.material, CUT, key), c1 = supAt(q.material, q.finishing, key)
    if (c0 == null || c1 == null) return null
    r += (c1 - c0) * ADD_RETAIL
  }
  return r5(r)
}
