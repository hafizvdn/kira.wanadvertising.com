import {
  AlignCenterHorizontal, AlignCenterVertical, ArrowDown, ArrowUp, Bold, ChevronDown, Crosshair, Download,
  ImagePlus, Lightbulb, Minus, Plus, Redo2, RotateCcw, RotateCw, Square, Trash2, Type, Undo2, X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { BOX_DEPTHS, type BoxDepth, type ContentType, type SignboardBase, type SignboardType } from '@/lib/pricing/signboard'
import { useTheme } from '@/lib/theme-context'
import { UNITS, type Unit } from '@/lib/units'
import { cn } from '@/lib/utils'
import {
  DESIGN_FONTS, materialsFor, OBJECT_THICKNESSES, objectRealSize, raised, type ObjectMaterial, type ViewMode,
} from './design-model'
import {
  draw3D, drawExploded, drawFront, drawSideProfile, hitTest3D, hitTestFront, resizeBoardCanvas,
  type BoardSpec, type ThreeHit,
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

const fmt = (v: number) => Number(v.toFixed(2)).toString()

export function DesignEditor({
  design, width, height, unit, type, base, steelFrameIn, content, hasSteelFrame,
}: DesignEditorProps) {
  const { theme } = useTheme()
  const isLightboard = type === 'lightboard'
  const direct = !isLightboard && base === 'direct'
  const objectMode = isLightboard || content === 'pvc2d'
  const activeView: ViewMode = !isLightboard && design.view === 'exploded' ? 'front' : design.view

  const artRef = useRef<HTMLCanvasElement>(null)
  const altRef = useRef<HTMLCanvasElement>(null)
  const sideRef = useRef<HTMLCanvasElement>(null)
  const uploadRef = useRef<HTMLInputElement>(null)
  const previewInputRef = useRef<HTMLInputElement>(null)
  const imagesRef = useRef<Record<string, HTMLImageElement>>({})
  const threeHitsRef = useRef<ThreeHit[]>([])
  const dragRef = useRef<{ index: number; dx: number; dy: number } | null>(null)
  const explodeRafRef = useRef<number>(0)

  const [showMore, setShowMore] = useState(false)
  const [lockRatio, setLockRatio] = useState(true)
  const [imgTick, setImgTick] = useState(0)
  const [measured, setMeasured] = useState<{ cw: number; ch: number; bounds: ([number, number] | undefined)[] }>({
    cw: 1600, ch: 480, bounds: [],
  })
  const [editingW, setEditingW] = useState<string | null>(null)
  const [editingH, setEditingH] = useState<string | null>(null)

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
    const art = artRef.current
    if (!art) return
    resizeBoardCanvas(art, spec.width, spec.height)
    const bounds = drawFront(
      art,
      design.objects,
      design.bg,
      activeView === 'front' ? design.sel : -1,
      spec,
      imagesRef.current,
      () => setImgTick((t) => t + 1),
      false,
    )

    if (activeView === 'three' && altRef.current) {
      threeHitsRef.current = draw3D(
        altRef.current,
        art,
        design.objects,
        design.bg,
        design.sel,
        spec,
        imagesRef.current,
        design.zoom,
      )
      if (sideRef.current) {
        drawSideProfile(sideRef.current, art, design.objects, design.bg, spec)
      }
    } else if (activeView === 'exploded' && altRef.current) {
      threeHitsRef.current = []
      if (design.explodeSpread > 0) {
        drawExploded(altRef.current, art, design.objects, design.bg, spec, imagesRef.current, design.explodeSpread, true)
      } else {
        draw3D(altRef.current, art, design.objects, design.bg, -1, spec, imagesRef.current, { scale: 1, x: 500, y: 260 })
      }
    }

    setMeasured((prev) => {
      const sameSize = prev.cw === art.width && prev.ch === art.height && prev.bounds.length === bounds.length
      const sameBounds = sameSize && bounds.every((b, i) => prev.bounds[i]?.[0] === b[0] && prev.bounds[i]?.[1] === b[1])
      return sameBounds ? prev : { cw: art.width, ch: art.height, bounds }
    })
  }, [activeView, design.bg, design.explodeSpread, design.objects, design.sel, design.zoom, spec])

  useEffect(() => {
    const id = requestAnimationFrame(redraw)
    return () => cancelAnimationFrame(id)
  }, [redraw, imgTick])

  useEffect(() => {
    const onResize = () => redraw()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [redraw])

  // Non-passive wheel zoom on 3D view
  useEffect(() => {
    const alt = altRef.current
    if (!alt || activeView !== 'three') return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = alt.getBoundingClientRect()
      const px = ((e.clientX - r.left) * alt.width) / r.width
      const py = ((e.clientY - r.top) * alt.height) / r.height
      design.setZoom(design.zoom.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), px, py)
    }
    alt.addEventListener('wheel', onWheel, { passive: false })
    return () => alt.removeEventListener('wheel', onWheel)
  }, [activeView, design])

  // Clean up explode animation on unmount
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

  // Front canvas pointer drag
  const onFrontDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const art = artRef.current
    if (!art) return
    const r = art.getBoundingClientRect()
    const nx = (e.clientX - r.left) / r.width
    const ny = (e.clientY - r.top) / r.height
    const hit = hitTestFront(nx, ny, art.width, art.height, design.objects)
    design.setSel(hit)
    if (hit >= 0) {
      design.snapshotBeforeDrag()
      dragRef.current = { index: hit, dx: nx - design.objects[hit].x, dy: ny - design.objects[hit].y }
      art.setPointerCapture(e.pointerId)
    }
  }

  const onFrontMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current
    const art = artRef.current
    if (!d || !art) return
    const r = art.getBoundingClientRect()
    const nx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width - d.dx))
    const ny = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height - d.dy))
    design.moveObjectPos(d.index, nx, ny)
  }

  const onFrontUp = () => { dragRef.current = null }

  const onThreeClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeView !== 'three') return
    const alt = altRef.current
    const art = artRef.current
    if (!alt || !art) return
    const r = alt.getBoundingClientRect()
    const px = ((e.clientX - r.left) * alt.width) / r.width
    const py = ((e.clientY - r.top) * alt.height) / r.height
    const hit = hitTest3D(px, py, art.width, art.height, design.objects, threeHitsRef.current, design.zoom)
    design.setSel(hit)
  }

  const onThreeDoubleClick = () => {
    if (activeView === 'three' && design.selected?.kind === 'text') {
      previewInputRef.current?.focus()
      previewInputRef.current?.select()
    }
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
    const art = artRef.current
    if (!art) return
    resizeBoardCanvas(art, spec.width, spec.height)
    drawFront(art, design.objects, design.bg, -1, spec, imagesRef.current, () => {}, true)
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

  const availMaterials = materialsFor(isLightboard)
  const views: { id: ViewMode; label: string }[] = [
    { id: 'front', label: 'Front View' },
    { id: 'three', label: '3D + Side' },
    ...(isLightboard ? [{ id: 'exploded' as const, label: 'Exploded' }] : []),
  ]

  return (
    <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/60 px-4 py-3.5 sm:px-5">
        <CardTitle className="flex items-center gap-2.5 text-[15px] font-semibold">
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-cream px-1.5 text-xs font-bold tabular-nums text-cream-foreground">
            03
          </span>
          <span>Live Design Editor</span>
        </CardTitle>
        <div role="tablist" aria-label="View mode" className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-muted/45 p-0.5 text-xs">
          {views.map((v) => {
            const active = activeView === v.id
            return (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  design.setView(v.id)
                  if (v.id === 'exploded' && design.explodeSpread === 0) {
                    setTimeout(() => toggleExplode(), 10)
                  }
                }}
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
      </CardHeader>

      <CardContent className="space-y-3.5 p-4 sm:p-5">
        {/* Clean Primary Toolbar + Board Colour */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" variant="outline" size="sm" className="h-9 bg-card px-3 text-xs font-medium" onClick={() => design.addObject('text')}>
              <Type className="size-3.5" /> Text
            </Button>
            <Button type="button" variant="outline" size="sm" className="h-9 bg-card px-3 text-xs font-medium" onClick={() => design.addObject('shape')}>
              <Square className="size-3.5" /> Shape
            </Button>
            <Button type="button" variant="outline" size="sm" className="h-9 bg-card px-3 text-xs font-medium" onClick={() => uploadRef.current?.click()}>
              <ImagePlus className="size-3.5" /> Logo
            </Button>
            <input ref={uploadRef} type="file" accept="image/*" className="hidden" onChange={onUpload} />
            <Button type="button" variant="outline" size="icon" className="size-9 bg-card" disabled={!design.canUndo} onClick={design.undo} aria-label="Undo" title="Undo">
              <Undo2 className="size-4" />
            </Button>
            <Button type="button" variant="outline" size="icon" className="size-9 bg-card" disabled={!design.canRedo} onClick={design.redo} aria-label="Redo" title="Redo">
              <Redo2 className="size-4" />
            </Button>
            <Button type="button" variant="outline" size="sm" className="h-9 bg-card px-3 text-xs font-medium" onClick={onExportPng}>
              <Download className="size-3.5" /> PNG
            </Button>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-muted-foreground">{direct ? 'Wall:' : 'Board:'}</span>
            <input
              type="color"
              value={design.bg}
              onChange={(e) => design.setBoardColor(e.target.value)}
              aria-label={direct ? 'Wall colour' : 'Signboard colour'}
              className="size-7 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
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
                  'size-6 cursor-pointer rounded-md border transition-transform hover:scale-105',
                  design.bg.toLowerCase() === s.hex ? 'border-brand ring-2 ring-brand/60' : 'border-border',
                )}
              />
            ))}
          </div>
        </div>

        {/* Lightboard Depth + LED Switch */}
        {isLightboard && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border/70 bg-muted/35 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-muted-foreground">Box depth:</span>
              {BOX_DEPTHS.map((d: BoxDepth) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => design.setBoxDepth(d)}
                  className={cn(
                    'h-7 cursor-pointer rounded-md border px-2 font-medium tabular-nums transition-colors',
                    design.boxDepth === d
                      ? 'border-brand/70 bg-cream font-semibold text-cream-foreground'
                      : 'border-border/80 bg-card text-muted-foreground hover:border-brand/50 hover:text-foreground',
                  )}
                >
                  {d}″
                </button>
              ))}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
              <Lightbulb className={cn('size-4', design.ledOn ? 'text-brand' : 'text-muted-foreground')} />
              <span>{design.ledOn ? 'LED ON' : 'LED OFF'}</span>
              <Switch checked={design.ledOn} onCheckedChange={design.setLedOn} aria-label="Toggle LED lighting preview" />
            </label>
          </div>
        )}

        {/* Canvas Stage */}
        <div className="rounded-xl border border-border/70 bg-muted/30 p-3 sm:p-4">
          {activeView === 'front' && (
            <div className="mb-2 text-center text-xs font-semibold text-cream-foreground">
              WIDTH: {fmt(spec.width)} {u} · HEIGHT: {fmt(spec.height)} {u}
            </div>
          )}

          {/* Front 2D artboard (kept mounted so 3D / Exploded / PNG export always have live dimensions) */}
          <div className={cn('flex items-center justify-center gap-2', activeView !== 'front' && 'hidden')}>
            <div className="flex min-w-0 flex-1 justify-center">
              <canvas
                ref={artRef}
                onPointerDown={onFrontDown}
                onPointerMove={onFrontMove}
                onPointerUp={onFrontUp}
                onPointerCancel={onFrontUp}
                className="block max-h-[380px] max-w-full cursor-grab touch-none rounded-md shadow-md active:cursor-grabbing"
              />
            </div>
            <div className="hidden shrink-0 rounded bg-cream px-1.5 py-2 text-[11px] font-bold text-cream-foreground [writing-mode:vertical-rl] sm:block">
              H: {fmt(spec.height)} {u}
            </div>
          </div>

          {/* 3D + Exploded Canvas */}
          <div className={cn('relative', activeView === 'front' && 'hidden')}>
            <canvas
              ref={altRef}
              width={1000}
              height={520}
              onClick={onThreeClick}
              onDoubleClick={onThreeDoubleClick}
              className={cn('block w-full rounded-lg', activeView === 'three' ? 'cursor-pointer' : 'cursor-default')}
            />
            {activeView === 'three' && (
              <div className="absolute top-2 right-2 flex items-center gap-1 rounded-lg border border-border/80 bg-card/90 p-1 text-xs shadow-xs backdrop-blur">
                <button
                  type="button"
                  onClick={() => design.setZoom(design.zoom.scale / 1.25)}
                  aria-label="Zoom out"
                  className="grid size-7 cursor-pointer place-items-center rounded text-muted-foreground hover:bg-red-500/15 hover:text-red-500"
                >
                  <Minus className="size-3.5" />
                </button>
                <span className="min-w-11 text-center font-medium tabular-nums">{Math.round(design.zoom.scale * 100)}%</span>
                <button
                  type="button"
                  onClick={() => design.setZoom(design.zoom.scale * 1.25)}
                  aria-label="Zoom in"
                  className="grid size-7 cursor-pointer place-items-center rounded text-muted-foreground hover:bg-emerald-500/15 hover:text-emerald-500"
                >
                  <Plus className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => design.setZoom(1)}
                  className="cursor-pointer rounded px-1.5 py-1 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  Reset
                </button>
              </div>
            )}
          </div>

          {/* Side Profile below 3D View */}
          {activeView === 'three' && (
            <div className="mt-3 space-y-1">
              <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Side view</div>
              <canvas ref={sideRef} width={1000} height={280} className="block w-full rounded-lg" />
            </div>
          )}

          {/* Explode / Assemble button */}
          {activeView === 'exploded' && (
            <div className="mt-3 text-center">
              <Button type="button" size="sm" className="h-9 px-5 font-semibold" onClick={toggleExplode}>
                {design.explodeSpread > 50 ? 'Assemble Lightboard' : 'Explode Lightboard'}
              </Button>
            </div>
          )}

          <p className="mt-2 text-center text-xs text-muted-foreground">
            {activeView === 'front'
              ? 'Drag objects on the board · click a row below to edit or ✕ to delete'
              : activeView === 'three'
                ? 'Scroll wheel to zoom 3D · click an object to select · double-click text to edit'
                : 'Click Explode / Assemble to inspect the 5 Lightboard layers'}
          </p>
        </div>

        {/* Calm Selected Object Card + Object List */}
        <div className="space-y-3 rounded-xl border border-border/70 bg-muted/25 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold tracking-wider text-muted-foreground uppercase">
              Selected object
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!selObj}
                onClick={() => setShowMore((v) => !v)}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-border/80 bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-45"
              >
                <span>Transform &amp; Style</span>
                <ChevronDown className={cn('size-3.5 transition-transform', showMore && 'rotate-180')} />
              </button>
              {selObj && (
                <button
                  type="button"
                  onClick={() => design.deleteObjectAt(design.sel)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-red-500/35 bg-red-500/10 px-2.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </button>
              )}
            </div>
          </div>

          {/* Quick Inline Edit Row */}
          {selObj ? (
            <>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {selObj.kind === 'text' ? (
                  <Input
                    ref={previewInputRef}
                    value={selObj.text}
                    onChange={(e) => design.updateSelected({ text: e.target.value }, false)}
                    placeholder="Type wording here…"
                    aria-label="Edit selected text"
                    className="h-10 bg-card text-sm sm:col-span-2 dark:bg-input/30"
                  />
                ) : (
                  <div className="flex h-10 items-center gap-2 rounded-lg border border-input bg-card px-3 text-muted-foreground sm:col-span-2 dark:bg-input/30">
                    {selObj.kind === 'image' && selObj.src ? (
                      <img src={selObj.src} alt="" className="h-6 w-8 object-contain" />
                    ) : (
                      <span className="size-4 rounded" style={{ backgroundColor: selObj.color }} />
                    )}
                    <span className="truncate font-medium text-foreground">
                      {selObj.kind === 'image' ? selObj.text || 'Uploaded logo' : 'Rectangle shape'}
                    </span>
                  </div>
                )}

                {objectMode && raised(selObj.material) ? (
                  <Select
                    value={String(selObj.thickness || 5)}
                    onValueChange={(v) => design.updateSelected({ thickness: Number(v) })}
                  >
                    <SelectTrigger className="h-10 w-full bg-card text-sm data-[size=default]:h-10 dark:bg-input/30" aria-label="Object thickness">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper">
                      {OBJECT_THICKNESSES.map((t) => (
                        <SelectItem key={t} value={String(t)}>{t} mm depth</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="flex h-10 items-center justify-center rounded-lg border border-border/70 bg-muted/40 text-muted-foreground">
                    Flat (no depth)
                  </div>
                )}
              </div>

              {/* Per-object material pills (shown in object mode) */}
              {objectMode && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-0.5 text-[11px] font-medium text-muted-foreground">Material:</span>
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
                            : 'border-border/80 bg-card text-muted-foreground hover:border-brand/50 hover:text-foreground',
                        )}
                      >
                        {mat}
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Collapsible Transform & Style Drawer */}
              {showMore && (
                <div className="space-y-3 rounded-xl border border-border/80 bg-card p-3.5">
                  {/* Style row: colour, font, bold, layers */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="grid gap-1">
                      <Label className="text-[11px] text-muted-foreground">Colour</Label>
                      <input
                        type="color"
                        value={selObj.color}
                        onChange={(e) => design.updateSelected({ color: e.target.value }, false)}
                        className="h-9 w-full cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                      />
                    </div>
                    <div className="grid gap-1 sm:col-span-2">
                      <Label className="text-[11px] text-muted-foreground">Font</Label>
                      <Select value={selObj.font} onValueChange={(font) => design.updateSelected({ font })} disabled={selObj.kind !== 'text'}>
                        <SelectTrigger className="h-9 w-full bg-card text-xs data-[size=default]:h-9 dark:bg-input/30">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper">
                          {DESIGN_FONTS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-1">
                      <Label className="text-[11px] text-muted-foreground">Weight / Layer</Label>
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          variant={selObj.bold ? 'default' : 'outline'}
                          size="icon"
                          className="size-9"
                          disabled={selObj.kind !== 'text'}
                          onClick={() => design.updateSelected({ bold: !selObj.bold })}
                          aria-label="Toggle bold"
                          title="Bold"
                        >
                          <Bold className="size-4" />
                        </Button>
                        <Button type="button" variant="outline" size="icon" className="size-9 bg-card" onClick={() => design.moveLayer(1)} aria-label="Bring forward" title="Bring forward">
                          <ArrowUp className="size-4" />
                        </Button>
                        <Button type="button" variant="outline" size="icon" className="size-9 bg-card" onClick={() => design.moveLayer(-1)} aria-label="Send backward" title="Send backward">
                          <ArrowDown className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Sliders: Size & Rotation */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-[11px] font-medium text-muted-foreground">
                      <span className="flex justify-between"><span>Size</span><span className="tabular-nums">{Math.round(selObj.size)}%</span></span>
                      <input
                        type="range"
                        min={1}
                        max={100}
                        value={selObj.size}
                        onChange={(e) => design.updateSelected({ size: Number(e.target.value) }, false)}
                        className="accent-brand"
                      />
                    </label>
                    <label className="grid gap-1 text-[11px] font-medium text-muted-foreground">
                      <span className="flex justify-between"><span>Rotation</span><span className="tabular-nums">{Math.round(selObj.rot)}°</span></span>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={selObj.rot}
                        onChange={(e) => design.updateSelected({ rot: Number(e.target.value) }, false)}
                        className="accent-brand"
                      />
                    </label>
                  </div>

                  {/* Alignment & Rotation Quick Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button type="button" variant="outline" size="sm" className="h-8 bg-card px-2 text-xs" onClick={() => design.centreSelected(true, false)} title="Centre horizontally">
                      <AlignCenterHorizontal className="size-3.5" /> X
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="h-8 bg-card px-2 text-xs" onClick={() => design.centreSelected(false, true)} title="Centre vertically">
                      <AlignCenterVertical className="size-3.5" /> Y
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="h-8 bg-card px-2 text-xs" onClick={() => design.centreSelected(true, true)} title="Centre both">
                      <Crosshair className="size-3.5" /> Center
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="h-8 bg-card px-2 text-xs" onClick={() => design.rotateSelected(selObj.rot - 90)} title="Rotate -90°">
                      <RotateCcw className="size-3.5" /> −90°
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="h-8 bg-card px-2 text-xs" onClick={() => design.rotateSelected(selObj.rot + 90)} title="Rotate +90°">
                      <RotateCw className="size-3.5" /> +90°
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="h-8 bg-card px-2 text-xs" onClick={() => design.rotateSelected(0)} title="Reset angle">
                      0°
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="ml-auto h-8 px-2 text-xs text-muted-foreground" onClick={design.resetTemplate}>
                      Reset template
                    </Button>
                  </div>

                  {/* Exact Real-world Width / Height + Lock Ratio */}
                  <div className="grid grid-cols-2 gap-2.5 border-t border-border/60 pt-2.5">
                    <div className="grid gap-1">
                      <Label htmlFor="obj-real-w" className="text-[11px] text-muted-foreground">Object Width ({u})</Label>
                      <Input
                        id="obj-real-w"
                        type="number"
                        step="any"
                        min={0.01}
                        value={editingW ?? (selReal ? fmt(selReal[0]) : '')}
                        onChange={(e) => setEditingW(e.target.value)}
                        onBlur={(e) => commitRealSize(0, e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
                        className="h-9 bg-card text-sm tabular-nums dark:bg-input/30"
                      />
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor="obj-real-h" className="text-[11px] text-muted-foreground">Object Height ({u})</Label>
                      <Input
                        id="obj-real-h"
                        type="number"
                        step="any"
                        min={0.01}
                        value={editingH ?? (selReal ? fmt(selReal[1]) : '')}
                        onChange={(e) => setEditingH(e.target.value)}
                        onBlur={(e) => commitRealSize(1, e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
                        className="h-9 bg-card text-sm tabular-nums dark:bg-input/30"
                      />
                    </div>
                    <label className="col-span-2 inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                      <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} className="size-3.5 accent-brand" />
                      Lock aspect ratio
                    </label>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-between rounded-lg border border-dashed border-border px-3 py-2.5 text-muted-foreground">
              <span>No object selected — click an object on the board or add one above.</span>
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={design.resetTemplate}>
                Reset template
              </Button>
            </div>
          )}

          {/* Object Measurements List with per-row ✕ Delete */}
          <div className="divide-y divide-border/60 overflow-hidden rounded-lg border border-border/80 bg-card">
            {design.objects.length === 0 ? (
              <div className="px-3 py-3 text-center text-muted-foreground">
                Board is empty — click <b>+ Text</b>, <b>+ Shape</b>, or <b>Logo</b> above.
              </div>
            ) : (
              design.objects.map((o, i) => {
                const b = measured.bounds[i]
                const real = b ? objectRealSize({ ...o, bounds: b }, measured.cw, measured.ch, spec.width, spec.height) : null
                const name = o.kind === 'text' ? o.text || '(empty text)' : o.kind === 'image' ? o.text || 'Logo / Image' : 'Shape'
                const active = i === design.sel
                return (
                  <div
                    key={i}
                    className={cn(
                      'flex items-center justify-between gap-2 px-3 py-2 transition-colors',
                      active ? 'bg-cream/80 font-medium text-foreground dark:bg-cream' : 'text-muted-foreground hover:bg-muted/40',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => design.setSel(i)}
                      className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-left"
                    >
                      <span className="truncate text-foreground">{i + 1}. {name}</span>
                      <span className="shrink-0 text-[11px] tabular-nums opacity-85">
                        {real ? `${fmt(real[0])} × ${fmt(real[1])} ${u}` : '—'}
                        {objectMode ? ` · ${o.material}${raised(o.material) ? ` · ${o.thickness || 5}mm` : ''}` : ''}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => design.deleteObjectAt(i)}
                      aria-label={`Delete ${name}`}
                      title={`Delete ${name}`}
                      className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
