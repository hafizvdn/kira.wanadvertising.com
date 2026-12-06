import {
  AlignCenterHorizontal, AlignCenterVertical, ArrowDown, ArrowUp, Bold, Check, CopyPlus, Crosshair, Download,
  Eye, EyeOff, ImagePlus, Layers, Lightbulb, Minus, PencilRuler, Plus, Redo2, RotateCcw, RotateCw, SlidersHorizontal,
  Square, Trash2, Type, Undo2, X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useI18n } from '@/lib/i18n-context'
import { BOX_DEPTHS, type BoxDepth, type ContentType, type SignboardBase, type SignboardType } from '@/lib/pricing/signboard'
import { useTheme } from '@/lib/theme-context'
import { UNITS, type Unit } from '@/lib/units'
import { cn } from '@/lib/utils'
import {
  DESIGN_FONTS, materialsFor, normalizeAngle, OBJECT_THICKNESSES, objectRealSize, raised, type ObjectMaterial, type ViewMode,
} from './design-model'
import {
  draw3D, drawExploded, drawFront, drawSideProfile, hitTest3D, hitTestFront, hitTestFrontHandle, resizeBoardCanvas,
  type BoardSpec, type SnapGuides, type ThreeHit,
} from './render'
import type { SignboardDesignApi } from './use-signboard-design'

export interface DesignEditorProps {
  design: SignboardDesignApi
  width: number
  height: number
  unit: Unit
  type: SignboardType
  base: SignboardBase
  steelFrameIn: number
  content: ContentType
  hasSteelFrame: boolean
}

const BOARD_SWATCHES = [
  { hex: '#252525', name: 'Black' },
  { hex: '#ffffff', name: 'White' },
  { hex: '#1e3a8a', name: 'Navy' },
  { hex: '#7f1d1d', name: 'Red' },
] as const

const TEXT_SWATCHES = [
  { hex: '#fff8dc', name: 'Cream' },
  { hex: '#ffffff', name: 'White' },
  { hex: '#ffcc08', name: 'Yellow' },
  { hex: '#242424', name: 'Black' },
  { hex: '#ef4444', name: 'Red' },
  { hex: '#38bdf8', name: 'Sky' },
] as const

type DragState =
  | { mode: 'move'; index: number; dx: number; dy: number }
  | { mode: 'resize'; index: number; startDist: number; startSx: number; startSy: number }
  | { mode: 'rotate'; index: number }

const fmt = (v: number) => Number(v.toFixed(2)).toString()
const SNAP_EPS = 0.014

function snapAngle(deg: number): number {
  const n = normalizeAngle(deg)
  for (const target of [-180, -90, 0, 90, 180]) {
    if (Math.abs(n - target) <= 4) return target === 180 ? -180 : target
  }
  return Math.round(n)
}

