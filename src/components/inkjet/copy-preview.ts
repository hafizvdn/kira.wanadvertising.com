import type { InkjetDerived, InkjetSpecState } from '@/lib/pricing/inkjet'

export function buildInkjetSpecLine(state: InkjetSpecState, d: InkjetDerived): string {
  if (!d.sizeValid || !d.unitObj) return 'Fill in the specification step by step to see the preview.'
  const u = d.unitObj.inchesPerUnit
  const catLabel = state.category === 'Sticker' && d.sticker.type ? `Sticker · ${d.sticker.labelPath}` : state.category
  const sizePart = d.sticker.isMixedShape
    ? 'A4 sheet (mixed shapes)'
    : `${d.widthNum} × ${d.heightNum} ${d.unitObj.label} (W × H)${
        d.wsTopIn > 0
          ? ` print, ${+(d.widthNum + (2 * d.wsSideIn) / u).toFixed(2)} × ${+(d.heightNum + (2 * d.wsTopIn) / u).toFixed(2)} ${d.unitObj.label} with ${d.isPocketBand ? 'pocket blank' : 'white space'}`
          : ''
      }`
  return [
    catLabel,
    sizePart,
    d.hideOrientation ? null : state.orientation,
    d.hidePrintType ? null : d.effectivePrintType || null,
    d.hideMaterial ? null : d.effectiveMaterial || null,
    d.hideFinishing ? null : d.effectiveFinishing || null,
    d.mkAddOnLabel || null,
    d.sticker.isMixedShape ? null : `${d.actualAreaPerPc.toFixed(2)} sqft / pc`,
  ].filter(Boolean).join(' · ')
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const PHONES = ['013-402 7669', '011-1103 8075', '011-1021 6969']

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

async function svgToImage(svgEl: SVGSVGElement): Promise<{ img: HTMLImageElement; w: number; h: number }> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement
  const vb = svgEl.viewBox.baseVal
  const w = vb && vb.width > 0 ? vb.width : svgEl.clientWidth || 540
  const h = vb && vb.height > 0 ? vb.height : svgEl.clientHeight || 290
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', String(w))
  clone.setAttribute('height', String(h))
  // Normalize text colors for light A4 paper export
  clone.querySelectorAll('text').forEach((t) => {
    if (t.classList.contains('dark:fill-foreground')) t.setAttribute('fill', '#242424')
  })
  const xml = new XMLSerializer().serializeToString(clone)
  const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml))
  if (!img) throw new Error('svg-render')
  return { img, w, h }
}

