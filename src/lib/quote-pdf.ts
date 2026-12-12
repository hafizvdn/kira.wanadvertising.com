import { COPY, type Lang } from './i18n'
import { addDays, COMPANY, quoteDateText, splitSpec, type QuoteCustomer, type QuoteLine } from './quote'

export interface QuotePdfMeta {
  no: string
  date: Date
  validityDays: number
  lang: Lang
  customer?: QuoteCustomer
  /** PNG data URL of the full WAN ADVERTISING logo (see LOGO_RATIO for its shape). */
  logo?: string | null
}

/** The website logo as a data URL for the PDF; null if it can't be loaded (the PDF is still made). */
export async function loadLogo(url = '/wan-logo-full.png'): Promise<string | null> {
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

const LOGO_RATIO = 144 / 764 // height / width of public/wan-logo-full.png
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

  // Header: full logo (or a text badge if it failed to load) + company details (left), QUOTATION / no / date (right)
  if (meta.logo) {
    doc.addImage(meta.logo, 'PNG', L, 11, 85, 85 * LOGO_RATIO)
  } else {
    doc.setFont('helvetica', 'bold').setFontSize(16)
    doc.setFillColor(...BRAND).roundedRect(L, 14, doc.getTextWidth(COMPANY.name) + 6, 10, 2, 2, 'F')
    ink(INK)
    doc.text(COMPANY.name, L + 3, 21)
  }

  doc.setFont('helvetica', 'bold').setFontSize(18)
  doc.text(t.quoteHeading, R, 20, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(10)
  doc.text(`No: ${meta.no}`, R, 27, { align: 'right' })
  doc.text(`${t.quoteDate} ${quoteDateText(meta.date, meta.lang)}`, R, 32, { align: 'right' })
  doc.text(`${t.quoteValidUntil} ${quoteDateText(addDays(meta.date, meta.validityDays), meta.lang)}`, R, 37, { align: 'right' })

  doc.setFontSize(8.5)
  ink(MUTED)
  const details = [
    ...doc.splitTextToSize(COMPANY.address, 115),
    `${COMPANY.phone} · ${COMPANY.email} · ${COMPANY.web}`,
    COMPANY.ssm,
  ]
  let y = 30
  for (const d of details) { doc.text(d, L, y); y += 4.2 }

  y = Math.max(y, 41) + 3
  doc.setDrawColor(...BRAND).setLineWidth(1.2).line(L, y, R, y)

  // Customer (only when filled in)
  const cust = meta.customer
  if (cust?.name || cust?.phone) {
    y += 7
    doc.setFont('helvetica', 'bold').setFontSize(7.5)
    ink(MUTED)
    doc.text(t.quotePreparedFor.toUpperCase(), L, y)
    if (cust.name) {
      y += 5.5
      doc.setFontSize(11)
      ink(INK)
      doc.text(cust.name, L, y)
    }
    if (cust.phone) {
      y += 5
      doc.setFont('helvetica', 'normal').setFontSize(9.5)
      ink(MUTED)
      doc.text(cust.phone, L, y)
    }
  }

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
  const labelW = 28
  for (const s of line.spec) {
    const [k, v] = splitSpec(s)
    if (v === null) {
      const ls: string[] = doc.splitTextToSize(k, cQty - L - 25)
      doc.text(ls, L + 3, y)
      y += ls.length * 4.2
      continue
    }
    const vs: string[] = doc.splitTextToSize(v, cQty - L - 25 - labelW)
    ink(MUTED)
    doc.text(k, L + 3, y)
    ink(INK)
    doc.text(vs, L + 3 + labelW, y)
    y += vs.length * 4.2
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

  // Acceptance: name & signature, date
  y += 24
  doc.setDrawColor(120, 120, 120).setLineWidth(0.3)
  doc.line(L, y, L + 95, y)
  doc.line(R - 55, y, R, y)
  doc.setFontSize(8)
  ink(MUTED)
  doc.text(t.quoteAcceptedBy, L, y + 4)
  doc.text(t.quoteAcceptDate, R - 55, y + 4)
  doc.text(`${t.quoteThanks} ${COMPANY.name}.`, 105, y + 16, { align: 'center' })

  // Contact band along the bottom of the page (same idea as the preview image)
  doc.setFillColor(17, 17, 17).rect(0, 282, 210, 15, 'F')
  doc.setFillColor(...BRAND).rect(0, 282, 210, 1.2, 'F')
  doc.setFont('helvetica', 'normal').setFontSize(9)
  doc.setTextColor(255, 255, 255)
  doc.text(COMPANY.contacts.map((c) => `${c.phone} (${c.name})`).join('   ·   '), L, 290.5)
  doc.setFont('helvetica', 'bold').setTextColor(...BRAND)
  doc.text(COMPANY.web, R, 290.5, { align: 'right' })

  return doc.output('blob')
}