export function DesignEditor({
  design, width, height, unit, type, base, steelFrameIn, content, hasSteelFrame,
}: DesignEditorProps) {
  const { theme } = useTheme()
  const { t } = useI18n()
  const isLightboard = type === 'lightboard'
  const direct = !isLightboard && base === 'direct'
  const objectMode = isLightboard || content === 'pvc2d'
  const activeView: ViewMode = !isLightboard && design.view === 'exploded' ? 'front' : design.view

  // Inline preview canvases
  const previewArtRef = useRef<HTMLCanvasElement>(null)
  const previewAltRef = useRef<HTMLCanvasElement>(null)

  // Fullscreen studio canvases
  const studioArtRef = useRef<HTMLCanvasElement>(null)
  const studioAltRef = useRef<HTMLCanvasElement>(null)
  const studioSideRef = useRef<HTMLCanvasElement>(null)

  const uploadRef = useRef<HTMLInputElement>(null)
  const wordingInputRef = useRef<HTMLInputElement>(null)
  const imagesRef = useRef<Record<string, HTMLImageElement>>({})
  const threeHitsRef = useRef<ThreeHit[]>([])
  const dragRef = useRef<DragState | null>(null)
  const explodeRafRef = useRef<number>(0)

  const [studioOpen, setStudioOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<'properties' | 'layers'>('properties')
  const [showCallouts, setShowCallouts] = useState(false)
  const [lockRatio, setLockRatio] = useState(true)
  const [snapGuides, setSnapGuides] = useState<SnapGuides>({})
  const [frontCursor, setFrontCursor] = useState<'default' | 'grab' | 'grabbing' | 'nwse-resize' | 'crosshair'>('default')
  const [imgTick, setImgTick] = useState(0)
  const [measured, setMeasured] = useState<{ cw: number; ch: number; bounds: ([number, number] | undefined)[] }>({
    cw: 1600, ch: 480, bounds: [],
  })
  const [editingW, setEditingW] = useState<string | null>(null)
  const [editingH, setEditingH] = useState<string | null>(null)
  const [editingSize, setEditingSize] = useState<string | null>(null)
  const [editingRot, setEditingRot] = useState<string | null>(null)

  const spec: BoardSpec = useMemo(() => ({
    width: width > 0 ? width : 1,
    height: height > 0 ? height : 1,
    unit,
    isLightboard,
    direct,
    hasSteelFrame,
    steelFrameIn,
    boxDepthIn: design.boxDepth,
    objectMode,
    ledOn: design.ledOn,
    darkMode: theme === 'dark',
  }), [width, height, unit, isLightboard, direct, hasSteelFrame, steelFrameIn, design.boxDepth, objectMode, design.ledOn, theme])

  const redraw = useCallback(() => {
    const onImgLoad = () => setImgTick((t) => t + 1)

    // 1. Always keep inline preview card updated (clean look, no edit handles)
    const pArt = previewArtRef.current
    if (pArt) {
      resizeBoardCanvas(pArt, spec.width, spec.height)
      drawFront(pArt, design.objects, design.bg, -1, spec, imagesRef.current, onImgLoad, true, false)
      if (activeView === 'three' && previewAltRef.current) {
        draw3D(previewAltRef.current, pArt, design.objects, design.bg, -1, spec, imagesRef.current, { scale: 1, x: 500, y: 260 })
      } else if (activeView === 'exploded' && previewAltRef.current) {
        if (design.explodeSpread > 0) {
          drawExploded(previewAltRef.current, pArt, design.objects, design.bg, spec, imagesRef.current, design.explodeSpread, true)
        } else {
          draw3D(previewAltRef.current, pArt, design.objects, design.bg, -1, spec, imagesRef.current, { scale: 1, x: 500, y: 260 })
        }
      }
    }

    // 2. Render interactive fullscreen studio canvases when modal is open
    if (!studioOpen) return
    const sArt = studioArtRef.current
    if (!sArt) return
    resizeBoardCanvas(sArt, spec.width, spec.height)
    const bounds = drawFront(
      sArt,
      design.objects,
      design.bg,
      activeView === 'front' ? design.sel : -1,
      spec,
      imagesRef.current,
      onImgLoad,
      false,
      showCallouts,
      snapGuides,
    )

    if (activeView === 'three' && studioAltRef.current) {
      threeHitsRef.current = draw3D(
        studioAltRef.current,
        sArt,
        design.objects,
        design.bg,
        design.sel,
        spec,
        imagesRef.current,
        design.zoom,
      )
      if (studioSideRef.current) {
        drawSideProfile(studioSideRef.current, sArt, design.objects, design.bg, spec)
      }
    } else if (activeView === 'exploded' && studioAltRef.current) {
      threeHitsRef.current = []
      if (design.explodeSpread > 0) {
        drawExploded(studioAltRef.current, sArt, design.objects, design.bg, spec, imagesRef.current, design.explodeSpread, true)
      } else {
        draw3D(studioAltRef.current, sArt, design.objects, design.bg, -1, spec, imagesRef.current, { scale: 1, x: 500, y: 260 })
      }
    }

    setMeasured((prev) => {
      const sameSize = prev.cw === sArt.width && prev.ch === sArt.height && prev.bounds.length === bounds.length
      const sameBounds = sameSize && bounds.every((b, i) => prev.bounds[i]?.[0] === b[0] && prev.bounds[i]?.[1] === b[1])
      return sameBounds ? prev : { cw: sArt.width, ch: sArt.height, bounds }
    })
  }, [activeView, design.bg, design.explodeSpread, design.objects, design.sel, design.zoom, showCallouts, snapGuides, spec, studioOpen])

  useEffect(() => {
    const id = requestAnimationFrame(redraw)
    return () => cancelAnimationFrame(id)
  }, [redraw, imgTick])

  useEffect(() => {
    const onResize = () => redraw()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [redraw])

  // Lock body scroll while Studio modal is open
  useEffect(() => {
    if (!studioOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [studioOpen])

  // Keyboard shortcuts inside Studio modal
  useEffect(() => {
    if (!studioOpen) return
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement | null)?.isContentEditable
      if (e.key === 'Escape' && !inField) {
        setStudioOpen(false)
        return
      }
      if (inField) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) design.redo()
        else design.undo()
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        design.redo()
      } else if (mod && e.key.toLowerCase() === 'd' && design.sel >= 0) {
        e.preventDefault()
        design.duplicateSelected()
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && design.sel >= 0) {
        e.preventDefault()
        design.deleteObjectAt(design.sel)
      } else if (design.selected && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        const step = e.shiftKey ? 0.0025 : 0.01
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        design.updateSelected({
          x: Math.max(0, Math.min(1, design.selected.x + dx)),
          y: Math.max(0, Math.min(1, design.selected.y + dy)),
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [studioOpen, design])

  // Non-passive wheel zoom on 3D view inside Studio
  useEffect(() => {
    const alt = studioAltRef.current
    if (!studioOpen || !alt || activeView !== 'three') return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = alt.getBoundingClientRect()
      const px = ((e.clientX - r.left) * alt.width) / r.width
      const py = ((e.clientY - r.top) * alt.height) / r.height
      design.setZoom(design.zoom.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), px, py)
    }
    alt.addEventListener('wheel', onWheel, { passive: false })
    return () => alt.removeEventListener('wheel', onWheel)
  }, [studioOpen, activeView, design])

  useEffect(() => () => cancelAnimationFrame(explodeRafRef.current), [])

  const toggleExplode = () => {
    cancelAnimationFrame(explodeRafRef.current)
    const from = design.explodeSpread
    const to = from > 50 ? 0 : 100
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 350)
      const eased = t * t * (3 - 2 * t)
      design.setExplodeSpread(from + (to - from) * eased)
      if (t < 1) explodeRafRef.current = requestAnimationFrame(tick)
    }
    explodeRafRef.current = requestAnimationFrame(tick)
  }

  // Front canvas pointer interactions inside Studio
  const onFrontDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const art = studioArtRef.current
    if (!art) return
    const r = art.getBoundingClientRect()
    const nx = (e.clientX - r.left) / r.width
    const ny = (e.clientY - r.top) / r.height

    if (design.selected) {
      const handle = hitTestFrontHandle(nx, ny, art.width, art.height, design.selected)
      if (handle === 'rotate') {
        design.snapshotBeforeDrag()
        dragRef.current = { mode: 'rotate', index: design.sel }
        setFrontCursor('crosshair')
        art.setPointerCapture(e.pointerId)
        return
      }
      if (handle === 'resize') {
        design.snapshotBeforeDrag()
        const startDist = Math.max(10, Math.hypot((nx - design.selected.x) * art.width, (ny - design.selected.y) * art.height))
        dragRef.current = {
          mode: 'resize',
          index: design.sel,
          startDist,
          startSx: design.selected.sx || 1,
          startSy: design.selected.sy || 1,
        }
        setFrontCursor('nwse-resize')
        art.setPointerCapture(e.pointerId)
        return
      }
    }

    const hit = hitTestFront(nx, ny, art.width, art.height, design.objects)
    design.setSel(hit)
    if (hit >= 0) {
      design.snapshotBeforeDrag()
      dragRef.current = { mode: 'move', index: hit, dx: nx - design.objects[hit].x, dy: ny - design.objects[hit].y }
      setFrontCursor('grabbing')
      art.setPointerCapture(e.pointerId)
    }
  }

  const onFrontMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const art = studioArtRef.current
    if (!art) return
    const r = art.getBoundingClientRect()
    const nx = (e.clientX - r.left) / r.width
    const ny = (e.clientY - r.top) / r.height
    const d = dragRef.current

    if (!d) {
      const handle = hitTestFrontHandle(nx, ny, art.width, art.height, design.selected)
      if (handle === 'rotate') setFrontCursor('crosshair')
      else if (handle === 'resize') setFrontCursor('nwse-resize')
      else if (hitTestFront(nx, ny, art.width, art.height, design.objects) >= 0) setFrontCursor('grab')
      else setFrontCursor('default')
      return
    }

    if (d.mode === 'move') {
      let tx = Math.max(0, Math.min(1, nx - d.dx))
      let ty = Math.max(0, Math.min(1, ny - d.dy))
      const snapX = Math.abs(tx - 0.5) <= SNAP_EPS
      const snapY = Math.abs(ty - 0.5) <= SNAP_EPS
      if (snapX) tx = 0.5
      if (snapY) ty = 0.5
      setSnapGuides((g) => (g.x === snapX && g.y === snapY ? g : { x: snapX, y: snapY }))
      design.moveObjectPos(d.index, tx, ty)
    } else if (d.mode === 'resize' && design.selected) {
      const dist = Math.max(10, Math.hypot((nx - design.selected.x) * art.width, (ny - design.selected.y) * art.height))
      const ratio = Math.max(0.15, Math.min(6, dist / d.startDist))
      design.updateSelected({
        sx: Number((d.startSx * ratio).toFixed(4)),
        sy: Number((d.startSy * ratio).toFixed(4)),
      }, false)
    } else if (d.mode === 'rotate' && design.selected) {
      const dx = (nx - design.selected.x) * art.width
      const dy = (ny - design.selected.y) * art.height
      const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90
      design.updateSelected({ rot: snapAngle(deg) }, false)
    }
  }

  const onFrontUp = () => {
    dragRef.current = null
    setSnapGuides({})
    setFrontCursor('default')
  }

  const focusWording = () => {
    if (design.selected?.kind === 'text') {
      setMobileTab('properties')
      setTimeout(() => {
        wordingInputRef.current?.focus()
        wordingInputRef.current?.select()
      }, 20)
    }
  }

  const onThreeClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeView !== 'three') return
    const alt = studioAltRef.current
    const art = studioArtRef.current
    if (!alt || !art) return
    const r = alt.getBoundingClientRect()
    const px = ((e.clientX - r.left) * alt.width) / r.width
    const py = ((e.clientY - r.top) * alt.height) / r.height
    const hit = hitTest3D(px, py, art.width, art.height, design.objects, threeHitsRef.current, design.zoom)
    design.setSel(hit)
  }

  const onUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        design.addObject('image', { src: reader.result, text: file.name })
      }
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const onExportPng = () => {
    const art = previewArtRef.current ?? studioArtRef.current
    if (!art) return
    resizeBoardCanvas(art, spec.width, spec.height)
    drawFront(art, design.objects, design.bg, -1, spec, imagesRef.current, () => {}, true, false)
    const link = document.createElement('a')
    link.download = 'signboard-design.png'
    link.href = art.toDataURL('image/png')
    link.click()
    redraw()
    toast.success('Exported signboard-design.png')
  }

  const u = UNITS[unit].short
  const selObj = design.selected
  const selBounds = design.sel >= 0 ? measured.bounds[design.sel] : undefined
  const selReal = selObj && selBounds
    ? objectRealSize({ ...selObj, bounds: selBounds }, measured.cw, measured.ch, spec.width, spec.height)
    : null

  const commitRealSize = (axis: 0 | 1, raw: string) => {
    const v = Number(raw)
    const canvasSize = axis === 0 ? measured.cw : measured.ch
    const boardSize = axis === 0 ? spec.width : spec.height
    if (Number.isFinite(v) && v > 0 && selBounds && design.selected) {
      design.resizeSelectedReal(axis, v, canvasSize, boardSize, lockRatio, selBounds)
    }
    if (axis === 0) setEditingW(null)
    else setEditingH(null)
  }

  const commitSizePct = (raw: string) => {
    const v = Number(raw)
    if (raw.trim() !== '' && Number.isFinite(v) && design.selected) {
      design.updateSelected({ size: Math.max(1, Math.min(100, v)) }, true)
    }
    setEditingSize(null)
  }

  const commitRotation = (raw: string) => {
    const v = Number(raw)
    if (raw.trim() !== '' && Number.isFinite(v) && design.selected) {
      design.rotateSelected(v)
    }
    setEditingRot(null)
  }

  const availMaterials = materialsFor(isLightboard)
  const views: { id: ViewMode; label: string }[] = [
    { id: 'front', label: 'Front' },
    { id: 'three', label: '3D + Side' },
    ...(isLightboard ? [{ id: 'exploded' as const, label: 'Exploded' }] : []),
  ]

  const switchView = (v: ViewMode) => {
    design.setView(v)
    if (v === 'exploded' && design.explodeSpread === 0) {
      setTimeout(() => toggleExplode(), 10)
    }
  }

  const layerSummary = design.objects.length === 0
    ? 'Empty board'
    : `${design.objects.length} layer${design.objects.length === 1 ? '' : 's'} · ${design.objects.slice(0, 2).map((o) => (o.kind === 'text' ? o.text || 'Text' : o.kind === 'image' ? 'Logo' : 'Shape')).join(', ')}${design.objects.length > 2 ? '…' : ''}`

  // Reusable Layers Panel content (used in Studio left sidebar on desktop & Layers tab on mobile)
  const layersPanel = (
    <div className="flex h-full flex-col gap-4 p-4 text-xs">
      {/* Board / Wall Colour */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          {direct ? 'Wall colour' : 'Board colour'}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="color"
            value={design.bg}
            onChange={(e) => design.setBoardColor(e.target.value)}
            aria-label={direct ? 'Wall colour' : 'Signboard colour'}
            className="size-8 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
          />
          {BOARD_SWATCHES.map((s) => (
            <button
              key={s.hex}
              type="button"
              title={s.name}
              aria-label={`${s.name} board`}
              onClick={() => design.setBoardColor(s.hex)}
              style={{ backgroundColor: s.hex }}
              className={cn(
                'size-7 cursor-pointer rounded-md border transition-transform hover:scale-105',
                design.bg.toLowerCase() === s.hex ? 'border-brand ring-2 ring-brand/60' : 'border-border',
              )}
            />
          ))}
        </div>
      </div>

      {/* Lightboard Depth + LED */}
      {isLightboard && (
        <div className="space-y-2.5 border-t border-border/60 pt-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Lightboard</span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
              <Lightbulb className={cn('size-3.5', design.ledOn ? 'text-brand' : 'text-muted-foreground')} />
              <span>{design.ledOn ? 'LED ON' : 'LED OFF'}</span>
              <Switch size="sm" checked={design.ledOn} onCheckedChange={design.setLedOn} aria-label="Toggle LED lighting preview" />
            </label>
          </div>
          <div className="flex flex-wrap gap-1">
            {BOX_DEPTHS.map((d: BoxDepth) => (
              <button
                key={d}
                type="button"
                onClick={() => design.setBoxDepth(d)}
                className={cn(
                  'h-7 cursor-pointer rounded-md border px-2 text-xs font-medium tabular-nums transition-colors',
                  design.boxDepth === d
                    ? 'border-brand/70 bg-cream font-semibold text-cream-foreground'
                    : 'border-border/80 bg-background text-muted-foreground hover:border-brand/50 hover:text-foreground',
                )}
              >
                {d}″
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Layers List */}
      <div className="flex min-h-0 flex-1 flex-col space-y-2 border-t border-border/60 pt-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Layers ({design.objects.length})
          </span>
          <button
            type="button"
            onClick={design.resetTemplate}
            className="cursor-pointer text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Reset
          </button>
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
          {design.objects.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-3 text-center text-muted-foreground">
              No layers yet. Click <b>+ Text</b>, <b>+ Shape</b>, or <b>Logo</b> above.
            </div>
          ) : (
            design.objects.map((o, i) => {
              const b = measured.bounds[i]
              const real = b ? objectRealSize({ ...o, bounds: b }, measured.cw, measured.ch, spec.width, spec.height) : null
              const name = o.kind === 'text' ? o.text || '(empty)' : o.kind === 'image' ? o.text || 'Logo' : 'Shape'
              const active = i === design.sel
              return (
                <div
                  key={i}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg border px-2.5 py-2 transition-colors',
                    active
                      ? 'border-brand/80 bg-cream text-foreground shadow-2xs'
                      : 'border-border/60 bg-background/50 text-muted-foreground hover:border-brand/40 hover:text-foreground',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => design.setSel(i)}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <div className="truncate font-semibold text-foreground">{i + 1}. {name}</div>
                    <div className="mt-0.5 truncate text-[10px] tabular-nums opacity-80">
                      {real ? `${fmt(real[0])} × ${fmt(real[1])} ${u}` : '—'}
                      {objectMode ? ` · ${o.material}${raised(o.material) ? ` ${o.thickness || 5}mm` : ''}` : ''}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => design.deleteObjectAt(i)}
                    aria-label={`Delete ${name}`}
                    title={`Delete ${name}`}
                    className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-muted-foreground transition-colors hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )

  // Reusable Properties Inspector (Studio right sidebar on desktop & Properties tab on mobile)
  const propertiesPanel = (
    <div className="space-y-4 p-4 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Properties
        </span>
        {selObj && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={design.duplicateSelected}
              title="Duplicate (Ctrl+D)"
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-border/80 bg-background px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:border-brand/60 hover:text-foreground"
            >
              <CopyPlus className="size-3.5" /> Copy
            </button>
            <button
              type="button"
              onClick={() => design.deleteObjectAt(design.sel)}
              title="Delete (Del)"
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-red-500/35 bg-red-500/10 px-2 text-[11px] font-semibold text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
            >
              <Trash2 className="size-3.5" /> Delete
            </button>
          </div>
        )}
      </div>

      {!selObj ? (
        <div className="rounded-xl border border-dashed border-border p-4 text-center text-muted-foreground">
          Click any object on the canvas or in <b>Layers</b> to inspect and edit its properties.
        </div>
      ) : (
        <>
          {/* Wording / Object Type */}
          <div className="space-y-1.5">
            <Label className="text-[11px] text-muted-foreground">
              {selObj.kind === 'text' ? 'Wording' : selObj.kind === 'image' ? 'Image' : 'Shape'}
            </Label>
            {selObj.kind === 'text' ? (
              <Input
                ref={wordingInputRef}
                value={selObj.text}
                onChange={(e) => design.updateSelected({ text: e.target.value }, false)}
                placeholder="Type wording here…"
                className="h-9 bg-background text-sm dark:bg-input/30"
              />
            ) : (
              <div className="flex h-9 items-center gap-2 rounded-lg border border-input bg-background px-3 dark:bg-input/30">
                {selObj.kind === 'image' && selObj.src ? (
                  <img src={selObj.src} alt="" className="h-5 w-7 object-contain" />
                ) : (
                  <span className="size-4 rounded" style={{ backgroundColor: selObj.color }} />
                )}
                <span className="truncate font-medium">{selObj.kind === 'image' ? selObj.text || 'Uploaded logo' : 'Rectangle shape'}</span>
              </div>
            )}
          </div>

          {/* Per-object Material & Depth */}
          {objectMode && (
            <div className="space-y-2 border-t border-border/60 pt-3.5">
              <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Material &amp; Depth</div>
              <div className="flex flex-wrap gap-1.5">
                {availMaterials.map((mat: ObjectMaterial) => {
                  const active = selObj.material === mat
                  return (
                    <button
                      key={mat}
                      type="button"
                      onClick={() => design.updateSelected({ material: mat })}
                      className={cn(
                        'h-7 cursor-pointer rounded-md border px-2 text-xs font-medium transition-colors',
                        active
                          ? 'border-brand/70 bg-cream font-semibold text-cream-foreground'
                          : 'border-border/80 bg-background text-muted-foreground hover:border-brand/50 hover:text-foreground',
                      )}
                    >
                      {mat}
                    </button>
                  )
                })}
              </div>
              {raised(selObj.material) && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {OBJECT_THICKNESSES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => design.updateSelected({ thickness: t })}
                      className={cn(
                        'h-7 cursor-pointer rounded-md border px-2 text-xs font-medium tabular-nums transition-colors',
                        (selObj.thickness || 5) === t
                          ? 'border-brand/70 bg-cream font-semibold text-cream-foreground'
                          : 'border-border/80 bg-background text-muted-foreground hover:border-brand/50 hover:text-foreground',
                      )}
                    >
                      {t}mm
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Colour & Typography */}
          <div className="space-y-2.5 border-t border-border/60 pt-3.5">
            <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Appearance</div>
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="color"
                value={selObj.color}
                onChange={(e) => design.updateSelected({ color: e.target.value }, false)}
                aria-label="Object colour"
                className="h-8 w-9 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
              />
              {TEXT_SWATCHES.map((s) => (
                <button
                  key={s.hex}
                  type="button"
                  title={s.name}
                  aria-label={`${s.name} colour`}
                  onClick={() => design.updateSelected({ color: s.hex })}
                  style={{ backgroundColor: s.hex }}
                  className={cn(
                    'size-6 cursor-pointer rounded-md border transition-transform hover:scale-105',
                    selObj.color.toLowerCase() === s.hex ? 'border-brand ring-2 ring-brand/60' : 'border-border',
                  )}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <Select value={selObj.font} onValueChange={(font) => design.updateSelected({ font })} disabled={selObj.kind !== 'text'}>
                <SelectTrigger className="h-8 flex-1 bg-background text-xs data-[size=default]:h-8 dark:bg-input/30">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  {DESIGN_FONTS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant={selObj.bold ? 'default' : 'outline'}
                size="icon"
                className="size-8 shrink-0"
                disabled={selObj.kind !== 'text'}
                onClick={() => design.updateSelected({ bold: !selObj.bold })}
                aria-label="Toggle bold"
                title="Bold"
              >
                <Bold className="size-3.5" />
              </Button>
              <Button type="button" variant="outline" size="icon" className="size-8 shrink-0 bg-background" onClick={() => design.moveLayer(1)} aria-label="Bring forward" title="Bring forward">
                <ArrowUp className="size-3.5" />
              </Button>
              <Button type="button" variant="outline" size="icon" className="size-8 shrink-0 bg-background" onClick={() => design.moveLayer(-1)} aria-label="Send backward" title="Send backward">
                <ArrowDown className="size-3.5" />
              </Button>
            </div>

            <div className="grid gap-2.5">
              <div className="grid gap-1 text-[11px] font-medium text-muted-foreground">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="studio-size-input">Size</label>
                  <div className="flex items-center gap-1 rounded-md border border-input bg-background px-1.5 py-0.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30 dark:bg-input/30">
                    <input
                      id="studio-size-input"
                      type="number"
                      min={1}
                      max={100}
                      step={1}
                      aria-label="Size percentage"
                      value={editingSize ?? String(Math.round(selObj.size))}
                      onChange={(e) => {
                        const raw = e.target.value
                        setEditingSize(raw)
                        const v = Number(raw)
                        if (raw.trim() !== '' && Number.isFinite(v)) {
                          design.updateSelected({ size: Math.max(1, Math.min(100, v)) }, false)
                        }
                      }}
                      onFocus={(e) => e.currentTarget.select()}
                      onBlur={(e) => commitSizePct(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() }
                        else if (e.key === 'Escape') { e.preventDefault(); setEditingSize(null); e.currentTarget.blur() }
                      }}
                      className="w-12 bg-transparent text-right text-xs font-semibold text-foreground tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <span className="text-[11px] text-muted-foreground">%</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Size slider"
                  min={1}
                  max={100}
                  value={selObj.size}
                  onChange={(e) => {
                    setEditingSize(null)
                    design.updateSelected({ size: Number(e.target.value) }, false)
                  }}
                  className="accent-brand"
                />
              </div>

              <div className="grid gap-1 text-[11px] font-medium text-muted-foreground">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="studio-rot-input">Rotation</label>
                  <div className="flex items-center gap-1 rounded-md border border-input bg-background px-1.5 py-0.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30 dark:bg-input/30">
                    <input
                      id="studio-rot-input"
                      type="number"
                      min={-180}
                      max={180}
                      step={1}
                      aria-label="Rotation angle in degrees"
                      value={editingRot ?? String(Math.round(selObj.rot))}
                      onChange={(e) => {
                        const raw = e.target.value
                        setEditingRot(raw)
                        const v = Number(raw)
                        if (raw.trim() !== '' && Number.isFinite(v)) {
                          design.updateSelected({ rot: Math.max(-180, Math.min(180, v)) }, false)
                        }
                      }}
                      onFocus={(e) => e.currentTarget.select()}
                      onBlur={(e) => commitRotation(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() }
                        else if (e.key === 'Escape') { e.preventDefault(); setEditingRot(null); e.currentTarget.blur() }
                      }}
                      className="w-12 bg-transparent text-right text-xs font-semibold text-foreground tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <span className="text-[11px] text-muted-foreground">°</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Rotation slider"
                  min={-180}
                  max={180}
                  value={selObj.rot}
                  onChange={(e) => {
                    setEditingRot(null)
                    design.updateSelected({ rot: Number(e.target.value) }, false)
                  }}
                  className="accent-brand"
                />
              </div>
            </div>
          </div>

          {/* Alignment, Rotation & Exact Size */}
          <div className="space-y-2.5 border-t border-border/60 pt-3.5">
            <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Align &amp; Exact Size</div>
            <div className="grid grid-cols-3 gap-1">
              <Button type="button" variant="outline" size="sm" className="h-8 bg-background px-2 text-[11px]" onClick={() => design.centreSelected(true, false)} title="Centre horizontally">
                <AlignCenterHorizontal className="size-3.5" /> X
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-8 bg-background px-2 text-[11px]" onClick={() => design.centreSelected(false, true)} title="Centre vertically">
                <AlignCenterVertical className="size-3.5" /> Y
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-8 bg-background px-2 text-[11px]" onClick={() => design.centreSelected(true, true)} title="Centre both">
                <Crosshair className="size-3.5" /> Mid
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-8 bg-background px-2 text-[11px]" onClick={() => design.rotateSelected(selObj.rot - 90)} title="Rotate -90°">
                <RotateCcw className="size-3.5" /> −90°
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-8 bg-background px-2 text-[11px]" onClick={() => design.rotateSelected(selObj.rot + 90)} title="Rotate +90°">
                <RotateCw className="size-3.5" /> +90°
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-8 bg-background px-2 text-[11px]" onClick={() => design.rotateSelected(0)} title="Reset angle">
                0°
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="grid gap-1">
                <Label htmlFor="studio-w" className="text-[11px] text-muted-foreground">Width ({u})</Label>
                <Input
                  id="studio-w"
                  type="number"
                  step="any"
                  min={0.01}
                  value={editingW ?? (selReal ? fmt(selReal[0]) : '')}
                  onChange={(e) => setEditingW(e.target.value)}
                  onBlur={(e) => commitRealSize(0, e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
                  className="h-8 bg-background text-xs tabular-nums dark:bg-input/30"
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="studio-h" className="text-[11px] text-muted-foreground">Height ({u})</Label>
                <Input
                  id="studio-h"
                  type="number"
                  step="any"
                  min={0.01}
                  value={editingH ?? (selReal ? fmt(selReal[1]) : '')}
                  onChange={(e) => setEditingH(e.target.value)}
                  onBlur={(e) => commitRealSize(1, e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
                  className="h-8 bg-background text-xs tabular-nums dark:bg-input/30"
                />
              </div>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} className="size-3.5 accent-brand" />
              Lock aspect ratio
            </label>
          </div>
        </>
      )}
    </div>
  )

  return (
    <>
      {/* 1. CLEAN INLINE PREVIEW CARD (stays light & consistent with Banner/Sticker/Board!) */}
      <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/60 px-4 py-3 sm:px-5">
          <CardTitle className="flex items-center gap-2.5 text-[15px] font-semibold">
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-cream px-1.5 text-xs font-bold tabular-nums text-cream-foreground">
              03
            </span>
            <span>{t.designPreview}</span>
          </CardTitle>
          <div className="flex items-center gap-1.5">
            <div role="tablist" aria-label="Preview mode" className="inline-flex items-center gap-0.5 rounded-lg border border-border/80 bg-muted/45 p-0.5 text-xs">
              {views.map((v) => {
                const active = activeView === v.id
                return (
                  <button
                    key={v.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchView(v.id)}
                    className={cn(
                      'h-7 cursor-pointer rounded-md px-2 font-medium transition-colors',
                      active ? 'bg-brand font-semibold text-brand-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {v.label}
                  </button>
                )
              })}
            </div>
            <Button type="button" size="sm" className="h-8 gap-1.5 px-3 text-xs font-bold" onClick={() => setStudioOpen(true)}>
              <PencilRuler className="size-3.5" />
              <span>{t.editDesign}</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 p-3.5 sm:p-4">
          {isLightboard && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/30 px-3 py-1.5 text-xs">
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 font-medium text-muted-foreground">Depth:</span>
                {BOX_DEPTHS.map((d: BoxDepth) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => design.setBoxDepth(d)}
                    className={cn(
                      'h-6 cursor-pointer rounded-md border px-1.5 text-[11px] font-medium tabular-nums transition-colors',
                      design.boxDepth === d
                        ? 'border-brand/70 bg-cream font-semibold text-cream-foreground'
                        : 'border-border/80 bg-card text-muted-foreground hover:border-brand/50 hover:text-foreground',
                    )}
                  >
                    {d}″
                  </button>
                ))}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
                <Lightbulb className={cn('size-3.5', design.ledOn ? 'text-brand' : 'text-muted-foreground')} />
                <span>{design.ledOn ? 'LED ON' : 'LED OFF'}</span>
                <Switch size="sm" checked={design.ledOn} onCheckedChange={design.setLedOn} aria-label="Toggle LED lighting preview" />
              </label>
            </div>
          )}

          {/* Clickable Preview Tray (1 click launches Fullscreen Design Studio) */}
          <div className="group relative rounded-xl border border-border/60 bg-muted/30 p-3 transition-colors hover:border-brand/60 sm:p-4">
            <button
              type="button"
              onClick={() => setStudioOpen(true)}
              className="block w-full cursor-pointer text-left outline-none"
              aria-label="Open Design Studio"
            >
              <canvas
                ref={previewArtRef}
                className={cn('mx-auto block max-h-[260px] max-w-full rounded-md shadow-sm', activeView !== 'front' && 'hidden')}
              />
              <canvas
                ref={previewAltRef}
                width={1000}
                height={520}
                className={cn('mx-auto block max-h-[270px] w-full rounded-lg object-contain', activeView === 'front' && 'hidden')}
              />
            </button>

            {activeView === 'exploded' && (
              <div className="mt-2.5 text-center">
                <Button type="button" size="sm" variant="outline" className="h-8 bg-card px-4 text-xs font-semibold" onClick={toggleExplode}>
                  {design.explodeSpread > 50 ? 'Assemble Lightboard' : 'Explode Lightboard'}
                </Button>
              </div>
            )}
          </div>

          {/* Compact Footer Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">
              {fmt(spec.width)} × {fmt(spec.height)} {u} · {layerSummary}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button type="button" variant="outline" size="sm" className="h-8 bg-card px-2.5 text-xs" onClick={onExportPng}>
                <Download className="size-3.5" /> PNG
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-8 bg-card px-2.5 text-xs font-semibold text-foreground" onClick={() => setStudioOpen(true)}>
                <PencilRuler className="size-3.5" /> Open Studio
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Hidden shared file upload input */}
      <input ref={uploadRef} type="file" accept="image/*" className="hidden" onChange={onUpload} />

      {/* 2. FULLSCREEN FIGMA/ILLUSTRATOR-STYLE 3-PANEL DESIGN STUDIO MODAL */}
      {studioOpen && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Signboard Design Studio"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-0 backdrop-blur-xs lg:p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setStudioOpen(false) }}
        >
          <div className="flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground shadow-2xl lg:h-[92vh] lg:max-w-[1680px] lg:rounded-2xl lg:border lg:border-border">
            {/* Top Studio Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5 sm:px-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-cream px-2.5 text-xs font-bold text-cream-foreground">
                  <PencilRuler className="size-3.5" />
                  Design Studio
                </span>
                <span className="hidden text-xs font-medium text-muted-foreground sm:inline tabular-nums">
                  {fmt(spec.width)} × {fmt(spec.height)} {u}
                </span>
              </div>

              {/* Center Studio Tools */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Button type="button" variant="outline" size="sm" className="h-8 bg-background px-2.5 text-xs" onClick={() => design.addObject('text')}>
                  <Type className="size-3.5" /> Text
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-8 bg-background px-2.5 text-xs" onClick={() => design.addObject('shape')}>
                  <Square className="size-3.5" /> Shape
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-8 bg-background px-2.5 text-xs" onClick={() => uploadRef.current?.click()}>
                  <ImagePlus className="size-3.5" /> Logo
                </Button>
                <div className="mx-0.5 hidden h-5 w-px bg-border sm:block" />
                <Button type="button" variant="outline" size="icon" className="size-8 bg-background" disabled={!design.canUndo} onClick={design.undo} aria-label="Undo" title="Undo (Ctrl+Z)">
                  <Undo2 className="size-3.5" />
                </Button>
                <Button type="button" variant="outline" size="icon" className="size-8 bg-background" disabled={!design.canRedo} onClick={design.redo} aria-label="Redo" title="Redo (Ctrl+Y)">
                  <Redo2 className="size-3.5" />
                </Button>
                {activeView === 'front' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className={cn('h-8 bg-background px-2.5 text-xs', showCallouts && 'border-brand/70 bg-cream text-cream-foreground')}
                    onClick={() => setShowCallouts((v) => !v)}
                    title="Toggle size labels on canvas"
                  >
                    {showCallouts ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                    <span className="hidden md:inline">Labels</span>
                  </Button>
                )}
                <div className="mx-0.5 hidden h-5 w-px bg-border sm:block" />
                <div role="tablist" aria-label="Studio view mode" className="inline-flex items-center gap-0.5 rounded-lg border border-border/80 bg-muted/45 p-0.5 text-xs">
                  {views.map((v) => {
                    const active = activeView === v.id
                    return (
                      <button
                        key={v.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => switchView(v.id)}
                        className={cn(
                          'h-7 cursor-pointer rounded-md px-2.5 font-medium transition-colors',
                          active ? 'bg-brand font-semibold text-brand-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {v.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Right Studio Actions */}
              <div className="flex items-center gap-1.5">
                <Button type="button" variant="outline" size="sm" className="h-8 bg-background px-2.5 text-xs" onClick={onExportPng}>
                  <Download className="size-3.5" />
                  <span className="hidden sm:inline">Export PNG</span>
                </Button>
                <Button type="button" size="sm" className="h-8 gap-1 px-3.5 text-xs font-bold" onClick={() => setStudioOpen(false)}>
                  <Check className="size-3.5" /> Done
                </Button>
              </div>
            </div>

            {/* 3-Panel Figma/Illustrator Workspace */}
            <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[240px_1fr_300px]">
              {/* Desktop Left Panel: Board & Layers */}
              <aside className="hidden min-h-0 overflow-y-auto border-r border-border bg-card lg:block">
                {layersPanel}
              </aside>

              {/* Center Canvas Stage */}
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-auto bg-muted/35 p-4 lg:p-6">
                {activeView === 'front' && (
                  <div className="mb-2.5 rounded-full border border-border/70 bg-card/90 px-3 py-1 text-xs font-semibold text-cream-foreground shadow-2xs">
                    WIDTH: {fmt(spec.width)} {u} · HEIGHT: {fmt(spec.height)} {u}
                  </div>
                )}

                <div className={cn('flex w-full items-center justify-center gap-3', activeView !== 'front' && 'hidden')}>
                  <canvas
                    ref={studioArtRef}
                    onPointerDown={onFrontDown}
                    onPointerMove={onFrontMove}
                    onPointerUp={onFrontUp}
                    onPointerCancel={onFrontUp}
                    onDoubleClick={focusWording}
                    style={{ cursor: frontCursor }}
                    className="block max-h-[38vh] max-w-full touch-none rounded-lg shadow-xl lg:max-h-[70vh]"
                  />
                  <div className="hidden shrink-0 rounded-md bg-cream px-1.5 py-2.5 text-xs font-bold text-cream-foreground [writing-mode:vertical-rl] sm:block">
                    H: {fmt(spec.height)} {u}
                  </div>
                </div>

                <div className={cn('relative w-full max-w-4xl', activeView === 'front' && 'hidden')}>
                  <canvas
                    ref={studioAltRef}
                    width={1000}
                    height={520}
                    onClick={onThreeClick}
                    onDoubleClick={focusWording}
                    className={cn('mx-auto block max-h-[38vh] w-full rounded-xl object-contain shadow-lg lg:max-h-[54vh]', activeView === 'three' ? 'cursor-pointer' : 'cursor-default')}
                  />
                  {activeView === 'three' && (
                    <div className="absolute top-3 right-3 flex items-center gap-1 rounded-lg border border-border/80 bg-card/90 p-1 text-xs shadow-sm backdrop-blur">
                      <button type="button" onClick={() => design.setZoom(design.zoom.scale / 1.25)} aria-label="Zoom out" className="grid size-7 cursor-pointer place-items-center rounded text-muted-foreground hover:bg-red-500/15 hover:text-red-500">
                        <Minus className="size-3.5" />
                      </button>
                      <span className="min-w-11 text-center font-medium tabular-nums">{Math.round(design.zoom.scale * 100)}%</span>
                      <button type="button" onClick={() => design.setZoom(design.zoom.scale * 1.25)} aria-label="Zoom in" className="grid size-7 cursor-pointer place-items-center rounded text-muted-foreground hover:bg-emerald-500/15 hover:text-emerald-500">
                        <Plus className="size-3.5" />
                      </button>
                      <button type="button" onClick={() => design.setZoom(1)} className="cursor-pointer rounded px-1.5 py-1 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground">
                        Reset
                      </button>
                    </div>
                  )}

                  {activeView === 'three' && (
                    <div className="mt-3 space-y-1">
                      <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Side profile</div>
                      <canvas ref={studioSideRef} width={1000} height={240} className="block max-h-[150px] w-full rounded-xl object-contain" />
                    </div>
                  )}

                  {activeView === 'exploded' && (
                    <div className="mt-4 text-center">
                      <Button type="button" className="h-10 px-6 font-bold" onClick={toggleExplode}>
                        {design.explodeSpread > 50 ? 'Assemble Lightboard' : 'Explode Lightboard'}
                      </Button>
                    </div>
                  )}
                </div>

                <p className="mt-3 text-center text-xs text-muted-foreground">
                  {activeView === 'front'
                    ? 'Drag to move (snaps to center) · corners to resize · yellow knob to rotate · double-click text to edit'
                    : activeView === 'three'
                      ? 'Scroll wheel to zoom · click object to select · double-click text to edit'
                      : 'Click Explode / Assemble to inspect all 5 Lightboard layers'}
                </p>
              </div>

              {/* Desktop Right Panel: Always-visible Properties Inspector */}
              <aside className="hidden min-h-0 overflow-y-auto border-l border-border bg-card lg:block">
                {propertiesPanel}
              </aside>

              {/* Mobile Bottom Drawer Tabs (Properties | Layers) */}
              <div className="flex max-h-[46vh] flex-col border-t border-border bg-card lg:hidden">
                <div className="grid grid-cols-2 border-b border-border/60 bg-muted/35 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setMobileTab('properties')}
                    className={cn(
                      'flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md font-semibold',
                      mobileTab === 'properties' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground',
                    )}
                  >
                    <SlidersHorizontal className="size-3.5" /> Properties
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileTab('layers')}
                    className={cn(
                      'flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md font-semibold',
                      mobileTab === 'layers' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground',
                    )}
                  >
                    <Layers className="size-3.5" /> Layers ({design.objects.length})
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {mobileTab === 'properties' ? propertiesPanel : layersPanel}
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
