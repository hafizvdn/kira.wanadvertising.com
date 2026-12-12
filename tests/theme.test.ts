import { describe, expect, it } from 'vitest'
import { isMalaysiaNight, parseTheme, resolveTheme, skinOf, THEME_META_COLOR } from '@/lib/theme'

/** A time in Malaysia (UTC+8) as a timestamp. */
const myt = (h: number, m = 0) => Date.UTC(2026, 11, 6, h - 8, m)

describe('theme', () => {
  it('parses stored theme values with safe fallback to auto', () => {
    expect(parseTheme('light')).toBe('light')
    expect(parseTheme('dark')).toBe('dark')
    expect(parseTheme(null)).toBe('auto')
    expect(parseTheme(undefined)).toBe('auto')
    expect(parseTheme('sepia')).toBe('auto')
  })

  it('night in Malaysia is 7 pm to 7 am', () => {
    expect(isMalaysiaNight(myt(18, 59))).toBe(false)
    expect(isMalaysiaNight(myt(19))).toBe(true)
    expect(isMalaysiaNight(myt(23, 30))).toBe(true)
    expect(isMalaysiaNight(myt(6, 59))).toBe(true)
    expect(isMalaysiaNight(myt(7))).toBe(false)
    expect(isMalaysiaNight(myt(13))).toBe(false)
  })

  it('auto follows Malaysia time; light and dark are fixed', () => {
    expect(resolveTheme('auto', myt(20))).toBe('dark')
    expect(resolveTheme('auto', myt(10))).toBe('light')
    expect(resolveTheme('light', myt(22))).toBe('light')
    expect(resolveTheme('dark', myt(12))).toBe('dark')
  })

  it('named themes parse, build on light or dark, and ignore unknown values', () => {
    expect(parseTheme('midnight')).toBe('midnight')
    expect(parseTheme('constructor')).toBe('auto')
    expect(resolveTheme('sand', myt(22))).toBe('light')
    expect(resolveTheme('midnight', myt(12))).toBe('dark')
    expect(skinOf('contrast')).toBe('contrast')
    expect(skinOf('dark')).toBeNull()
  })

  it('defines meta theme-color for both modes', () => {
    expect(THEME_META_COLOR.light).toBe('#ffcc08')
    expect(THEME_META_COLOR.dark).toBe('#1d1c19')
  })
})
