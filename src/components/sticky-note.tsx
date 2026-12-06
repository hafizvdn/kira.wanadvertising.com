import { Check, Cloud, CloudOff, Copy, GripVertical, Loader2, Maximize2, Minimize2, Minus, RefreshCw, StickyNote as StickyNoteIcon, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useI18n } from '@/lib/i18n-context'
import type { StaffCred } from '@/lib/staff'
import {
  fetchCloudNote, handleListEnter, saveCloudNote, saveStickyNote, transformListPrefix,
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
const MIN_W = 260
const MIN_H = 220

type SyncStatus = 'idle' | 'syncing' | 'synced' | 'local'

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

function clampPos(x: number, y: number, w: number, h: number) {
  return {
    x: Math.max(8, Math.min(window.innerWidth - w - 8, x)),
    y: Math.max(8, Math.min(window.innerHeight - h - 8, y)),
  }
}

export function StickyNote({
  note,
  onChange,
  cred,
}: {
  note: StickyNoteState
  onChange: (updater: (prev: StickyNoteState) => StickyNoteState) => void
  cred: StaffCred
}) {
  const { t } = useI18n()
  const boxRef = useRef<HTMLElement>(null)
  const taRef = useRef<HTMLTextAreaElement>(null)
  const dragRef = useRef<{ dx: number; dy: number } | null>(null)
  const resizeRef = useRef<{ startX: number; startY: number; startW: number; startH: number; left: number; top: number } | null>(null)
  const debounceRef = useRef<number | null>(null)
  const lastCloudRef = useRef<{ text: string; theme: NoteThemeId } | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')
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

  const pullCloud = useCallback(async (forceApply = false) => {
    setSyncStatus('syncing')
    const res = await fetchCloudNote(cred)
    if (res.ok && res.note) {
      const cloud = res.note
      lastCloudRef.current = { text: cloud.text, theme: cloud.theme }
      onChange((prev) => {
        const localTime = prev.updatedAt ?? 0
        const shouldUseCloud = forceApply || cloud.updatedAt > localTime || (!prev.text.trim() && Boolean(cloud.text.trim()))
        if (!shouldUseCloud) return prev
        return {
          ...prev,
          text: cloud.text,
          theme: cloud.theme,
          updatedAt: cloud.updatedAt,
          updatedBy: cloud.updatedBy,
        }
      })
      setSyncStatus('synced')
    } else {
      setSyncStatus('local')
    }
  }, [cred, onChange])

  // Initial pull from Google Sheet once logged in
  useEffect(() => {
    void pullCloud(false)
  }, [pullCloud])

  const pushCloud = useCallback(async (text: string, theme: NoteThemeId, showFeedback: boolean) => {
    setSyncStatus('syncing')
    const res = await saveCloudNote(cred, text, theme)
    if (res.ok && res.note) {
      const saved = res.note
      lastCloudRef.current = { text: saved.text, theme: saved.theme }
      onChange((prev) => ({
        ...prev,
        updatedAt: saved.updatedAt,
        updatedBy: saved.updatedBy,
      }))
      setSyncStatus('synced')
      if (showFeedback) {
        setSavedFlash(true)
        window.setTimeout(() => setSavedFlash(false), 800)
        toast.success(t.noteSavedToast)
      }
    } else {
      setSyncStatus('local')
      if (showFeedback) {
        toast.info(res.needsScriptUpdate ? t.noteNeedScriptToast : (res.error ?? t.noteLocalOnly))
      }
    }
  }, [cred, onChange, t.noteLocalOnly, t.noteNeedScriptToast, t.noteSavedToast])

  // Debounced auto-sync to Google Sheet when text or theme changes
  useEffect(() => {
    const last = lastCloudRef.current
    if (!last) return // wait until initial pull finishes so we don't overwrite cloud with stale empty state
    if (last.text === note.text && last.theme === note.theme) return
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current)
    debounceRef.current = window.setTimeout(() => {
      void pushCloud(note.text, note.theme, false)
    }, 1500)
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current)
    }
  }, [note.text, note.theme, pushCloud])

  const theme = NOTE_THEMES[note.theme] ?? NOTE_THEMES.yellow

  const updateTextWithCursor = (text: string, cursor: number) => {
    onChange((prev) => ({ ...prev, text, updatedAt: Date.now() }))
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
      onChange((prev) => ({ ...prev, text: val, updatedAt: Date.now() }))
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
    if (!boxRef.current) return
    const rect = boxRef.current.getBoundingClientRect()
    dragRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onBarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !boxRef.current) return
    const rect = boxRef.current.getBoundingClientRect()
    const p = clampPos(e.clientX - dragRef.current.dx, e.clientY - dragRef.current.dy, rect.width || 324, rect.height || 44)
    onChange((prev) => ({ ...prev, x: p.x, y: p.y }))
  }

  const onBarPointerEnd = () => {
    dragRef.current = null
  }

  const onResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!boxRef.current) return
    e.preventDefault()
    e.stopPropagation()
    const rect = boxRef.current.getBoundingClientRect()
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startW: rect.width,
      startH: rect.height,
      left: rect.left,
      top: rect.top,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = resizeRef.current
    if (!r) return
    const maxW = Math.max(MIN_W, window.innerWidth - r.left - 8)
    const maxH = Math.max(MIN_H, window.innerHeight - r.top - 8)
    const nextW = Math.round(clamp(r.startW + (e.clientX - r.startX), MIN_W, maxW))
    const nextH = Math.round(clamp(r.startH + (e.clientY - r.startY), MIN_H, maxH))
    onChange((prev) => ({
      ...prev,
      maximized: false,
      x: Math.round(r.left),
      y: Math.round(r.top),
      w: nextW,
      h: nextH,
    }))
  }

  const onResizePointerEnd = () => {
    resizeRef.current = null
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
  const maxW = Math.min(580, vp.w - 24)
  const maxH = Math.min(500, vp.h - 96)
  const customW = clamp(note.w ?? 324, MIN_W, Math.max(MIN_W, vp.w - 20))
  const customH = clamp(note.h ?? 300, MIN_H, Math.max(MIN_H, vp.h - 96))
  const boxW = note.minimized ? 268 : isMax ? maxW : customW
  const boxH = note.minimized ? 44 : isMax ? maxH : customH

  const posStyle: React.CSSProperties =
    note.x !== null && note.y !== null
      ? {
          width: boxW,
          height: note.minimized ? undefined : boxH,
          left: clampPos(note.x, note.y, boxW, boxH).x,
          top: clampPos(note.x, note.y, boxW, boxH).y,
        }
      : isMax
        ? {
            width: boxW,
            height: boxH,
            left: Math.round((vp.w - boxW) / 2),
            top: Math.round(Math.max(68, (vp.h - boxH) / 2)),
          }
        : {
            width: boxW,
            height: note.minimized ? undefined : boxH,
            right: vp.w < 1024 ? 12 : 20,
            bottom: vp.w < 1024 ? 84 : 20,
          }

  const statusLabel =
    syncStatus === 'syncing' ? t.noteSyncing :
    syncStatus === 'synced' ? t.noteSynced :
    syncStatus === 'local' ? t.noteLocalOnly :
    t.noteSaved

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
        className="flex cursor-grab touch-none items-center justify-between gap-1.5 border-b border-black/10 px-2.5 py-2 select-none active:cursor-grabbing"
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <GripVertical className="size-3.5 shrink-0 opacity-60" />
          <span className="truncate text-xs font-extrabold">{titleText}</span>
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-full bg-black/8 px-1.5 py-0.5 text-[10px] font-semibold transition-all',
              savedFlash && 'bg-emerald-600 text-white',
            )}
          >
            {syncStatus === 'syncing' ? <Loader2 className="size-2.5 animate-spin" /> :
              savedFlash ? <Check className="size-2.5" /> :
              syncStatus === 'synced' ? <Cloud className="size-2.5" /> :
              syncStatus === 'local' ? <CloudOff className="size-2.5" /> : null}
            {statusLabel}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            title={t.noteRefresh}
            aria-label={t.noteRefresh}
            onClick={() => void pullCloud(true)}
            disabled={syncStatus === 'syncing'}
            className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-black/10 disabled:opacity-40"
          >
            <RefreshCw className={cn('size-3', syncStatus === 'syncing' && 'animate-spin')} />
          </button>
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
                  onClick={() => onChange((prev) => ({ ...prev, theme: id, updatedAt: Date.now() }))}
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
            className="min-h-0 w-full flex-1 resize-none bg-transparent p-3 text-sm leading-relaxed font-medium outline-none placeholder:text-black/45 sm:text-xs"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-1.5 border-t border-black/10 px-3 py-1.5 pr-6 text-[10px]">
            <span className="truncate opacity-75">
              {note.updatedBy && syncStatus === 'synced' ? `${t.noteUpdatedBy} ${note.updatedBy}` : t.noteHint}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={syncStatus === 'syncing'}
                onClick={() => {
                  saveStickyNote(note)
                  void pushCloud(note.text, note.theme, true)
                }}
                className="h-6 cursor-pointer rounded-md bg-black/12 px-2 font-bold hover:bg-black/20 disabled:opacity-50"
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
                onClick={() => {
                  onChange((prev) => ({ ...prev, text: '', updatedAt: Date.now() }))
                  void pushCloud('', note.theme, false)
                }}
                disabled={!note.text}
                title={t.noteClear}
                className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 font-semibold text-red-700 hover:bg-red-500/15 disabled:opacity-40"
              >
                <Trash2 className="size-3" />
              </button>
            </div>

            {/* Bottom-right resize handle */}
            <div
              role="separator"
              aria-label="Resize sticky note"
              title="Drag to resize"
              onPointerDown={onResizePointerDown}
              onPointerMove={onResizePointerMove}
              onPointerUp={onResizePointerEnd}
              onPointerCancel={onResizePointerEnd}
              className="absolute right-0 bottom-0 grid size-5 cursor-nwse-resize touch-none place-items-end p-1 opacity-55 transition-opacity hover:opacity-100"
            >
              <svg className="size-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M11 4L4 11" />
                <path d="M11 8L8 11" />
              </svg>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
