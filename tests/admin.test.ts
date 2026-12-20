import { describe, expect, it } from 'vitest'
import { diffRows, normalizeRow, parseRateInput, rowFullKey, type AdminRow } from '@/lib/admin'
import { priceFromMargin } from '@/lib/admin-costs'
import {
  ADMIN_CATALOG_BY_ID, BOARD_MATRIX_MATERIALS, BOARD_MATRIX_THICKNESS, buildAdminDraft, diffAdminDraft,
  findInvalidDraftIds,
} from '@/lib/admin-catalog'
import defaults from '@/lib/defaults.json'
import { BC_DEFAULT_RATES } from '@/lib/pricing/business-card'
import { INKJET_DEFAULT_RATES } from '@/lib/pricing/inkjet'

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

describe('admin price catalog & draft merging', () => {
  it('covers 100% of keys in defaults.json plus all 36 Board Material × Thickness combinations', () => {
    const defaultKeys = Object.keys(defaults).filter((k) => !k.startsWith('_'))
    for (const key of defaultKeys) {
      expect(ADMIN_CATALOG_BY_ID.has(key), `Missing catalog entry for ${key}`).toBe(true)
    }
    for (const m of BOARD_MATRIX_MATERIALS) {
      for (const mm of BOARD_MATRIX_THICKNESS) {
        expect(ADMIN_CATALOG_BY_ID.has(`board.${m.key}.${mm}`)).toBe(true)
      }
    }
    for (const key of Object.keys(INKJET_DEFAULT_RATES)) {
      expect(ADMIN_CATALOG_BY_ID.has(key), `Missing catalog entry for ${key}`).toBe(true)
    }
    for (const key of Object.keys(BC_DEFAULT_RATES)) {
      expect(ADMIN_CATALOG_BY_ID.has(key), `Missing catalog entry for ${key}`).toBe(true)
    }
  })

  it('pre-lists catalog items without marking untouched blank slots as changed, and preserves extra Sheet rows', () => {
    const sheetRows: AdminRow[] = [
      { calculator: 'banner', key: 'tarpaulin', label: 'Tarpaulin (RM/sqft)', rate: 2.5, note: '' },
      { calculator: 'banner', key: 'rush_fee', label: 'Rush Fee', rate: 50, note: 'same day' },
    ]
    const draft = buildAdminDraft(sheetRows)

    // Untouched draft has zero pending changes even though 60+ catalog slots are pre-listed
    expect(diffAdminDraft(sheetRows, draft)).toEqual([])
    // Extra custom Sheet row is preserved
    expect(draft.some((r) => rowFullKey(r) === 'banner.rush_fee' && r.rate === 50)).toBe(true)

    // Filling a previously missing Board cell (board.pvc.5 = 15) generates an upsert row
    const edited = draft.map((r) =>
      rowFullKey(r) === 'board.pvc.5' ? { ...r, rate: 15, rateText: '15' } : r,
    )
    expect(diffAdminDraft(sheetRows, edited)).toEqual([
      { calculator: 'board', key: 'pvc.5', label: 'PVC Board 5mm (RM/sqft)', rate: 15, note: '' },
    ])

    // Clearing an existing Sheet row sets rate: null
    const cleared = draft.map((r) =>
      rowFullKey(r) === 'banner.tarpaulin' ? { ...r, rate: null, rateText: '' } : r,
    )
    expect(diffAdminDraft(sheetRows, cleared)).toEqual([
      { calculator: 'banner', key: 'tarpaulin', label: 'Tarpaulin (RM/sqft)', rate: null, note: '' },
    ])
  })

  it('flags invalid rateText entries cleanly', () => {
    const draft = buildAdminDraft([])
    const bad = draft.map((r) => (rowFullKey(r) === 'banner.bunting' ? { ...r, rateText: '-5' } : r))
    expect([...findInvalidDraftIds(bad)]).toEqual(['banner.bunting'])
  })

  it('reverse-calculates price from cost and target margin %', () => {
    expect(priceFromMargin(1.2, 50)).toBe(2.4)
    expect(priceFromMargin(0.3, 40)).toBe(0.5)
    expect(priceFromMargin(null, 40)).toBeNull()
    expect(priceFromMargin(1.2, 100)).toBeNull()
  })
})
