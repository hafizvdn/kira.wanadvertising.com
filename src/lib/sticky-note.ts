import { PRICES_URL } from './prices'
import type { StaffCred } from './staff'

export type NoteThemeId = 'yellow' | 'mint' | 'sky' | 'rose'

export interface StickyNoteState {
  text: string
  x: number | null
  y: number | null
  w: number | null
  h: number | null
  hidden: boolean
  minimized: boolean
  maximized: boolean
  theme: NoteThemeId
  updatedAt?: number
  updatedBy?: string
}

export interface CloudNote {
  text: string
  theme: NoteThemeId
  updatedBy: string
  updatedAt: number
}

export interface CloudNoteResult {
  ok: boolean
  note?: CloudNote
  needsScriptUpdate?: boolean
  error?: string
}

export const STICKY_NOTE_KEY = 'wan-sticky-note-v1'

export const DEFAULT_STICKY_NOTE: StickyNoteState = {
  text: '',
  x: null,
  y: null,
  w: null,
  h: null,
  hidden: true,
  minimized: false,
  maximized: false,
  theme: 'yellow',
  updatedAt: 0,
  updatedBy: '',
}

const asTheme = (v: unknown): NoteThemeId =>
  v === 'mint' || v === 'sky' || v === 'rose' ? v : 'yellow'

export function loadStickyNote(): StickyNoteState {
  try {
    const raw = localStorage.getItem(STICKY_NOTE_KEY)
    if (!raw) return DEFAULT_STICKY_NOTE
    const parsed = JSON.parse(raw) as Partial<StickyNoteState>
    return {
      text: typeof parsed.text === 'string' ? parsed.text : '',
      x: typeof parsed.x === 'number' && Number.isFinite(parsed.x) ? parsed.x : null,
      y: typeof parsed.y === 'number' && Number.isFinite(parsed.y) ? parsed.y : null,
      w: typeof parsed.w === 'number' && Number.isFinite(parsed.w) ? parsed.w : null,
      h: typeof parsed.h === 'number' && Number.isFinite(parsed.h) ? parsed.h : null,
      hidden: typeof parsed.hidden === 'boolean' ? parsed.hidden : true,
      minimized: Boolean(parsed.minimized),
      maximized: Boolean(parsed.maximized),
      theme: asTheme(parsed.theme),
      updatedAt: typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt) ? parsed.updatedAt : 0,
      updatedBy: typeof parsed.updatedBy === 'string' ? parsed.updatedBy : '',
    }
  } catch {
    return DEFAULT_STICKY_NOTE
  }
}

export function saveStickyNote(state: StickyNoteState): void {
  try {
    localStorage.setItem(STICKY_NOTE_KEY, JSON.stringify(state))
  } catch { /* ignore quota errors */ }
}

/** Loads the shared sticky note from Google Sheets via Apps Script (GET ?token=...&note=1). */
export async function fetchCloudNote(cred: StaffCred, url = PRICES_URL): Promise<CloudNoteResult> {
  if (!url || cred.kind !== 'token') return { ok: false, needsScriptUpdate: true }
  try {
    const sep = url.includes('?') ? '&' : '?'
    const res = await fetch(`${url}${sep}token=${encodeURIComponent(cred.value)}&note=1`, { cache: 'no-store' })
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` }
    const data = await res.json() as { ok?: boolean; note?: Partial<CloudNote>; error?: string }
    if (!data || typeof data !== 'object' || !data.note) {
      // Older Apps Script returned the prices map instead of { ok, note }
      return { ok: false, needsScriptUpdate: true }
    }
    if (!data.ok) return { ok: false, error: data.error || 'Could not load note' }
    return {
      ok: true,
      note: {
        text: typeof data.note.text === 'string' ? data.note.text : '',
        theme: asTheme(data.note.theme),
        updatedBy: typeof data.note.updatedBy === 'string' ? data.note.updatedBy : '',
        updatedAt: typeof data.note.updatedAt === 'number' ? data.note.updatedAt : 0,
      },
    }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

/** Saves the shared sticky note to Google Sheets via Apps Script (POST text/plain to avoid CORS preflight). */
export async function saveCloudNote(
  cred: StaffCred,
  text: string,
  theme: NoteThemeId,
  url = PRICES_URL,
): Promise<CloudNoteResult> {
  if (!url || cred.kind !== 'token') return { ok: false, needsScriptUpdate: true }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'note_save', staffToken: cred.value, text, theme }),
    })
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` }
    const data = await res.json() as { ok?: boolean; note?: Partial<CloudNote>; code?: string; error?: string }
    if (!data.ok) {
      const oldScript = data.code === 'admin_session' || /unknown action/i.test(data.error ?? '')
      return { ok: false, needsScriptUpdate: oldScript, error: data.error || 'Save failed' }
    }
    return {
      ok: true,
      note: {
        text: typeof data.note?.text === 'string' ? data.note.text : text,
        theme: asTheme(data.note?.theme ?? theme),
        updatedBy: typeof data.note?.updatedBy === 'string' ? data.note.updatedBy : '',
        updatedAt: typeof data.note?.updatedAt === 'number' ? data.note.updatedAt : Date.now(),
      },
    }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

export interface TextEdit {
  text: string
  cursor: number
}

/**
 * Converts "- " at the start of the current line into "• " (bullet dot).
 * Returns null if no conversion applies.
 */
export function transformListPrefix(value: string, cursor: number): TextEdit | null {
  const lineStart = value.lastIndexOf('\n', cursor - 1) + 1
  const before = value.slice(lineStart, cursor)
  const bulletMatch = before.match(/^(\s*)- $/)
  if (!bulletMatch) return null
  const indent = bulletMatch[1]
  const text = value.slice(0, lineStart) + indent + '• ' + value.slice(cursor)
  return { text, cursor: lineStart + indent.length + 2 }
}

/**
 * Handles Enter / Shift+Enter on bullet ("• ") and numbered ("1. ") list lines.
 * - On non-empty list lines (or Shift+Enter): inserts a newline with next "• " or incremented "N+1. ".
 * - On an empty list marker with plain Enter: exits the list by clearing the marker.
 * Returns null if the current line is not a list item.
 */
export function handleListEnter(
  value: string,
  selStart: number,
  selEnd: number,
  shiftKey: boolean,
): TextEdit | null {
  const lineStart = value.lastIndexOf('\n', selStart - 1) + 1
  const currentLine = value.slice(lineStart, selStart)

  const bMatch = currentLine.match(/^(\s*)• (.*)$/)
  if (bMatch) {
    const [, indent, content] = bMatch
    if (!content.trim() && !shiftKey) {
      return { text: value.slice(0, lineStart) + value.slice(selEnd), cursor: lineStart }
    }
    const insert = '\n' + indent + '• '
    return {
      text: value.slice(0, selStart) + insert + value.slice(selEnd),
      cursor: selStart + insert.length,
    }
  }

  const nMatch = currentLine.match(/^(\s*)(\d+)\. (.*)$/)
  if (nMatch) {
    const [, indent, numStr, content] = nMatch
    if (!content.trim() && !shiftKey) {
      return { text: value.slice(0, lineStart) + value.slice(selEnd), cursor: lineStart }
    }
    const nextNum = parseInt(numStr, 10) + 1
    const insert = '\n' + indent + nextNum + '. '
    return {
      text: value.slice(0, selStart) + insert + value.slice(selEnd),
      cursor: selStart + insert.length,
    }
  }

  return null
}
