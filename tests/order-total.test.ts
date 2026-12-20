import { describe, expect, it } from 'vitest'
import { orderTotal, type OrderTotalInput } from '../src/lib/pricing/order-total'
import { deriveSticker } from '../src/lib/pricing/sticker-client'

const base: OrderTotalInput = { subtotal: 0, customer: 'Retail', payment: 'cash', lopoPct: 15, ringgitRounding: true }
const t = (o: Partial<OrderTotalInput>) => orderTotal({ ...base, ...o })

describe('Order total module', () => {
  it.each([
    // subtotal, customer, payment, ringgit, total, rounding discount
    [60.77, 'Retail', 'cash', true, 60.7, 0.07], // 77 sen kept, 7 sen dropped
    [60.4, 'Retail', 'cash', true, 60, 0.4], // under 50 sen dropped to the ringgit
    [60.4, 'Retail', 'cash', false, 60.4, 0], // Banner family: 10 sen only
    [50.57, 'Agent', 'cash', true, 50.5, 0.07], // Agent: 10 sen only
    [21, 'Retail', 'lo', true, 24.1, 0.05], // 21.00 + 15% 3.15 = 24.15, no ringgit drop on LO/PO
    [21, 'Agent', 'lo', true, 21, 0], // Agent never pays the surcharge
  ] as const)('%s %s %s ringgit=%s -> %s', (subtotal, customer, payment, ringgitRounding, total, disc) => {
    const r = t({ subtotal, customer, payment, ringgitRounding })
    expect(r.total).toBe(total)
    expect(r.roundingDiscount).toBeCloseTo(disc)
  })

  it('uses the LO/PO % it is given', () => {
    expect(t({ subtotal: 100, payment: 'lo', lopoPct: 20 }).surcharge).toBe(20)
    expect(t({ subtotal: 100, payment: 'lo', lopoPct: 0 }).total).toBe(100)
  })

  it('deposit note: full payment below RM30, else 50% deposit', () => {
    expect(t({ subtotal: 29.9 }).payNote).toBe('Orders below RM30 require full payment.')
    expect(t({ subtotal: 60.77 }).payNote).toBe('50% deposit required: RM 30.35, balance RM 30.35.')
  })

  it('the Sticker page follows the Admin LO/PO % (shared with Inkjet)', () => {
    const r = deriveSticker({
      cat: 'Sticker + Printed + Cut', mat: 'IQ Blockout Sticker Matt (White Back) 120micron', gcol: '', gfin: '',
      ptype: 'Eco Solvent Ink 1440 Dpi', lam: 'Indoor Matt Lam 55micron', opt: '', app: '', fin: 'Cut To Size',
      unit: '1', w: 12, h: 12, q: 1, pct: '', ctype: 'Retail', pay: 'lo', design: 'No', addf: 0, dbrief: '',
      inst: 'No', instp: 0, instn: '', custom: NaN, lopoPct: 20,
    })
    expect(r.sur).toBeCloseTo(4.2) // 21.00 × 20%
    expect(r.tot).toBe(25.2)
  })
})
