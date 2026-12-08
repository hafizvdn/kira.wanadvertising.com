import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildQuotePdf, quotePdfName } from '@/lib/quote-pdf'

const line = { item: 'Banner (Tarpaulin)', spec: ['6 × 2 ft', 'Eyelet'], qty: 2, unitPrice: 36, total: 72 }

describe('quotation PDF', () => {
  it.each(['en', 'ms'] as const)('builds a PDF with the item, total and address (%s)', async (lang) => {
    const blob = await buildQuotePdf(line, { no: 'Q-20261208-1200', date: new Date(Date.UTC(2026, 11, 8)), validityDays: 14, lang })
    const text = Buffer.from(await blob.arrayBuffer()).toString('latin1')
    expect(text.startsWith('%PDF')).toBe(true)
    expect(text).toContain('Banner \\(Tarpaulin\\)') // PDF escapes brackets
    expect(text).toContain('RM 72.00')
    expect(text).toContain('Jalan Sultan Sulaiman')
    expect(text).toContain('Q-20261208-1200')
    expect(text).toContain(lang === 'ms' ? 'JUMLAH' : 'TOTAL')
  })
  it('names the file after the quote number', () => {
    expect(quotePdfName('Q-1')).toBe('WAN-Quotation-Q-1.pdf')
  })
})

describe('quotation PDF logo', () => {
  it('embeds the logo image when given', async () => {
    const png = 'data:image/png;base64,' + readFileSync('public/wan-logo.png').toString('base64')
    const meta = { no: 'Q-1', date: new Date(), validityDays: 14, lang: 'en' as const }
    const withLogo = Buffer.from(await (await buildQuotePdf(line, { ...meta, logo: png })).arrayBuffer()).toString('latin1')
    const without = Buffer.from(await (await buildQuotePdf(line, meta)).arrayBuffer()).toString('latin1')
    expect(withLogo).toContain('/Subtype /Image')
    expect(without).not.toContain('/Subtype /Image')
  })
})
