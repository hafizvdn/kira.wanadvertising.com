import { COPY, type Lang } from './i18n'
import { COMPANY, type QuoteLine } from './quote'

export interface QuotePdfMeta {
  no: string
  date: Date
  validityDays: number
  lang: Lang
  /** PNG data URL of the logo (white + yellow), drawn on a black tile like wanadvertising.com. */
  logo?: string | null
}

/** The website logo as a data URL for the PDF; null if it can't be loaded (the PDF is still made). */
export async function loadLogo(url = '/wan-logo.png'): Promise<string | null> {
  try {
    const blob = await (await fetch(url)).blob()
    return await new Promise((res) => {
      const r = new FileReader()
      r.onload = () => res(String(r.result))
      r.onerror = () => res(null)
      r.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

const BRAND: [number, number, number] = [255, 204, 8]
const CREAM: [number, number, number] = [255, 247, 220]
const INK: [number, number, number] = [36, 36, 36]
const MUTED: [number, number, number] = [110, 110, 110]

export const quotePdfName = (no: string) => `WAN-Quotation-${no}.pdf`

/** A4 PDF of the quotation (same content as the printed Quote page), drawn as text so it stays sharp and small. */
export async function buildQuotePdf(line: QuoteLine, meta: QuotePdfMeta): Promise<Blob> {
  const { jsPDF } = await import('jspdf') // loaded only when a PDF is made
  const t = COPY[meta.lang]
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const L = 15
  const R = 195
  const W = R - L
  const ink = (c: [number, number, number]) => doc.setTextColor(c[0], c[1], c[2])

  // Header: logo tile + brand label + company details (left), QUOTATION / no / date (right)
  let bx = L
  if (meta.logo) {
    doc.setFillColor(0, 0, 0).roundedRect(L, 12, 14, 14, 2.5, 2.5, 'F')
    doc.addImage(meta.logo, 'PNG', L + 2, 12 + (14 - 10 * 253 / 400) / 2, 10, 10 * 253 / 400)
    bx = L + 17
  }
  doc.setFont('helvetica', 'bold').setFontSize(16)
  const brandW = doc.getTextWidth(COMPANY.name) + 6
  doc.setFillColor(...BRAND).roundedRect(bx, 14, brandW, 10, 2, 2, 'F')
  ink(INK)
  doc.text(COMPANY.name, bx + 3, 21)

  doc.setFont('helvetica', 'bold').setFontSize(18)
  doc.text(t.quoteHeading, R, 20, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(10)
  doc.text(`No: ${meta.no}`, R, 27, { align: 'right' })
  const date = meta.date.toLocaleDateString(meta.lang === 'ms' ? 'ms-MY' : 'en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
  doc.text(`${t.quoteDate} ${date}`, R, 32, { align: 'right' })

  doc.setFontSize(8.5)
  ink(MUTED)
  const details = [
    ...doc.splitTextToSize(COMPANY.address, 115),
    `${COMPANY.phone} · ${COMPANY.email} · ${COMPANY.web}`,
    COMPANY.ssm,
  ]
  let y = 30
  for (const d of details) { doc.text(d, L, y); y += 4.2 }

  y = Math.max(y, 36) + 3
  doc.setDrawColor(...BRAND).setLineWidth(1.2).line(L, y, R, y)

  // Table header
  y += 7
  const cQty = 125
  const cUnit = 160
  doc.setFillColor(...CREAM).rect(L, y, W, 9, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(9.5)
  ink(INK)
  doc.text(t.quoteItem, L + 3, y + 6)
  doc.text(t.quoteQty, cQty, y + 6, { align: 'right' })
  doc.text(t.quoteUnitRm, cUnit, y + 6, { align: 'right' })
  doc.text(t.quoteTotalRm, R - 3, y + 6, { align: 'right' })

  // The line item: name, spec lines, numbers
  y += 15
  doc.setFont('helvetica', 'bold').setFontSize(10.5)
  const itemLines: string[] = doc.splitTextToSize(line.item, cQty - L - 25)
  doc.text(itemLines, L + 3, y)
  doc.setFont('helvetica', 'normal').setFontSize(10)
  doc.text(String(line.qty), cQty, y, { align: 'right' })
  doc.text(line.unitPrice.toFixed(2), cUnit, y, { align: 'right' })
  doc.text(line.total.toFixed(2), R - 3, y, { align: 'right' })
  y += itemLines.length * 5
  doc.setFontSize(8.5)
  ink(MUTED)
  for (const s of line.spec) {
    const ls: string[] = doc.splitTextToSize(s, cQty - L - 25)
    doc.text(ls, L + 3, y)
    y += ls.length * 4.2
  }
  y += 2
  doc.setDrawColor(225, 225, 225).setLineWidth(0.3).line(L, y, R, y)

  // Total bar
  doc.setFillColor(...BRAND).rect(L, y, W, 11, 'F')
  ink(INK)
  doc.setFont('helvetica', 'bold').setFontSize(10)
  doc.text(t.quoteTotal, cUnit, y + 7.2, { align: 'right' })
  doc.setFontSize(13)
  doc.text(`RM ${line.total.toFixed(2)}`, R - 3, y + 7.5, { align: 'right' })

  // Terms + thanks
  y += 20
  if (line.paymentNote) {
    doc.setFont('helvetica', 'bold').setFontSize(9.5)
    doc.setTextColor(220, 38, 38)
    doc.text(`• ${line.paymentNote}`, L, y)
    y += 6
  }
  doc.setFont('helvetica', 'normal').setFontSize(9)
  ink(MUTED)
  for (const term of [`${t.quoteValidPrefix} ${meta.validityDays} ${t.quoteValidSuffix}`, t.quoteExcl, t.quoteArtwork]) {
    doc.text(`• ${term}`, L, y)
    y += 5
  }
  doc.text(`${t.quoteThanks} ${COMPANY.name}.`, 105, y + 10, { align: 'center' })

  return doc.output('blob')
}