export async function renderPreviewPngBlob(
  svgEl: SVGSVGElement,
  state: InkjetSpecState,
  d: InkjetDerived,
): Promise<Blob> {
  const [{ img, w, h }, logo] = await Promise.all([
    svgToImage(svgEl),
    loadImage('/wan-logo.png'),
  ])

  const PW = 1123
  const PH = 794
  const scale = 2
  const cv = document.createElement('canvas')
  cv.width = PW * scale
  cv.height = PH * scale
  const g = cv.getContext('2d')!
  g.scale(scale, scale)
  g.imageSmoothingQuality = 'high'

  // Background
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, PW, PH)

  // Header brand badge + logo
  const F = 'Poppins, Arial, sans-serif'
  if (logo) {
    const logoH = 54
    const logoW = logoH * (logo.naturalWidth / Math.max(1, logo.naturalHeight))
    const tileW = logoW + 22
    const cx = PW / 2
    const totalW = tileW + 14 + 260
    const startX = cx - totalW / 2
    g.fillStyle = '#111111'
    g.beginPath()
    g.roundRect(startX, 28, tileW, 66, 12)
    g.fill()
    g.drawImage(logo, startX + 11, 34, logoW, logoH)
    g.fillStyle = '#facc15'
    g.beginPath()
    g.roundRect(startX + tileW + 14, 34, 260, 54, 10)
    g.fill()
    g.fillStyle = '#111111'
    g.font = `800 22px ${F}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('WAN ADVERTISING', startX + tileW + 14 + 130, 62)
  } else {
    g.fillStyle = '#facc15'
    g.beginPath()
    g.roundRect(PW / 2 - 160, 32, 320, 56, 12)
    g.fill()
    g.fillStyle = '#111111'
    g.font = `800 24px ${F}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('WAN ADVERTISING', PW / 2, 60)
  }

  // Main preview card container
  g.fillStyle = '#f7f7f5'
  g.beginPath()
  g.roundRect(32, 122, 1059, 600, 18)
  g.fill()

  // Category title + Sticker subtitle
  const cat = (state.category || 'Preview').toUpperCase()
  g.textBaseline = 'alphabetic'
  g.textAlign = 'left'
  g.fillStyle = '#111111'
  let titleFs = 26
  g.font = `800 ${titleFs}px ${F}`
  const tw = g.measureText(cat).width
  if (tw > 380) {
    titleFs = Math.floor((26 * 380) / tw)
    g.font = `800 ${titleFs}px ${F}`
  }
  g.fillText(cat, 56, 162)
  const subType = state.category === 'Sticker' && d.sticker.type ? d.sticker.type : ''
  if (subType) {
    g.font = `600 15px ${F}`
    g.fillStyle = '#555555'
    g.fillText(subType, 57, 185)
  }

  // Right-aligned spec bar (auto-shrinking to 1 line)
  const sizeTxt = d.sticker.isMixedShape
    ? 'A4 (mixed)'
    : d.unitObj ? `${d.widthNum} × ${d.heightNum} ${d.unitObj.abbr}` : '—'
  const matVal = (d.hideMaterial ? 'Standard Mirrorkote' : d.effectiveMaterial || '—')
    + (d.sticker.isMixedShape ? '' : ` · ${d.actualAreaPerPc.toFixed(2)} sqft / pc`)
  const items: [string, string][] = [
    ['Size:', sizeTxt],
    ...(!d.hidePrintType && d.effectivePrintType ? [['Print type:', d.effectivePrintType] as [string, string]] : []),
    ['Material:', matVal],
    ['Quantity:', d.qtyValid ? String(d.qtyNum) : '—'],
    ...(!d.hideFinishing && d.effectiveFinishing ? [['Finishing:', d.effectiveFinishing] as [string, string]] : []),
  ]
  g.font = `800 ${titleFs}px ${F}`
  const avail = 1075 - (56 + g.measureText(cat).width + 28)
  let fz = 13.5
  let seg: { l: string; v: string; a: number; b: number }[] = []
  let totW = 0
  for (; fz >= 8.5; fz -= 0.5) {
    seg = items.map(([k, v]) => {
      g.font = `700 ${fz}px ${F}`
      const a = g.measureText(`${k} `).width
      g.font = `400 ${fz}px ${F}`
      return { l: `${k} `, v, a, b: g.measureText(v).width }
    })
    totW = seg.reduce((s, x, i) => s + x.a + x.b + (i ? 12 : 0), 0)
    if (totW <= avail) break
  }
  let sx = 1075 - totW
  for (let i = 0; i < seg.length; i++) {
    if (i) sx += 12
    const s = seg[i]
    g.textAlign = 'left'
    g.fillStyle = '#111111'
    g.font = `700 ${fz}px ${F}`
    g.fillText(s.l, sx, 160)
    g.fillStyle = '#222222'
    g.font = `400 ${fz}px ${F}`
    g.fillText(s.v, sx + s.a, 160)
    sx += s.a + s.b
  }

  // Centered SVG preview
  const top = subType ? 200 : 184
  const bot = 674
  const aw = 1003
  const ah = bot - top
  const sc = Math.min(aw / w, ah / h, 1.8)
  const dw = w * sc
  const dh = h * sc
  g.drawImage(img, 32 + (1059 - dw) / 2, top + (ah - dh) / 2, dw, dh)

  // Bottom spec caption
  let cap = buildInkjetSpecLine(state, d)
  let cf = 14
  g.fillStyle = '#555555'
  g.textAlign = 'center'
  g.font = `400 ${cf}px ${F}`
  while (cf > 8 && g.measureText(cap).width > aw) {
    cf -= 0.5
    g.font = `400 ${cf}px ${F}`
  }
  if (g.measureText(cap).width > aw) {
    while (cap.length > 10 && g.measureText(`${cap}…`).width > aw) cap = cap.slice(0, -1)
    cap += '…'
  }
  g.fillText(cap, PW / 2, bot + 26)

  // Black & yellow footer with all 3 phone numbers
  g.fillStyle = '#111111'
  g.fillRect(0, 735, PW, 59)
  g.fillStyle = '#facc15'
  g.fillRect(0, 735, PW, 4)

  const drawPhoneIcon = (cx: number) => {
    g.fillStyle = '#25d366'
    g.beginPath()
    g.arc(cx, 766, 11, 0, Math.PI * 2)
    g.fill()
    g.save()
    g.translate(cx - 6.8, 759)
    g.scale(0.58, 0.58)
    g.fillStyle = '#ffffff'
    g.fill(new Path2D('M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z'))
    g.restore()
  }

  g.textBaseline = 'middle'
  g.font = `500 13.5px ${F}`
  g.textAlign = 'left'
  let px = 46
  for (const ph of PHONES) {
    drawPhoneIcon(px)
    g.fillStyle = '#ffffff'
    g.fillText(ph, px + 17, 767)
    px += 17 + g.measureText(ph).width + 26
  }

  g.fillStyle = '#ffffff'
  g.textAlign = 'center'
  g.fillText('wanadvertising.com', PW * 0.72, 767)

  const now = new Date()
  g.textAlign = 'right'
  g.fillText(`${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`, 1078, 767)

  return new Promise((resolve, reject) => {
    cv.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))), 'image/png')
  })
}

export async function copyPreviewImage(
  svgEl: SVGSVGElement,
  state: InkjetSpecState,
  d: InkjetDerived,
): Promise<{ copied: boolean; fallbackUrl?: string }> {
  const blob = await renderPreviewPngBlob(svgEl, state, d)
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      return { copied: true }
    }
  } catch { /* fall through to image modal */ }
  return { copied: false, fallbackUrl: URL.createObjectURL(blob) }
}
