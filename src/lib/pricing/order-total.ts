// Order total module: the money rules after the subtotal, shared by Inkjet and the Sticker page.
// LO/PO surcharge (Retail only), Rounding discount, and the deposit note. See CONTEXT.md "Order total".

/** Default LO/PO surcharge %; the live value is the Admin rate inkjet.lopo_pct (Inkjet and Sticker page). */
export const DEFAULT_LOPO_PCT = 15

export interface OrderTotalInput {
  /** Package price plus finishing, design fee, tripod, installation: everything before the surcharge. */
  subtotal: number
  customer: 'Retail' | 'Agent'
  /** 'lo' = pay later (LO/PO): Retail pays the surcharge and gets no ringgit drop. */
  payment: 'cash' | 'lo'
  lopoPct: number
  /** Retail cash totals ending under RM0.50 drop to the ringgit. False for the Banner family. */
  ringgitRounding: boolean
}

export interface OrderTotal {
  surcharge: number
  roundingDiscount: number
  total: number
  payNote: string
}

const rm = (n: number) => `RM ${n.toFixed(2)}`

/** Works in whole cents so the 10 sen and ringgit rounding never drift on floating point. */
export function orderTotal({ subtotal, customer, payment, lopoPct, ringgitRounding }: OrderTotalInput): OrderTotal {
  const lo = customer === 'Retail' && payment === 'lo'
  const surcharge = lo ? Math.round(subtotal * lopoPct) / 100 : 0
  const gc = Math.round((subtotal + surcharge) * 100)
  const cents = gc % 100
  const d0 = customer === 'Retail' && ringgitRounding && !lo && cents < 50 ? cents : 0
  const d5 = (gc - d0) % 10
  const total = (gc - d0 - d5) / 100
  const payNote = total < 30
    ? 'Orders below RM30 require full payment.'
    : `50% deposit required: ${rm(total / 2)}, balance ${rm(total - total / 2)}.`
  return { surcharge, roundingDiscount: (d0 + d5) / 100, total, payNote }
}
