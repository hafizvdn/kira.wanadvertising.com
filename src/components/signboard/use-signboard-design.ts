import { useCallback, useEffect, useState } from 'react'
import type { BoxDepth } from '@/lib/pricing/signboard'
import {
  applyRealSize,
  commitHistory,
  createHistory,
  createObject,
  defaultTemplate,
  loadSavedDesign,
  normalizeAngle,
  redoHistory,
  replacePresent,
  saveDesign,
  undoHistory,
  type DesignObject,
  type HistoryState,
  type ObjectKind,
  type ViewMode,
} from './design-model'

export interface ZoomState {
  scale: number
  x: number
  y: number
}

export function useSignboardDesign() {
  const [history, setHistory] = useState<HistoryState>(() => createHistory(loadSavedDesign() ?? defaultTemplate()))
  const [sel, setSel] = useState<number>(0)
  const [view, setView] = useState<ViewMode>('front')
  const [ledOn, setLedOn] = useState(true)
  const [boxDepth, setBoxDepth] = useState<BoxDepth>(6)
  const [zoom, setZoomState] = useState<ZoomState>({ scale: 1, x: 500, y: 260 })
  const [explodeSpread, setExplodeSpread] = useState(0)

  const { objects, bg } = history.present
  const selected = sel >= 0 && sel < objects.length ? objects[sel] : null

  // Autosave to localStorage (silently skipped if quota exceeded)
  useEffect(() => {
    saveDesign(history.present)
  }, [history.present])

  const commit = useCallback((updater: (cur: { objects: DesignObject[]; bg: string }) => { objects: DesignObject[]; bg: string }) => {
    setHistory((h) => commitHistory(h, updater(h.present)))
  }, [])

  const updateLive = useCallback((updater: (cur: { objects: DesignObject[]; bg: string }) => { objects: DesignObject[]; bg: string }) => {
    setHistory((h) => replacePresent(h, updater(h.present)))
  }, [])

  const snapshotBeforeDrag = useCallback(() => {
    setHistory((h) => commitHistory(h, h.present))
  }, [])

  const addObject = useCallback((kind: ObjectKind, extra?: Partial<DesignObject>) => {
    setHistory((h) => {
      const nextObj = createObject(kind, extra)
      const next = { ...h.present, objects: [...h.present.objects, nextObj] }
      setSel(next.objects.length - 1)
      return commitHistory(h, next)
    })
  }, [])

  const deleteObjectAt = useCallback((index: number) => {
    setHistory((h) => {
      if (index < 0 || index >= h.present.objects.length) return h
      const nextObjects = h.present.objects.filter((_, i) => i !== index)
      setSel((cur) => {
        if (cur === index) return nextObjects.length ? Math.min(index, nextObjects.length - 1) : -1
        if (cur > index) return cur - 1
        return cur
      })
      return commitHistory(h, { ...h.present, objects: nextObjects })
    })
  }, [])

  const duplicateSelected = useCallback(() => {
    setHistory((h) => {
      if (sel < 0 || sel >= h.present.objects.length) return h
      const src = h.present.objects[sel]
      const copy: DesignObject = {
        ...src,
        x: Math.min(0.95, src.x + 0.03),
        y: Math.min(0.92, src.y + 0.05),
        bounds: undefined,
      }
      const nextObjects = [...h.present.objects, copy]
      setSel(nextObjects.length - 1)
      return commitHistory(h, { ...h.present, objects: nextObjects })
    })
  }, [sel])

  const updateSelected = useCallback((patch: Partial<DesignObject>, recordHistory = true) => {
    const fn = recordHistory ? commit : updateLive
    fn((cur) => {
      if (sel < 0 || sel >= cur.objects.length) return cur
      return {
        ...cur,
        objects: cur.objects.map((o, i) => (i === sel ? { ...o, ...patch } : o)),
      }
    })
  }, [sel, commit, updateLive])

  const moveObjectPos = useCallback((index: number, x: number, y: number) => {
    updateLive((cur) => ({
      ...cur,
      objects: cur.objects.map((o, i) => (i === index ? { ...o, x, y } : o)),
    }))
  }, [updateLive])

  const setBoardColor = useCallback((nextBg: string) => {
    commit((cur) => (cur.bg === nextBg ? cur : { ...cur, bg: nextBg }))
  }, [commit])

  const centreSelected = useCallback((cx: boolean, cy: boolean) => {
    updateSelected({
      ...(cx ? { x: 0.5 } : {}),
      ...(cy ? { y: 0.5 } : {}),
    })
  }, [updateSelected])

  const rotateSelected = useCallback((deg: number) => {
    updateSelected({ rot: normalizeAngle(deg) })
  }, [updateSelected])

  const resizeSelectedReal = useCallback(
    (axis: 0 | 1, targetReal: number, canvasSize: number, boardSize: number, lockRatio: boolean, bounds?: [number, number]) => {
      commit((cur) => {
        if (sel < 0 || sel >= cur.objects.length) return cur
        const o = bounds ? { ...cur.objects[sel], bounds } : cur.objects[sel]
        const nextScale = applyRealSize(o, axis, targetReal, canvasSize, boardSize, lockRatio)
        if (!nextScale) return cur
        return {
          ...cur,
          objects: cur.objects.map((item, i) => (i === sel ? { ...item, ...nextScale } : item)),
        }
      })
    },
    [sel, commit],
  )

  const moveLayer = useCallback((dir: 1 | -1) => {
    setHistory((h) => {
      const target = sel + dir
      if (sel < 0 || target < 0 || target >= h.present.objects.length) return h
      const copy = [...h.present.objects]
      const tmp = copy[sel]
      copy[sel] = copy[target]
      copy[target] = tmp
      setSel(target)
      return commitHistory(h, { ...h.present, objects: copy })
    })
  }, [sel])

  const resetTemplate = useCallback(() => {
    setHistory((h) => commitHistory(h, defaultTemplate()))
    setSel(0)
  }, [])

  const undo = useCallback(() => {
    setHistory((h) => {
      const next = undoHistory(h)
      setSel((cur) => (cur >= next.present.objects.length ? next.present.objects.length - 1 : cur))
      return next
    })
  }, [])

  const redo = useCallback(() => {
    setHistory((h) => {
      const next = redoHistory(h)
      setSel((cur) => (cur >= next.present.objects.length ? next.present.objects.length - 1 : cur))
      return next
    })
  }, [])

  const setZoom = useCallback((nextScale: number, px = 500, py = 260) => {
    setZoomState((cur) => {
      const clamped = Math.max(1, Math.min(4, nextScale))
      if (clamped === 1) return { scale: 1, x: 500, y: 260 }
      if (clamped === cur.scale) return cur
      return {
        scale: clamped,
        x: (px - (clamped * (px - cur.x * (1 - cur.scale))) / cur.scale) / (1 - clamped),
        y: (py - (clamped * (py - cur.y * (1 - cur.scale))) / cur.scale) / (1 - clamped),
      }
    })
  }, [])

  return {
    objects,
    bg,
    sel,
    setSel,
    selected,
    view,
    setView,
    ledOn,
    setLedOn,
    boxDepth,
    setBoxDepth,
    zoom,
    setZoom,
    explodeSpread,
    setExplodeSpread,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    addObject,
    deleteObjectAt,
    duplicateSelected,
    updateSelected,
    moveObjectPos,
    snapshotBeforeDrag,
    setBoardColor,
    centreSelected,
    rotateSelected,
    resizeSelectedReal,
    moveLayer,
    resetTemplate,
    undo,
    redo,
  }
}

export type SignboardDesignApi = ReturnType<typeof useSignboardDesign>
