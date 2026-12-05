export type ObjectKind = 'text' | 'shape' | 'image'
export type ViewMode = 'front' | 'three' | 'exploded'

export type ObjectMaterial = 'Plotting Sticker' | 'UV Printed 1200dpi' | 'PVC Board' | 'Acrylic'

export const OBJECT_THICKNESSES = [3, 5, 10, 15, 20] as const
export type ObjectThickness = (typeof OBJECT_THICKNESSES)[number]

export const DESIGN_FONTS = ['Poppins', 'Arial', 'Georgia', 'Verdana', 'Impact', 'Courier New'] as const

export interface DesignObject {
  kind: ObjectKind
  text: string
  src?: string
  x: number // normalized 0–1
  y: number // normalized 0–1
  size: number // % of min(canvasW, canvasH)
  rot: number // degrees -180..180
  sx: number
  sy: number
  color: string
  font: string
  bold: boolean
  material: ObjectMaterial
  thickness: number
  /** Pixel bounding box [width, height] computed by drawFront before rotation. */
  bounds?: [number, number]
}

export interface DesignSnapshot {
  objects: DesignObject[]
  bg: string
}

export interface HistoryState {
  past: DesignSnapshot[]
  present: DesignSnapshot
  future: DesignSnapshot[]
}

export const DESIGN_STORAGE_KEY = 'wan-signboard-design'

export const raised = (material?: string): boolean =>
  material !== 'Plotting Sticker' && material !== 'UV Printed 1200dpi'

export function materialsFor(isLightboard: boolean): ObjectMaterial[] {
  return isLightboard
    ? ['Plotting Sticker', 'UV Printed 1200dpi', 'PVC Board', 'Acrylic']
    : ['Plotting Sticker', 'PVC Board', 'Acrylic']
}

export function defaultTemplate(): DesignSnapshot {
  return {
    bg: '#252525',
    objects: [
      {
        kind: 'text',
        text: 'YOUR BUSINESS',
        x: 0.5,
        y: 0.43,
        size: 22,
        rot: 0,
        sx: 1,
        sy: 1,
        color: '#fff8dc',
        font: 'Poppins',
        bold: true,
        material: 'PVC Board',
        thickness: 5,
      },
      {
        kind: 'text',
        text: 'YOUR TAGLINE HERE',
        x: 0.5,
        y: 0.7,
        size: 8,
        rot: 0,
        sx: 1,
        sy: 1,
        color: '#ffcc08',
        font: 'Poppins',
        bold: false,
        material: 'PVC Board',
        thickness: 5,
      },
    ],
  }
}

export function createObject(kind: ObjectKind, extra: Partial<DesignObject> = {}): DesignObject {
  return {
    kind,
    text: 'Your text',
    x: 0.5,
    y: 0.5,
    size: kind === 'text' ? 15 : 35,
    rot: 0,
    sx: 1,
    sy: 1,
    color: '#fff8dc',
    font: 'Poppins',
    bold: true,
    material: 'PVC Board',
    thickness: 5,
    ...extra,
  }
}

export function cloneSnapshot(s: DesignSnapshot): DesignSnapshot {
  return {
    bg: s.bg,
    objects: s.objects.map((o) => ({
      ...o,
      bounds: o.bounds ? [o.bounds[0], o.bounds[1]] : undefined,
    })),
  }
}

export function createHistory(initial: DesignSnapshot = defaultTemplate()): HistoryState {
  return { past: [], present: cloneSnapshot(initial), future: [] }
}

const MAX_HISTORY = 50

export function commitHistory(state: HistoryState, next: DesignSnapshot): HistoryState {
  const past = [...state.past, cloneSnapshot(state.present)]
  if (past.length > MAX_HISTORY) past.shift()
  return { past, present: cloneSnapshot(next), future: [] }
}

export function replacePresent(state: HistoryState, next: DesignSnapshot): HistoryState {
  return { ...state, present: cloneSnapshot(next) }
}

export function undoHistory(state: HistoryState): HistoryState {
  if (state.past.length === 0) return state
  const previous = state.past[state.past.length - 1]
  return {
    past: state.past.slice(0, -1),
    present: cloneSnapshot(previous),
    future: [cloneSnapshot(state.present), ...state.future],
  }
}

export function redoHistory(state: HistoryState): HistoryState {
  if (state.future.length === 0) return state
  const [next, ...rest] = state.future
  return {
    past: [...state.past, cloneSnapshot(state.present)],
    present: cloneSnapshot(next),
    future: rest,
  }
}

export function normalizeAngle(deg: number): number {
  if (!Number.isFinite(deg)) return 0
  return (((deg + 180) % 360) + 360) % 360 - 180
}

/** Convert an object's pixel bounds to real-world [width, height] in the current board unit. */
export function objectRealSize(
  obj: DesignObject,
  canvasW: number,
  canvasH: number,
  boardW: number,
  boardH: number,
): [number, number] | null {
  if (!obj.bounds || canvasW <= 0 || canvasH <= 0 || boardW <= 0 || boardH <= 0) return null
  return [
    (obj.bounds[0] / canvasW) * boardW,
    (obj.bounds[1] / canvasH) * boardH,
  ]
}

/**
 * Compute updated sx/sy scale multipliers when the user enters an exact real-world
 * width (axis=0) or height (axis=1), respecting lockRatio.
 */
export function applyRealSize(
  obj: DesignObject,
  axis: 0 | 1,
  targetReal: number,
  canvasSize: number,
  boardSize: number,
  lockRatio: boolean,
): { sx: number; sy: number } | null {
  const curPx = obj.bounds?.[axis]
  if (!curPx || curPx <= 0 || !Number.isFinite(targetReal) || targetReal <= 0 || canvasSize <= 0 || boardSize <= 0) {
    return null
  }
  const ratio = (targetReal * canvasSize) / boardSize / curPx
  if (!Number.isFinite(ratio) || ratio <= 0) return null
  const curSx = obj.sx || 1
  const curSy = obj.sy || 1
  return {
    sx: axis === 0 || lockRatio ? curSx * ratio : curSx,
    sy: axis === 1 || lockRatio ? curSy * ratio : curSy,
  }
}

export function loadSavedDesign(): DesignSnapshot | null {
  try {
    const raw = localStorage.getItem(DESIGN_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<DesignSnapshot>
    if (typeof parsed.bg !== 'string' || !Array.isArray(parsed.objects)) return null
    return {
      bg: parsed.bg,
      objects: parsed.objects.map((o) => createObject(o.kind ?? 'text', o)),
    }
  } catch {
    return null
  }
}

export function saveDesign(snapshot: DesignSnapshot): boolean {
  try {
    const slim: DesignSnapshot = {
      bg: snapshot.bg,
      objects: snapshot.objects.map((o) => {
        const { bounds: _, ...rest } = o
        return rest
      }),
    }
    localStorage.setItem(DESIGN_STORAGE_KEY, JSON.stringify(slim))
    return true
  } catch {
    // Storage quota exceeded (e.g. large uploaded image) — skip silently
    return false
  }
}
