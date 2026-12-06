import { COPY, type Lang } from './i18n'
import { money } from './units'

export interface QuoteLine {
  item: string
  spec: string[]
  qty: number
  unitPrice: number
  total: number
}

export const COMPANY = {
  name: 'WAN ADVERTISING',
  tagline: 'Print & Signs',
  // TODO: fill in real details
  address: 'Address line, City, State',
  phone: '+60 1X-XXX XXXX',
  ssm: 'SSM: XXXXXXXX-X',
  web: 'wanadvertising.com',
}

export const quoteNumber = (d = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0')
  return `Q-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`
}

export function quoteText(line: QuoteLine, validityDays = 14, lang: Lang = 'en'): string {
  const t = COPY[lang]
  return [
    `*${COMPANY.name}* — ${t.quoteTextTitle}`,
    '',
    `*${line.item}*`,
    ...line.spec.map((s) => `• ${s}`),
    `• ${t.quoteTextQty}: ${line.qty}`,
    '',
    `${t.quoteTextUnit}: ${money(line.unitPrice)}`,
    `*${t.quoteTextTotal}: ${money(line.total)}*`,
    '',
    `_${t.quoteTextValid} ${validityDays} ${t.quoteTextDays}_`,
  ].join('\n')
}

export const whatsappUrl = (text: string, phone = '') =>
  `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`

const QUOTE_KEY = 'wan-current-quote'
export const saveQuote = (l: QuoteLine) => sessionStorage.setItem(QUOTE_KEY, JSON.stringify(l))
export const loadQuote = (): QuoteLine | null => {
  try { return JSON.parse(sessionStorage.getItem(QUOTE_KEY) ?? 'null') } catch { return null }
}
