import { describe, expect, it } from 'vitest'
import { calcSignboard, signboardOptions, type SignboardInput } from '@/lib/pricing/signboard'

const baseInput = (overrides: Partial<SignboardInput> = {}): SignboardInput => ({
  type: 'standard',
  base: 'acp',
  finish: 'plain',
  width: 10,
  height: 3,
  unit: 'ft',
  qty: 1,
  materialRate: 8,
  frame: 100,
  finishing: 0,
  lighting: 0,
  installation: 0,
  minimum: 0,
  ...overrides,
})

describe('signboard v6.5 pricing', () => {
  it('standard ACP 10×3 ft rate 8 + frame 100 = RM 340.00 (v6.5 parity)', () => {
    const r = calcSignboard(baseInput())
    expect(r.valid).toBe(true)
    expect(r.priced).toBe(true)
    expect(r.areaEach).toBeCloseTo(30)
    expect(r.unitPrice).toBeCloseTo(340)
    expect(r.total).toBeCloseTo(340)
    expect(r.hasSteelFrame).toBe(true)
  })

  it('adds finishing, lighting per unit and installation once per order', () => {
    const r = calcSignboard(baseInput({ qty: 2, finishing: 50, lighting: 120, installation: 300 }))
    // unit = 30*8 + 100 + 50 + 120 = 510; total = 510*2 + 300 = 1320
    expect(r.unitPrice).toBeCloseTo(510)
    expect(r.total).toBeCloseTo(1320)
  })

  it('direct wall mount ignores material rate and frame cost', () => {
    const r = calcSignboard(baseInput({
      base: 'direct',
      materialRate: null,
      frame: 250,
      finishing: 180,
      lighting: 70,
      installation: 150,
    }))
    expect(r.priced).toBe(true)
    expect(r.direct).toBe(true)
    expect(r.hasSteelFrame).toBe(false)
    expect(r.unitPrice).toBeCloseTo(250)
    expect(r.total).toBeCloseTo(400)
  })

  it('lightboard UV 1200dpi 8×2 ft uses RM 30/sqft package and ignores frame & lighting (v6.5 parity)', () => {
    const r = calcSignboard(baseInput({
      type: 'lightboard',
      base: 'poly_lightbox',
      finish: 'uv1200',
      width: 8,
      height: 2,
      materialRate: null,
      frame: 999,
      lighting: 999,
      finishing: 0,
      installation: 0,
    }))
    expect(r.priced).toBe(true)
    expect(r.packageUV).toBe(true)
    expect(r.areaEach).toBeCloseTo(16)
    expect(r.unitPrice).toBeCloseTo(480)
    expect(r.total).toBeCloseTo(480)
  })

  it('lightboard UV package adds additional object cost per unit and installation once', () => {
    const r = calcSignboard(baseInput({
      type: 'lightboard',
      base: 'poly_lightbox',
      finish: 'uv1200',
      width: 8,
      height: 2,
      qty: 2,
      finishing: 40,
      installation: 200,
    }))
    expect(r.unitPrice).toBeCloseTo(520)
    expect(r.total).toBeCloseTo(1240)
  })

  it('minimum charge applies per unit before multiplying by qty and adding installation', () => {
    const r = calcSignboard(baseInput({
      width: 2,
      height: 2,
      qty: 3,
      materialRate: 10,
      frame: 0,
      minimum: 150,
      installation: 100,
    }))
    expect(r.minApplied).toBe(true)
    expect(r.unitPrice).toBeCloseTo(150)
    expect(r.total).toBeCloseTo(550)
  })

  it('converts inches, cm, and mm accurately to sqft', () => {
    const inRes = calcSignboard(baseInput({ width: 120, height: 36, unit: 'in', frame: 0 }))
    expect(inRes.areaEach).toBeCloseTo(30)
    const cmRes = calcSignboard(baseInput({ width: 304.8, height: 91.44, unit: 'cm', frame: 0 }))
    expect(cmRes.areaEach).toBeCloseTo(30, 2)
    const mmRes = calcSignboard(baseInput({ width: 3048, height: 914.4, unit: 'mm', frame: 0 }))
    expect(mmRes.areaEach).toBeCloseTo(30, 2)
  })

  it('marks missing material rate or invalid dimensions as not priced', () => {
    const missing = calcSignboard(baseInput({ materialRate: null }))
    expect(missing.valid).toBe(true)
    expect(missing.priced).toBe(false)
    expect(missing.pendingReason).toBe('Enter material rate')

    const zero = calcSignboard(baseInput({ width: 0 }))
    expect(zero.valid).toBe(false)
    expect(zero.priced).toBe(false)
  })

  it('signboardOptions exposes exact steel frame, base, finish, and content visibility rules', () => {
    expect(signboardOptions('standard', 'acp').showSteelFrame).toBe(true)
    expect(signboardOptions('road', 'metal').showSteelFrame).toBe(true)
    expect(signboardOptions('boxup', 'acp').showSteelFrame).toBe(false)
    expect(signboardOptions('standard', 'direct').showSteelFrame).toBe(false)
    expect(signboardOptions('standard', 'direct').showFinish).toBe(false)
    expect(signboardOptions('standard', 'direct').forcePvc2d).toBe(true)

    const light = signboardOptions('lightboard', 'poly_lightbox')
    expect(light.isLightboard).toBe(true)
    expect(light.showSteelFrame).toBe(false)
    expect(light.showContent).toBe(false)
    expect(Object.keys(light.bases)).toEqual(['poly_lightbox'])
    expect(Object.keys(light.finishes)).toEqual(['plain', 'uv1200', 'vinyl'])
  })
})
