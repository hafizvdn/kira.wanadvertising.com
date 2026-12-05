import { describe, expect, it } from 'vitest'
import { diffRows, normalizeRow, parseRateInput, rowFullKey, type AdminRow } from '@/lib/admin'

describe('admin helpers', () => {
  it('computes canonical full keys without duplicating calculator prefix', () => {
    expect(rowFullKey({ calculator: 'sticker', key: 'white' })).toBe('sticker.white')
    expect(rowFullKey({ calculator: 'sticker', key: 'sticker.white' })).toBe('sticker.white')
    expect(rowFullKey({ calculator: '', key: 'custom_fee' })).toBe('custom_fee')
    expect(rowFullKey({ calculator: 'board', key: '  ' })).toBe('')
  })

  it('validates rate inputs including blank (manual) and rejects negatives/NaN', () => {
    expect(parseRateInput('')).toEqual({ valid: true, value: null })
    expect(parseRateInput('  ')).toEqual({ valid: true, value: null })
    expect(parseRateInput('0')).toEqual({ valid: true, value: 0 })
    expect(parseRateInput('6.5')).toEqual({ valid: true, value: 6.5 })
    expect(parseRateInput('-1').valid).toBe(false)
    expect(parseRateInput('abc').valid).toBe(false)
  })

  it('normalizes raw rows cleanly', () => {
    expect(normalizeRow({ calculator: ' Board ', key: ' pvc.5 ', label: ' PVC 5mm ', rate: 12, note: ' test ' })).toEqual({
      calculator: 'board',
      key: 'pvc.5',
      label: 'PVC 5mm',
      rate: 12,
      note: 'test',
    })
    expect(normalizeRow({ calculator: 'banner', key: 'mesh', rate: null })).toEqual({
      calculator: 'banner',
      key: 'mesh',
      label: '',
      rate: null,
      note: '',
    })
  })

  it('diffs modified and newly added rows only', () => {
    const original: AdminRow[] = [
      { calculator: 'sticker', key: 'white', label: 'White', rate: 6, note: '' },
      { calculator: 'sticker', key: 'mirror', label: 'Mirror', rate: null, note: 'not set' },
    ]
    const draft: AdminRow[] = [
      { calculator: 'sticker', key: 'white', label: 'White', rate: 6, note: '' },
      { calculator: 'sticker', key: 'mirror', label: 'Mirror', rate: 8, note: 'updated' },
      { calculator: 'board', key: 'pvc.5', label: 'PVC 5mm', rate: 12, note: '' },
    ]
    expect(diffRows(original, draft).map(rowFullKey)).toEqual(['sticker.mirror', 'board.pvc.5'])
  })
})
