import { toInches, UNITS, type Unit } from '@/lib/units'
import type { DesignObject } from './design-model'
import { raised } from './design-model'

export interface BoardSpec {
  width: number
  height: number
  unit: Unit
  isLightboard: boolean
  direct: boolean
  hasSteelFrame: boolean
  steelFrameIn: number
  boxDepthIn: number
  objectMode: boolean
  ledOn: boolean
  darkMode: boolean
}

export interface ThreeHit {
  index: number
  x: number
  y: number
  skew: number
  bw: number
  bh: number
  ex: number
  ey: number
}

export interface SnapGuides {
  x?: boolean
  y?: boolean
}

export type HandleHit = 'resize' | 'rotate' | null

const VIEW_ANGLE = 0.35

const fmt = (v: number) => Number(v.toFixed(2)).toString()

function boardFeet(spec: BoardSpec): { feetW: number; feetH: number; depthFt: number } {
  const feetW = Math.max(0.001, toInches(spec.width || 1, spec.unit) / 12)
  const feetH = Math.max(0.001, toInches(spec.height || 1, spec.unit) / 12)
  const depthFt = spec.isLightboard
    ? spec.boxDepthIn / 12
    : spec.hasSteelFrame
      ? spec.steelFrameIn / 12
      : spec.direct
        ? 0
        : 0.02
  return { feetW, feetH, depthFt }
}

/** Resize the 2D artboard canvas to match the signboard's aspect ratio (clamped 0.02–50). */
export function resizeBoardCanvas(canvas: HTMLCanvasElement, width: number, height: number): void {
  const ratio = Math.max(0.02, Math.min(50, (width || 1) / (height || 1)))
  const nextW = Math.round(ratio >= 1 ? 1600 : 1600 * ratio)
  const nextH = Math.round(ratio >= 1 ? 1600 / ratio : 1600)
  if (canvas.width !== nextW) canvas.width = nextW
  if (canvas.height !== nextH) canvas.height = nextH
}

function getImage(images: Record<string, HTMLImageElement>, src: string, onLoad: () => void): HTMLImageElement {
  let im = images[src]
  if (!im) {
    im = new Image()
    images[src] = im
    im.onload = onLoad
    im.src = src
  }
  return im
}

/**
 * Draw the 2D front artboard. Mutates each object's pixel `bounds` [w, h] before rotation
 * so hit-testing and real-world measurements stay exact. Pass `clean = true` for PNG export.
 */
