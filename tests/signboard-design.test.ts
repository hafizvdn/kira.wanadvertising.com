import { describe, expect, it } from 'vitest'
import {
  applyRealSize,
  commitHistory,
  createHistory,
  createObject,
  defaultTemplate,
  normalizeAngle,
  objectRealSize,
  raised,
  redoHistory,
  undoHistory,
} from '@/components/signboard/design-model'
import { hitTestFrontHandle } from '@/components/signboard/render'

describe('signboard design model', () => {
  it('defaultTemplate creates two starter text layers on #252525', () => {
    const t = defaultTemplate()
    expect(t.bg).toBe('#252525')
    expect(t.objects).toHaveLength(2)
    expect(t.objects[0].text).toBe('YOUR BUSINESS')
    expect(t.objects[1].text).toBe('YOUR TAGLINE HERE')
  })

  it('raised() identifies flat vs 3D extruded object materials', () => {
    expect(raised('PVC Board')).toBe(true)
    expect(raised('Acrylic')).toBe(true)
    expect(raised('Plotting Sticker')).toBe(false)
    expect(raised('UV Printed 1200dpi')).toBe(false)
  })

  it('history reducer commits, undoes, and redoes snapshots cleanly', () => {
    let h = createHistory()
    expect(h.past).toHaveLength(0)

    const added = {
      ...h.present,
      objects: [...h.present.objects, createObject('shape')],
    }
    h = commitHistory(h, added)
    expect(h.present.objects).toHaveLength(3)
    expect(h.past).toHaveLength(1)

    h = undoHistory(h)
    expect(h.present.objects).toHaveLength(2)
    expect(h.future).toHaveLength(1)

    h = redoHistory(h)
    expect(h.present.objects).toHaveLength(3)
    expect(h.future).toHaveLength(0)

    // New commit clears future redo branch
    h = undoHistory(h)
    h = commitHistory(h, { ...h.present, bg: '#ffffff' })
    expect(h.present.bg).toBe('#ffffff')
    expect(h.future).toHaveLength(0)
  })

  it('converts pixel bounds to real-world size and scales with or without aspect lock', () => {
    const obj = createObject('text', { bounds: [800, 240], sx: 1, sy: 1 })
    // Board 10×3 ft on 1600×480 px canvas → 800px = 5ft, 240px = 1.5ft
    const real = objectRealSize(obj, 1600, 480, 10, 3)
    expect(real).toEqual([5, 1.5])

    // Double width with lockRatio = true scales both sx and sy by 2
    expect(applyRealSize(obj, 0, 10, 1600, 10, true)).toEqual({ sx: 2, sy: 2 })

    // Double width with lockRatio = false scales only sx
    expect(applyRealSize(obj, 0, 10, 1600, 10, false)).toEqual({ sx: 2, sy: 1 })

    // Change height with lockRatio = false scales only sy
    expect(applyRealSize(obj, 1, 3, 480, 3, false)).toEqual({ sx: 1, sy: 2 })
  })

  it('normalizes rotation angles into [-180, 180)', () => {
    expect(normalizeAngle(0)).toBe(0)
    expect(normalizeAngle(270)).toBe(-90)
    expect(normalizeAngle(-270)).toBe(90)
  })

  it('hitTestFrontHandle detects corner resize and top rotate handles accurately', () => {
    const obj = createObject('shape', { x: 0.5, y: 0.5, rot: 0, bounds: [200, 100] })
    // Canvas 1000x500 → center (500, 250), top-right corner (600, 200) → nx=0.6, ny=0.4
    expect(hitTestFrontHandle(0.6, 0.4, 1000, 500, obj)).toBe('resize')
    // Top rotate knob is at (500, 250 - 50 - stem) where stem = max(26, 500*0.065) = 32.5 → y = 167.5 → ny = 0.335
    expect(hitTestFrontHandle(0.5, 167.5 / 500, 1000, 500, obj)).toBe('rotate')
    // Center of object is not a handle
    expect(hitTestFrontHandle(0.5, 0.5, 1000, 500, obj)).toBeNull()
  })
})
