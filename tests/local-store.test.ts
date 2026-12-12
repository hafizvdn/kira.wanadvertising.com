import { beforeEach, describe, expect, it, vi } from 'vitest'
import { asObject, localEntry } from '../src/lib/local-store'

function memoryStorage(opts: { failWrites?: boolean } = {}) {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (opts.failWrites) throw new Error('quota')
      m.set(k, v)
    },
    removeItem: (k: string) => void m.delete(k),
  }
}

beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()))

describe('localEntry', () => {
  const entry = () => localEntry<Record<string, number>>('k', { fallback: () => ({}), parse: asObject })

  it('round-trips and clears', () => {
    const e = entry()
    expect(e.set({ a: 1 })).toBe(true)
    expect(e.get()).toEqual({ a: 1 })
    e.clear()
    expect(e.get()).toEqual({})
  })

  it('reads corrupt or rejected data as the fallback', () => {
    localStorage.setItem('k', '{not json')
    expect(entry().get()).toEqual({})
    localStorage.setItem('k', '[1,2]')
    expect(entry().get()).toEqual({})
  })

  it('reports a refused write instead of throwing', () => {
    vi.stubGlobal('localStorage', memoryStorage({ failWrites: true }))
    expect(entry().set({ a: 1 })).toBe(false)
  })
})