export function drawFront(
  canvas: HTMLCanvasElement,
  objects: DesignObject[],
  bg: string,
  sel: number,
  spec: BoardSpec,
  images: Record<string, HTMLImageElement>,
  onImageLoad: () => void,
  clean = false,
  showCallouts = true,
  snapGuides?: SnapGuides,
): [number, number][] {
  const ctx = canvas.getContext('2d')
  if (!ctx) return []
  const W = canvas.width
  const H = canvas.height
  const base = Math.min(W, H)
  const { feetH } = boardFeet(spec)

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  if (!clean && spec.isLightboard && spec.ledOn) {
    const grad = ctx.createRadialGradient(W / 2, H / 2, base * 0.1, W / 2, H / 2, Math.max(W, H) * 0.65)
    grad.addColorStop(0, 'rgba(255, 248, 220, 0.12)')
    grad.addColorStop(1, 'rgba(255, 248, 220, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)
  }

  // Magnetic center alignment guides (shown while dragging near center)
  if (!clean && (snapGuides?.x || snapGuides?.y)) {
    ctx.save()
    ctx.strokeStyle = '#ffcc08'
    ctx.lineWidth = Math.max(2, base / 240)
    ctx.setLineDash([Math.max(8, base / 45), Math.max(6, base / 65)])
    ctx.beginPath()
    if (snapGuides.x) {
      ctx.moveTo(W / 2, 0)
      ctx.lineTo(W / 2, H)
    }
    if (snapGuides.y) {
      ctx.moveTo(0, H / 2)
      ctx.lineTo(W, H / 2)
    }
    ctx.stroke()
    ctx.restore()
  }

  const computedBounds: [number, number][] = []

  objects.forEach((o, i) => {
    ctx.save()
    ctx.translate(o.x * W, o.y * H)
    ctx.rotate((o.rot * Math.PI) / 180)
    const z = (o.size * base) / 100
    ctx.fillStyle = o.color
    let ww = z
    let hh = z
    const sx = o.sx || 1
    const sy = o.sy || 1
    ctx.scale(sx, sy)

    const depth =
      spec.objectMode && raised(o.material)
        ? Math.min(18, Math.max(1, ((o.thickness || 5) / 1000 / Math.max(0.001, feetH * 0.3048)) * H))
        : 0

    if (o.kind === 'text') {
      ctx.font = `${o.bold ? 'bold ' : ''}${z}px ${o.font}, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (depth) {
        ctx.fillStyle = '#777'
        for (let d = depth; d > 0; d -= 1) ctx.fillText(o.text, d * 0.6, d)
        ctx.fillStyle = o.color
      }
      ctx.fillText(o.text, 0, 0)
      ww = Math.max(z * 0.4, ctx.measureText(o.text).width)
      hh = z * 1.2
    } else if (o.kind === 'shape') {
      if (depth) {
        ctx.fillStyle = '#777'
        ctx.fillRect(-z / 2 + depth * 0.6, -z / 2 + depth, z, z)
        ctx.fillStyle = o.color
      }
      ctx.fillRect(-z / 2, -z / 2, z, z)
    } else if (o.src) {
      const im = getImage(images, o.src, onImageLoad)
      if (im.complete && im.naturalWidth) {
        hh = (z * im.naturalHeight) / im.naturalWidth
        ctx.drawImage(im, -z / 2, -hh / 2, z, hh)
      }
    }

    const bounds: [number, number] = [ww * sx, hh * sy]
    o.bounds = bounds
    computedBounds.push(bounds)
    ctx.restore()

    // Draw un-scaled crisp selection box + corner resize handles + top rotate knob
    if (i === sel && !clean) {
      drawSelectionChrome(ctx, o, W, H, base, bounds)
    }
  })

  if (!clean && showCallouts && spec.width > 0 && spec.height > 0) {
    drawFrontCallouts(ctx, W, H, canvas.getBoundingClientRect().width || 600, objects, sel, spec)
  }

  return computedBounds
}

function handleMetrics(base: number) {
  const r = Math.max(9, base * 0.022)
  const stem = Math.max(26, base * 0.065)
  return { r, stem }
}

function drawSelectionChrome(
  ctx: CanvasRenderingContext2D,
  o: DesignObject,
  W: number,
  H: number,
  base: number,
  bounds: [number, number],
) {
  const [bw, bh] = bounds
  const { r, stem } = handleMetrics(base)
  const lw = Math.max(2, base / 220)

  ctx.save()
  ctx.translate(o.x * W, o.y * H)
  ctx.rotate((o.rot * Math.PI) / 180)

  // Dashed bounding box
  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = lw
  ctx.setLineDash([lw * 3, lw * 2])
  ctx.strokeRect(-bw / 2, -bh / 2, bw, bh)
  ctx.setLineDash([])

  // Top rotate stem + circular knob
  ctx.beginPath()
  ctx.moveTo(0, -bh / 2)
  ctx.lineTo(0, -bh / 2 - stem)
  ctx.stroke()

  ctx.fillStyle = '#ffcc08'
  ctx.strokeStyle = '#1c1917'
  ctx.lineWidth = lw * 0.9
  ctx.beginPath()
  ctx.arc(0, -bh / 2 - stem, r * 0.95, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // 4 corner resize squares
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#0284c7'
  const corners: [number, number][] = [
    [-bw / 2, -bh / 2],
    [bw / 2, -bh / 2],
    [-bw / 2, bh / 2],
    [bw / 2, bh / 2],
  ]
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx - r * 0.75, cy - r * 0.75, r * 1.5, r * 1.5)
    ctx.strokeRect(cx - r * 0.75, cy - r * 0.75, r * 1.5, r * 1.5)
  }
  ctx.restore()
}

/** Hit-test the selected object's corner resize handles or top rotation knob in Front View. */
export function hitTestFrontHandle(
  nx: number,
  ny: number,
  canvasW: number,
  canvasH: number,
  o: DesignObject | null,
): HandleHit {
  if (!o?.bounds) return null
  const [bw, bh] = o.bounds
  const base = Math.min(canvasW, canvasH)
  const { r, stem } = handleMetrics(base)
  const hitR = r * 1.8

  const dx = (nx - o.x) * canvasW
  const dy = (ny - o.y) * canvasH
  const t = (-o.rot * Math.PI) / 180
  const lx = dx * Math.cos(t) - dy * Math.sin(t)
  const ly = dx * Math.sin(t) + dy * Math.cos(t)

  if (Math.hypot(lx, ly - (-bh / 2 - stem)) <= hitR) return 'rotate'

  const corners: [number, number][] = [
    [-bw / 2, -bh / 2],
    [bw / 2, -bh / 2],
    [-bw / 2, bh / 2],
    [bw / 2, bh / 2],
  ]
  for (const [cx, cy] of corners) {
    if (Math.hypot(lx - cx, ly - cy) <= hitR) return 'resize'
  }
  return null
}

function drawFrontCallouts(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  displayW: number,
  objects: DesignObject[],
  sel: number,
  spec: BoardSpec,
) {
  const u = UNITS[spec.unit].short
  const base = Math.min(W, H)
  const { r, stem } = handleMetrics(base)
  const scale = W / Math.max(260, displayW)
  const fs = 12 * scale
  const pad = 4 * scale

  ctx.save()
  ctx.font = `600 ${fs}px Poppins, Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  objects.forEach((o, i) => {
    const [bw, bh] = o.bounds || [0, 0]
    const t = (o.rot * Math.PI) / 180
    const x = o.x * W
    const y = o.y * H
    const ey = (Math.abs(Math.sin(t)) * bw + Math.abs(Math.cos(t)) * bh) / 2
    const suffix = spec.objectMode
      ? ` · ${o.material}${raised(o.material) ? ` · ${o.thickness || 5} mm` : ''}`
      : ''
    const label = `${fmt((bw / W) * spec.width)} ${u} × ${fmt((bh / H) * spec.height)} ${u}${suffix}`
    const boxW = ctx.measureText(label).width + pad * 2
    const lx = Math.max(boxW / 2, Math.min(W - boxW / 2, x))
    const handleClearance = i === sel ? stem + r * 1.5 : 0
    let ly = y - ey - handleClearance - fs / 2 - pad * 2
    if (ly < fs / 2 + pad) ly = y + ey + fs / 2 + pad * 2
    ly = Math.max(fs / 2 + pad, Math.min(H - fs / 2 - pad, ly))
    ctx.fillStyle = '#fff8dc'
    ctx.fillRect(lx - boxW / 2, ly - fs / 2 - pad, boxW, fs + pad * 2)
    ctx.fillStyle = '#242424'
    ctx.fillText(label, lx, ly, Math.max(1, W - pad * 2))
  })
  ctx.restore()
}

export function hitTestFront(
  nx: number,
  ny: number,
  canvasW: number,
  canvasH: number,
  objects: DesignObject[],
): number {
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i]
    const [bw, bh] = o.bounds || [0, 0]
    const dx = (nx - o.x) * canvasW
    const dy = (ny - o.y) * canvasH
    const t = (-o.rot * Math.PI) / 180
    const xx = dx * Math.cos(t) - dy * Math.sin(t)
    const yy = dx * Math.sin(t) + dy * Math.cos(t)
    if (Math.abs(xx) <= bw / 2 && Math.abs(yy) <= bh / 2) return i
  }
  return -1
}

function stageBackdrop(spec: BoardSpec): string {
  if (spec.isLightboard && spec.ledOn) return '#272623'
  return spec.darkMode ? '#181715' : '#e8e8e5'
}

function stageInk(spec: BoardSpec): string {
  if ((spec.isLightboard && spec.ledOn) || spec.darkMode) return '#fff8dc'
  return '#242424'
}

function stageLine(spec: BoardSpec): string {
  if ((spec.isLightboard && spec.ledOn) || spec.darkMode) return '#d6c89a'
  return '#75683e'
}

function drawPolygon(ctx: CanvasRenderingContext2D, points: [number, number][], color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  ctx.fill()
}

/** Draw the 3D oblique view with extruded objects, LED lighting glow, dimensions, and zoom. */
export function draw3D(
  altCanvas: HTMLCanvasElement,
  artCanvas: HTMLCanvasElement,
  objects: DesignObject[],
  bg: string,
  sel: number,
  spec: BoardSpec,
  images: Record<string, HTMLImageElement>,
  zoom: { scale: number; x: number; y: number },
): ThreeHit[] {
  const ac = altCanvas.getContext('2d')
  if (!ac) return []
  const W = altCanvas.width
  const H = altCanvas.height
  const hits: ThreeHit[] = []

  ac.clearRect(0, 0, W, H)
  ac.fillStyle = stageBackdrop(spec)
  ac.fillRect(0, 0, W, H)

  const { feetW, feetH, depthFt } = boardFeet(spec)
  const scale = Math.min(650 / feetW, 290 / feetH, 180 / Math.max(depthFt, 0.001))
  const bw = feetW * scale
  const bh = feetH * scale
  const d = depthFt * scale
  const dx = d * Math.cos(VIEW_ANGLE)
  const dy = -d * 0.55
  const skew = Math.sin(VIEW_ANGLE) * 0.2
  const x = (W - bw - dx) / 2 + 20
  const y = (H - bh - bw * skew - dy) / 2 - 8

  // Soft LED ambient halo behind lightboard or subtle drop shadow for standard boards
  if (spec.isLightboard && spec.ledOn) {
    const cx = x + bw / 2
    const cy = y + bh / 2 + (bw * skew) / 2
    const glow = ac.createRadialGradient(cx, cy, Math.min(bw, bh) * 0.25, cx, cy, Math.max(bw, bh) * 0.72)
    glow.addColorStop(0, 'rgba(255, 224, 102, 0.28)')
    glow.addColorStop(0.55, 'rgba(255, 204, 8, 0.1)')
    glow.addColorStop(1, 'rgba(255, 204, 8, 0)')
    ac.fillStyle = glow
    ac.fillRect(0, 0, W, H)
  } else {
    ac.save()
    ac.fillStyle = 'rgba(0,0,0,0.16)'
    ac.beginPath()
    ac.ellipse(x + bw / 2 + dx * 0.35, y + bh + (bw * skew) / 2 + 12, bw * 0.52, Math.max(8, bh * 0.06), 0, 0, Math.PI * 2)
    ac.fill()
    ac.restore()
  }

  if (d > 0.2) {
    drawPolygon(ac, [[x, y], [x + dx, y + dy], [x + bw + dx, y + bw * skew + dy], [x + bw, y + bw * skew]], '#777')
    drawPolygon(ac, [[x + bw, y + bw * skew], [x + bw + dx, y + bw * skew + dy], [x + bw + dx, y + bw * skew + dy + bh], [x + bw, y + bw * skew + bh]], '#454545')
  }

  ac.save()
  ac.setTransform(1, skew, 0, 1, x, y)
  ac.fillStyle = bg
  ac.fillRect(0, 0, bw, bh)

  ac.save()
  ac.beginPath()
  ac.rect(0, 0, bw, bh)
  ac.clip()
  ac.scale(bw / artCanvas.width, bh / artCanvas.height)

  const layer = document.createElement('canvas')
  layer.width = artCanvas.width
  layer.height = artCanvas.height
  const lc = layer.getContext('2d')

  const side = document.createElement('canvas')
  side.width = artCanvas.width
  side.height = artCanvas.height
  const sc = side.getContext('2d')

  objects.forEach((o, i) => {
    if (!lc || !sc) return
    const z = (o.size * Math.min(artCanvas.width, artCanvas.height)) / 100
    const im = o.src ? images[o.src] : undefined

    lc.clearRect(0, 0, layer.width, layer.height)
    lc.save()
    lc.translate(o.x * artCanvas.width, o.y * artCanvas.height)
    lc.rotate((o.rot * Math.PI) / 180)
    lc.scale(o.sx || 1, o.sy || 1)
    lc.fillStyle = o.color
    if (o.kind === 'text') {
      lc.font = `${o.bold ? 'bold ' : ''}${z}px ${o.font}, sans-serif`
      lc.textAlign = 'center'
      lc.textBaseline = 'middle'
      lc.fillText(o.text, 0, 0)
    } else if (o.kind === 'shape') {
      lc.fillRect(-z / 2, -z / 2, z, z)
    } else if (im && im.complete && im.naturalWidth) {
      const hh = (z * im.naturalHeight) / im.naturalWidth
      lc.drawImage(im, -z / 2, -hh / 2, z, hh)
    }
    lc.restore()

    const t = spec.objectMode && raised(o.material) ? Math.min(24, Math.max(1.5, (o.thickness || 5) * 0.65)) : 0
    const ex = ((-t * artCanvas.width) / bw) * 0.8
    const ey = ((t * artCanvas.height) / bh) * 0.55

    if (t) {
      sc.clearRect(0, 0, side.width, side.height)
      sc.globalCompositeOperation = 'source-over'
      sc.drawImage(layer, 0, 0)
      sc.globalCompositeOperation = 'source-atop'
      sc.fillStyle = 'rgba(0,0,0,0.45)'
      sc.fillRect(0, 0, side.width, side.height)
      const steps = Math.ceil(t * 2)
      for (let j = 1; j <= steps; j++) {
        const f = j / steps
        ac.drawImage(side, ex * f, ey * f)
      }
    }
    ac.drawImage(layer, ex, ey)
    hits.push({ index: i, x, y, skew, bw, bh, ex, ey })

    if (i === sel && o.bounds) {
      ac.save()
      ac.translate(o.x * artCanvas.width + ex, o.y * artCanvas.height + ey)
      ac.rotate((o.rot * Math.PI) / 180)
      ac.strokeStyle = '#38bdf8'
      ac.lineWidth = (2 * artCanvas.width) / bw
      ac.setLineDash([6, 4])
      ac.strokeRect(-o.bounds[0] / 2, -o.bounds[1] / 2, o.bounds[0], o.bounds[1])
      ac.restore()
    }
  })

  ac.restore()
  if (spec.isLightboard && spec.ledOn) {
    ac.fillStyle = '#fff8dc18'
    ac.fillRect(0, 0, bw, bh)
  }
  ac.restore()

  const u = UNITS[spec.unit].short
  const drawDim = (x1: number, y1: number, x2: number, y2: number, text: string, offset = 0) => {
    const vx = x2 - x1
    const vy = y2 - y1
    const len = Math.hypot(vx, vy) || 1
    const nx = -vy / len
    const ny = vx / len
    ac.save()
    ac.strokeStyle = stageLine(spec)
    ac.lineWidth = 1.5
    ac.beginPath()
    ac.moveTo(x1, y1)
    ac.lineTo(x2, y2)
    for (const [px, py] of [[x1, y1], [x2, y2]] as [number, number][]) {
      ac.moveTo(px - nx * 6, py - ny * 6)
      ac.lineTo(px + nx * 6, py + ny * 6)
    }
    ac.stroke()
    ac.restore()
    ac.fillStyle = stageInk(spec)
    ac.font = '600 17px Poppins, Arial, sans-serif'
    ac.textAlign = 'center'
    ac.fillText(text, (x1 + x2) / 2 + nx * offset, (y1 + y2) / 2 + ny * offset + 5)
  }

  drawDim(x, y + bh + 22, x + bw, y + bw * skew + bh + 22, `${fmt(spec.width)} ${u}`, 19)
  drawDim(x - 24, y, x - 24, y + bh, `${fmt(spec.height)} ${u}`, 45)
  if (spec.isLightboard || spec.hasSteelFrame) {
    drawDim(
      x + bw,
      y + bw * skew - 20,
      x + bw + dx,
      y + bw * skew + dy - 20,
      `${spec.isLightboard ? spec.boxDepthIn : spec.steelFrameIn} in`,
      -19,
    )
  }

  if (zoom.scale !== 1) {
    const zLayer = document.createElement('canvas')
    zLayer.width = W
    zLayer.height = H
    zLayer.getContext('2d')?.drawImage(altCanvas, 0, 0)
    ac.fillStyle = stageBackdrop(spec)
    ac.fillRect(0, 0, W, H)
    ac.drawImage(zLayer, zoom.x * (1 - zoom.scale), zoom.y * (1 - zoom.scale), W * zoom.scale, H * zoom.scale)
  }

  return hits
}

export function hitTest3D(
  px: number,
  py: number,
  artW: number,
  artH: number,
  objects: DesignObject[],
  hits: ThreeHit[],
  zoom: { scale: number; x: number; y: number },
): number {
  const ux = (px - zoom.x * (1 - zoom.scale)) / zoom.scale
  const uy = (py - zoom.y * (1 - zoom.scale)) / zoom.scale
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i]
    const o = objects[h.index]
    if (!o?.bounds) continue
    const fx = ux - h.x
    const fy = uy - h.y - fx * h.skew
    if (fx < 0 || fx > h.bw || fy < 0 || fy > h.bh) continue
    const dx = (fx * artW) / h.bw - o.x * artW - h.ex
    const dy = (fy * artH) / h.bh - o.y * artH - h.ey
    const t = (-o.rot * Math.PI) / 180
    const xx = dx * Math.cos(t) - dy * Math.sin(t)
    const yy = dx * Math.sin(t) + dy * Math.cos(t)
    if (Math.abs(xx) <= o.bounds[0] / 2 && Math.abs(yy) <= o.bounds[1] / 2) return h.index
  }
  return -1
}

