import { describe, expect, it } from 'vitest'
import { handleListEnter, transformListPrefix } from '@/lib/sticky-note'

describe('Sticky Note smart list formatting', () => {
  it('converts "- " at the start of a line into a bullet dot "• "', () => {
    expect(transformListPrefix('- ', 2)).toEqual({ text: '• ', cursor: 2 })
    expect(transformListPrefix('Title\n- ', 8)).toEqual({ text: 'Title\n• ', cursor: 8 })
    expect(transformListPrefix('  - ', 4)).toEqual({ text: '  • ', cursor: 4 })
    expect(transformListPrefix('foo - ', 6)).toBeNull()
  })

  it('continues bullet lists on Shift+Enter and Enter', () => {
    const txt = '• Print 3 boxes'
    expect(handleListEnter(txt, txt.length, txt.length, true)).toEqual({
      text: '• Print 3 boxes\n• ',
      cursor: txt.length + 3,
    })
    expect(handleListEnter(txt, txt.length, txt.length, false)).toEqual({
      text: '• Print 3 boxes\n• ',
      cursor: txt.length + 3,
    })
  })

  it('increments numbered lists on Shift+Enter and Enter', () => {
    const txt = '1. Check 310gsm stock'
    const next = handleListEnter(txt, txt.length, txt.length, true)!
    expect(next.text).toBe('1. Check 310gsm stock\n2. ')
    const third = handleListEnter(next.text + 'Confirm artwork', (next.text + 'Confirm artwork').length, (next.text + 'Confirm artwork').length, true)!
    expect(third.text).toBe('1. Check 310gsm stock\n2. Confirm artwork\n3. ')
  })

  it('exits an empty list item on plain Enter, while Shift+Enter adds another item', () => {
    const emptyBullet = '• First\n• '
    expect(handleListEnter(emptyBullet, emptyBullet.length, emptyBullet.length, false)).toEqual({
      text: '• First\n',
      cursor: 8,
    })
    expect(handleListEnter(emptyBullet, emptyBullet.length, emptyBullet.length, true)).toEqual({
      text: '• First\n• \n• ',
      cursor: emptyBullet.length + 3,
    })
  })
})
