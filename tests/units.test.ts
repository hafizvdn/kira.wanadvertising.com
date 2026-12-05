import { describe, expect, it } from 'vitest'
import { stepNumber } from '@/lib/units'

describe('stepNumber', () => {
  it('increments and decrements cleanly without float drift', () => {
    expect(stepNumber('0.1', 0.2)).toBe('0.3')
    expect(stepNumber('0.25', 0.25)).toBe('0.5')
    expect(stepNumber('6', -1)).toBe('5')
  })

  it('clamps to minimum and handles blank or invalid strings', () => {
    expect(stepNumber('1', -5, 1, true)).toBe('1')
    expect(stepNumber('0', -1, 0)).toBe('0')
    expect(stepNumber('', 10, 0, true)).toBe('10')
    expect(stepNumber('abc', 5, 0)).toBe('5')
  })
})