/** Draw the cross-section side profile below the 3D view. */
export function drawSideProfile(
  sideCanvas: HTMLCanvasElement,
  artCanvas: HTMLCanvasElement,
  objects: DesignObject[],
  bg: string,
  spec: BoardSpec,
): void {
  const ac = sideCanvas.getContext('2d')
  if (!ac) return
  const W = sideCanvas.width
  const H = sideCanvas.height
  ac.clearRect(0, 0, W, H)
  ac.fillStyle = stageBackdrop(spec)
  ac.fillRect(0, 0, W, H)

  const { feetH, depthFt } = boardFeet(spec)
  const scale = Math.min(180 / feetH, 180 / Math.max(depthFt, 0.001))
  const bh = feetH * scale
  const d = depthFt * scale
  const x = W / 2 - d / 2
  const y = (H - bh) / 2

  if (!spec.direct) {
    ac.fillStyle = '#555'
    ac.fillRect(x, y, Math.max(1, d), bh)
    ac.fillStyle = bg
    ac.fillRect(x + d, y, 4, bh)
    if (spec.hasSteelFrame) {
      ac.strokeStyle = stageLine(spec)
      ac.beginPath()
      ac.moveTo(x, y - 12)
      ac.lineTo(x + d, y - 12)
      ac.moveTo(x, y - 17)
      ac.lineTo(x, y - 7)
      ac.moveTo(x + d, y - 17)
      ac.lineTo(x + d, y - 7)
      ac.stroke()
    }
  } else {
    ac.fillStyle = bg
    ac.fillRect(x - 4, y, 4, bh)
  }

  objects.forEach((o) => {
    const t = spec.objectMode && raised(o.material) ? ((o.thickness || 5) / 304.8) * scale : 0
    const a = (o.rot * Math.PI) / 180
    const b = o.bounds || [0, 0]
    const hh = ((Math.abs(Math.sin(a)) * b[0] + Math.abs(Math.cos(a)) * b[1]) / Math.max(1, artCanvas.height)) * bh
    ac.fillStyle = o.color
    ac.fillRect(x + d + (spec.direct ? 0 : 4), y + o.y * bh - hh / 2, Math.max(1.5, t), Math.max(2, hh))
  })

  ac.fillStyle = stageInk(spec)
  ac.font = '600 17px Poppins, Arial, sans-serif'
  ac.textAlign = 'center'
  const topLabel = spec.isLightboard
    ? `Box depth: ${spec.boxDepthIn} in`
    : spec.direct
      ? 'Direct wall mount — no backing board'
      : spec.hasSteelFrame
        ? `Steel frame: ${spec.steelFrameIn} in (excluding board)`
        : 'Side profile (illustrative)'
  ac.fillText(topLabel, W / 2, 34)
  ac.fillText(
    `${fmt(spec.height)} ${UNITS[spec.unit].short} height · Object thickness shown in list below`,
    W / 2,
    H - 18,
  )
}

