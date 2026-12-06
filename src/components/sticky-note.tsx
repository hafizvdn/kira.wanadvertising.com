import { Check, Copy, GripVertical, Maximize2, Minimize2, Minus, StickyNote as StickyNoteIcon, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useI18n } from '@/lib/i18n-context'
import {
  handleListEnter, saveStickyNote, transformListPrefix,
  type NoteThemeId, type StickyNoteState,
} from '@/lib/sticky-note'
import { cn } from '@/lib/utils'

const NOTE_THEMES: Record<NoteThemeId, { bg: string; header: string; border: string; text: string; swatch: string }> = {
  yellow: { bg: '#fef3c7', header: '#fde68a', border: '#eab308', text: '#3b2604', swatch: '#fef08a' },
  mint: { bg: '#dcfce7', header: '#bbf7d0', border: '#22c55e', text: '#052e16', swatch: '#bbf7d0' },
  sky: { bg: '#e0f2fe', header: '#bae6fd', border: '#0ea5e9', text: '#082f49', swatch: '#bae6fd' },
  rose: { bg: '#ffe4e6', header: '#fecdd3', border: '#f43f5e', text: '#4c0519', swatch: '#fecdd3' },
}

const THEME_ORDER: readonly NoteThemeId[] = ['yellow', 'mint', 'sky', 'rose']

function clampPos(x: number, y: number, w: number, h: number) {
  return {
    x: Math.max(8, Math.min(window.innerWidth - w - 8, x)),
    y: Math.max(8, Math.min(window.innerHeight - h - 8, y)),
  }
}

