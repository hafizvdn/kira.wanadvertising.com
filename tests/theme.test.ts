import { describe, expect, it } from 'vitest'
import { parseTheme, resolveTheme, THEME_META_COLOR } from '@/lib/theme'

describe('theme', () => {
  it('parses stored theme values with safe fallback to system', () => {
    expect(parseTheme('light')).toBe('light')
    expect(parseTheme('dark')).toBe('dark')
    expect(parseTheme('system')).toBe('system')
    expect(parseTheme(null)).toBe('system')
    expect(parseTheme(undefined)).toBe('system')
    expect(parseTheme('sepia')).toBe('system')
  })

  it('resolves explicit and system preferences', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  it('defines meta theme-color for both modes', () => {
    expect(THEME_META_COLOR.light).toBe('#ffcc08')
    expect(THEME_META_COLOR.dark).toBe('#1d1c19')
  })
})