/** Draw the 5-layer animated Lightboard exploded assembly view. */
export function drawExploded(
  altCanvas: HTMLCanvasElement,
  artCanvas: HTMLCanvasElement,
  objects: DesignObject[],
  bg: string,
  spec: BoardSpec,
  images: Record<string, HTMLImageElement>,
  spreadPct: number,
  showLabels = true,
): void {
  const ac = altCanvas.getContext('2d')
  if (!ac) return
  const W = altCanvas.width
  const H = altCanvas.height
  ac.clearRect(0, 0, W, H)
  ac.fillStyle = stageBackdrop(spec)
  ac.fillRect(0, 0, W, H)

  const { feetW: fw, feetH: fh } = boardFeet(spec)
  const spread = spreadPct / 100
  const scale = Math.min(570 / fw, 230 / fh)
  const bw = fw * scale
  const bh = fh * scale
  const sk = Math.sin(VIEW_ANGLE) * 0.2
  const gap = spread * 92
  const gy = (gap * 0.55) / Math.cos(VIEW_ANGLE)
  const depth = Math.max(9, Math.min(65, ((spec.boxDepthIn / 12) * bw) / fw))
  const x = (W - bw + gap * 4 - depth) / 2
  const y = (H - bh - gy * 4 - bw * sk) / 2

  const plane = (i: number, fn: () => void) => {
    ac.save()
    ac.setTransform(1, sk, 0, 1, x - i * gap, y + i * gy)
    fn()
    ac.restore()
  }
  const rect = (rx: number, ry: number, rw: number, rh: number, col: string | CanvasGradient) => {
    ac.fillStyle = col
    ac.fillRect(rx, ry, rw, rh)
  }
  const slab = (rx: number, ry: number, rw: number, rh: number, rd: number, face: string | CanvasGradient, top: string, side: string) => {
    drawPolygon(ac, [[rx, ry], [rx + rd, ry - rd * 0.6], [rx + rw + rd, ry - rd * 0.6], [rx + rw, ry]], top)
    drawPolygon(ac, [[rx + rw, ry], [rx + rw + rd, ry - rd * 0.6], [rx + rw + rd, ry + rh - rd * 0.6], [rx + rw, ry + rh]], side)
    rect(rx, ry, rw, rh, face)
  }
  const metal = (ry: number, rh: number) => {
    const g = ac.createLinearGradient(0, ry, 0, ry + rh)
    g.addColorStop(0, '#f2f4f5')
    g.addColorStop(0.25, '#aeb5bb')
    g.addColorStop(0.6, '#737b83')
    g.addColorStop(1, '#d4d9dc')
    return g
  }

  // Layer 0: Mild Steel Frame + Aluminium Casing
  plane(0, () => {
    slab(0, 0, bw, bh, depth, '#44484c', '#858b90', '#555b61')
    rect(8, 8, bw - 16, bh - 16, '#a2a6aa')
    for (let i = 1; i < 4; i++) slab((bw * i) / 4, 8, 6, bh - 16, 5, '#4b5055', '#92979c', '#292e33')
    slab(8, bh / 2, bw - 16, 6, 5, '#4b5055', '#92979c', '#292e33')
    slab(0, 0, bw, 8, depth, metal(0, 8), '#a9afb4', '#555b61')
    slab(0, bh - 8, bw, 8, depth, metal(bh - 8, 8), '#a9afb4', '#555b61')
    slab(0, 8, 8, bh - 16, depth, '#727980', '#bfc5ca', '#42484e')
    slab(bw - 8, 8, 8, bh - 16, depth, '#727980', '#bfc5ca', '#42484e')
  })

  // Layer 1: LED Lights
  plane(1, () => {
    for (let i = 1; i <= 4; i++) {
      const yy = (bh * i) / 5
      const g = ac.createLinearGradient(0, yy - 5, 0, yy + 5)
      g.addColorStop(0, '#8b9195')
      g.addColorStop(0.3, spec.ledOn ? '#fffef0' : '#eee')
      g.addColorStop(0.65, spec.ledOn ? '#fff8dc' : '#c9ced0')
      g.addColorStop(1, '#777d82')
      rect(12, yy - 5, bw - 24, 10, g)
      rect(12, yy - 5, 9, 10, metal(yy - 5, 10))
      rect(bw - 21, yy - 5, 9, 10, metal(yy - 5, 10))
      ac.fillStyle = '#b6b2a0'
      ac.beginPath()
      ac.ellipse(12, yy, 2.5, 5, 0, 0, Math.PI * 2)
      ac.fill()
    }
  })

  // Layer 2: 6mm Polycarbonate sheet
  plane(2, () => {
    slab(0, 0, bw, bh, Math.max(2, ((bw / fw) * 0.006) / 0.3048), '#dce5e3', '#f7ffff', '#9bafaf')
    for (let i = 0; i < bh; i += 4) {
      rect(0, i, bw, 1, '#b9c9c7')
      rect(0, i + 1, bw, 0.7, '#f6ffff')
    }
  })

  // Layer 3: Board Design / Finishing
  plane(3, () => {
    rect(0, 0, bw, bh, bg)
    ac.save()
    ac.beginPath()
    ac.rect(0, 0, bw, bh)
    ac.clip()
    ac.scale(bw / artCanvas.width, bh / artCanvas.height)
    objects.forEach((o) => {
      ac.save()
      ac.translate(o.x * artCanvas.width, o.y * artCanvas.height)
      ac.rotate((o.rot * Math.PI) / 180)
      ac.scale(o.sx || 1, o.sy || 1)
      const z = (o.size * Math.min(artCanvas.width, artCanvas.height)) / 100
      const im = o.src ? images[o.src] : undefined
      ac.fillStyle = o.color
      if (o.kind === 'text') {
        ac.font = `${o.bold ? 'bold ' : ''}${z}px ${o.font}, sans-serif`
        ac.textAlign = 'center'
        ac.textBaseline = 'middle'
        ac.fillText(o.text, 0, 0)
      } else if (o.kind === 'shape') {
        ac.fillRect(-z / 2, -z / 2, z, z)
      } else if (im && im.complete && im.naturalWidth) {
        const hh = (z * im.naturalHeight) / im.naturalWidth
        ac.drawImage(im, -z / 2, -hh / 2, z, hh)
      }
      ac.restore()
    })
    ac.restore()
  })

  // Layer 4: Aluminium Angle
  plane(4, () => {
    slab(0, 0, bw, 6, 5, metal(0, 6), '#f2f4f5', '#777f85')
    slab(0, bh - 6, bw, 6, 5, metal(bh - 6, 6), '#f2f4f5', '#777f85')
    slab(0, 6, 6, bh - 12, 5, '#c5cbd0', '#fff', '#747c82')
    slab(bw - 6, 6, 6, bh - 12, 5, '#c5cbd0', '#fff', '#747c82')
  })

  ac.fillStyle = stageInk(spec)
  ac.font = '600 15px Poppins, Arial, sans-serif'
  ac.textAlign = 'center'
  ac.fillText(
    `${fmt(spec.width)} × ${fmt(spec.height)} ${UNITS[spec.unit].short}  ·  Box depth ${spec.boxDepthIn} in`,
    W / 2,
    H - 16,
  )

  if (showLabels && spread > 0.15) {
    const names = ['Mild Steel Frame + Aluminium Casing', 'LED Lights', 'Poly', 'Board Design / Finishing', 'Aluminium Angle']
    const anchors: [number, number][] = [[8, 0], [12, (bh * 4) / 5], [bw * 0.8, 0], [bw * 0.65, bh - 12], [bw, 0]]
    names.forEach((name, i) => {
      const tx = 100 + (4 - i) * ((W - 200) / 4)
      const ty = i % 2 === 0 ? 28 : H - 48
      const [px, py] = anchors[i]
      const ax = x - i * gap + px
      const ay = y + i * gy + sk * px + py
      ac.strokeStyle = stageLine(spec)
      ac.lineWidth = 1
      ac.beginPath()
      ac.moveTo(tx, ty + (i % 2 === 0 ? 6 : -15))
      if (i === 1) {
        ac.lineTo(ax - 25, ty - 15)
        ac.lineTo(ax - 25, ay)
      }
      ac.lineTo(ax, ay)
      ac.stroke()
      ac.beginPath()
      ac.arc(ax, ay, 2.5, 0, Math.PI * 2)
      ac.fill()
      ac.fillText(name, tx, ty, 190)
    })
  }
}