export function StickyNote({
  note,
  onChange,
}: {
  note: StickyNoteState
  onChange: (updater: (prev: StickyNoteState) => StickyNoteState) => void
}) {
  const { t } = useI18n()
  const boxRef = useRef<HTMLElement>(null)
  const taRef = useRef<HTMLTextAreaElement>(null)
  const dragRef = useRef<{ dx: number; dy: number } | null>(null)
  const [savedFlash, setSavedFlash] = useState(false)
  const [vp, setVp] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }))

  useEffect(() => {
    saveStickyNote(note)
  }, [note])

  useEffect(() => {
    const onResize = () => {
      setVp({ w: window.innerWidth, h: window.innerHeight })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const theme = NOTE_THEMES[note.theme] ?? NOTE_THEMES.yellow

  const flashSaved = () => {
    setSavedFlash(true)
    window.setTimeout(() => setSavedFlash(false), 800)
  }

  const updateTextWithCursor = (text: string, cursor: number) => {
    onChange((prev) => ({ ...prev, text }))
    requestAnimationFrame(() => {
      const el = taRef.current
      if (el) {
        el.focus()
        el.setSelectionRange(cursor, cursor)
      }
    })
  }

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    const cursor = e.target.selectionStart ?? val.length
    const converted = transformListPrefix(val, cursor)
    if (converted) {
      updateTextWithCursor(converted.text, converted.cursor)
    } else {
      onChange((prev) => ({ ...prev, text: val }))
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter') return
    const el = e.currentTarget
    const next = handleListEnter(el.value, el.selectionStart, el.selectionEnd, e.shiftKey)
    if (next) {
      e.preventDefault()
      updateTextWithCursor(next.text, next.cursor)
    }
  }

  const insertPrefix = (prefix: string) => {
    const el = taRef.current
    if (!el) return
    const pos = el.selectionStart
    const end = el.selectionEnd
    const val = el.value
    const needNewline = pos > 0 && val[pos - 1] !== '\n'
    const insert = (needNewline ? '\n' : '') + prefix
    const nextText = val.slice(0, pos) + insert + val.slice(end)
    updateTextWithCursor(nextText, pos + insert.length)
  }

  const onBarPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    if (note.maximized || !boxRef.current) return
    const rect = boxRef.current.getBoundingClientRect()
    dragRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onBarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !boxRef.current) return
    const rect = boxRef.current.getBoundingClientRect()
    const p = clampPos(e.clientX - dragRef.current.dx, e.clientY - dragRef.current.dy, rect.width || 310, rect.height || 44)
    onChange((prev) => ({ ...prev, x: p.x, y: p.y }))
  }

  const onBarPointerEnd = () => {
    dragRef.current = null
  }

  if (note.hidden) {
    return (
      <button
        type="button"
        onClick={() => onChange((prev) => ({ ...prev, hidden: false, minimized: false }))}
        aria-label={t.noteTitle}
        className="no-print fixed right-4 bottom-20 z-40 inline-flex cursor-pointer items-center gap-2 rounded-full border border-amber-500/50 bg-[#fef08a] px-3.5 py-2 text-xs font-extrabold text-[#422006] shadow-lg transition-transform hover:scale-105 lg:right-5 lg:bottom-5"
      >
        <StickyNoteIcon className="size-4" />
        <span>{t.noteTitle}</span>
        {note.text.trim() && <span className="size-2 rounded-full bg-emerald-600" />}
      </button>
    )
  }

  const firstLine = note.text.trim().split('\n')[0] ?? ''
  const titleText = note.minimized && firstLine ? `${t.noteTitle}: ${firstLine.slice(0, 24)}` : t.noteTitle

  const isMax = note.maximized && !note.minimized
  const maxW = Math.min(560, vp.w - 24)
  const maxH = Math.min(480, vp.h - 96)
  const normalW = note.minimized ? 260 : Math.min(320, vp.w - 20)

  const posStyle: React.CSSProperties = isMax
    ? {
        width: maxW,
        height: maxH,
        left: Math.round((vp.w - maxW) / 2),
        top: Math.round(Math.max(68, (vp.h - maxH) / 2)),
      }
    : note.x !== null && note.y !== null
      ? {
          width: normalW,
          left: clampPos(note.x, note.y, normalW, note.minimized ? 44 : 280).x,
          top: clampPos(note.x, note.y, normalW, note.minimized ? 44 : 280).y,
        }
      : {
          width: normalW,
          right: vp.w < 1024 ? 12 : 20,
          bottom: vp.w < 1024 ? 84 : 20,
        }

  return (
    <aside
      ref={boxRef}
      aria-label={t.noteTitle}
      style={{
        ...posStyle,
        backgroundColor: theme.bg,
        borderColor: theme.border,
        color: theme.text,
      }}
      className="no-print fixed z-40 flex flex-col overflow-hidden rounded-2xl border shadow-2xl"
    >
      {/* Draggable Title Bar */}
      <div
        style={{ backgroundColor: theme.header }}
        onPointerDown={onBarPointerDown}
        onPointerMove={onBarPointerMove}
        onPointerUp={onBarPointerEnd}
        onPointerCancel={onBarPointerEnd}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) return
          onChange((prev) => ({ ...prev, minimized: !prev.minimized, maximized: false }))
        }}
        className={cn(
          'flex items-center justify-between gap-2 border-b border-black/10 px-2.5 py-2 select-none',
          !isMax && 'cursor-grab active:cursor-grabbing',
        )}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <GripVertical className="size-3.5 shrink-0 opacity-60" />
          <span className="truncate text-xs font-extrabold">{titleText}</span>
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-full bg-black/8 px-1.5 py-0.5 text-[10px] font-semibold transition-all',
              savedFlash && 'bg-emerald-600 text-white',
            )}
          >
            {savedFlash && <Check className="size-2.5" />}
            {t.noteSaved}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            title={t.noteMin}
            aria-label={t.noteMin}
            onClick={() => onChange((prev) => ({ ...prev, minimized: !prev.minimized, maximized: false }))}
            className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-black/10"
          >
            <Minus className="size-3.5" />
          </button>
          <button
            type="button"
            title={isMax ? t.noteRestore : t.noteMax}
            aria-label={isMax ? t.noteRestore : t.noteMax}
            onClick={() => onChange((prev) => ({ ...prev, maximized: !prev.maximized, minimized: false }))}
            className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-black/10"
          >
            {isMax ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          </button>
          <button
            type="button"
            title={t.noteHide}
            aria-label={t.noteHide}
            onClick={() => onChange((prev) => ({ ...prev, hidden: true }))}
            className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-black/10"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Body */}
      {!note.minimized && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-black/8 px-3 py-1.5 text-[11px]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => insertPrefix('• ')}
                className="h-6 cursor-pointer rounded-md bg-black/8 px-2 font-bold hover:bg-black/15"
              >
                {t.noteListBullet}
              </button>
              <button
                type="button"
                onClick={() => insertPrefix('1. ')}
                className="h-6 cursor-pointer rounded-md bg-black/8 px-2 font-bold hover:bg-black/15"
              >
                {t.noteListNum}
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              {THEME_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-label={`${id} sticky note colour`}
                  onClick={() => onChange((prev) => ({ ...prev, theme: id }))}
                  style={{ backgroundColor: NOTE_THEMES[id].swatch }}
                  className={cn(
                    'size-4 cursor-pointer rounded-full border border-black/25 transition-transform hover:scale-110',
                    note.theme === id && 'ring-2 ring-black/50',
                  )}
                />
              ))}
            </div>
          </div>

          <textarea
            ref={taRef}
            value={note.text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder={t.notePlaceholder}
            spellCheck={false}
            className="min-h-[175px] w-full flex-1 resize-none bg-transparent p-3 text-sm leading-relaxed font-medium outline-none placeholder:text-black/45 sm:text-xs"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 px-3 py-1.5 text-[10px]">
            <span className="opacity-75">{t.noteHint}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  saveStickyNote(note)
                  flashSaved()
                  toast.success(t.noteSavedToast)
                }}
                className="h-6 cursor-pointer rounded-md bg-black/12 px-2 font-bold hover:bg-black/20"
              >
                {t.noteSave}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!note.text) return
                  try { await navigator.clipboard.writeText(note.text); toast.success(t.noteCopiedToast) }
                  catch { window.prompt(t.noteCopy, note.text) }
                }}
                disabled={!note.text}
                title={t.noteCopy}
                className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md bg-black/8 px-2 font-semibold hover:bg-black/15 disabled:opacity-40"
              >
                <Copy className="size-3" />
                {t.noteCopy}
              </button>
              <button
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, text: '' }))}
                disabled={!note.text}
                title={t.noteClear}
                className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 font-semibold text-red-700 hover:bg-red-500/15 disabled:opacity-40"
              >
                <Trash2 className="size-3" />
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
