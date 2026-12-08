import {
  Briefcase, Clock, Eye, EyeOff, Flag, KeyRound, Layers, Lightbulb, Loader2, Lock, LogOut, Plus,
  RefreshCw, RotateCcw, Save, ShieldCheck, Signpost, Sticker, Trash2, TriangleAlert, UsersRound, Wallet,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ComponentType, type FormEvent } from 'react'
import { toast } from 'sonner'
import { LoginHistory } from '@/components/admin/login-history'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ADMIN_CATEGORIES, adminDeleteRow, adminList, adminLogin, adminSaveRows, loadAdminSession, parseRateInput,
  rowFullKey, saveAdminSession, type AdminAuth, type AdminResponse, type AdminRow,
} from '@/lib/admin'
import {
  ADMIN_CATALOG_BY_ID, BOARD_MATRIX_MATERIALS, BOARD_MATRIX_THICKNESS, buildAdminDraft, catalogItemsFor,
  diffAdminDraft, findInvalidDraftIds, type AdminCategoryId, type AdminDraftRow,
} from '@/lib/admin-catalog'
import { useI18n } from '@/lib/i18n-context'
import { usePrices } from '@/lib/price-context'
import { PRICES_URL, type Prices } from '@/lib/prices'
import { findBcPrice, resolveBcConfig } from '@/lib/pricing/business-card'
import { inkjetRateOf } from '@/lib/pricing/inkjet'
import { currentDevice } from '@/lib/staff'
import { money } from '@/lib/units'
import { cn } from '@/lib/utils'

interface CategoryMeta {
  id: AdminCategoryId
  name: { en: string; ms: string }
  tagline: { en: string; ms: string }
  Icon: ComponentType<{ className?: string }>
  tileActive: string
  iconBg: string
  iconBadge: string
  stripBg: string
}

const CATEGORY_META: readonly CategoryMeta[] = [
  {
    id: 'inkjet',
    name: { en: 'Inkjet Printing', ms: 'Cetakan Inkjet' },
    tagline: { en: 'Bunting, Banner, Backdrop, Poster & more', ms: 'Bunting, Banner, Backdrop, Poster & lagi' },
    Icon: Flag,
    tileActive: 'border-sky-500 bg-sky-500/12 ring-2 ring-sky-500/20',
    iconBg: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
    iconBadge: 'bg-sky-600 text-white',
    stripBg: 'border-sky-500/35 bg-sky-500/10',
  },
  {
    id: 'sticker',
    name: { en: 'Sticker', ms: 'Sticker' },
    tagline: { en: 'Roll Materials & Short-Run Rule', ms: 'Bahan Gulungan & Had Larian Pendek' },
    Icon: Sticker,
    tileActive: 'border-emerald-500 bg-emerald-500/12 ring-2 ring-emerald-500/20',
    iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    iconBadge: 'bg-emerald-600 text-white',
    stripBg: 'border-emerald-500/35 bg-emerald-500/10',
  },
  {
    id: 'board',
    name: { en: 'Board', ms: 'Board' },
    tagline: { en: 'Material × 2–10mm Grid + UV', ms: 'Jadual Bahan × 2–10mm + UV' },
    Icon: Layers,
    tileActive: 'border-blue-500 bg-blue-500/12 ring-2 ring-blue-500/20',
    iconBg: 'bg-blue-500/15 text-blue-600 dark:text-blue-300',
    iconBadge: 'bg-blue-600 text-white',
    stripBg: 'border-blue-500/35 bg-blue-500/10',
  },
  {
    id: 'signboard',
    name: { en: 'Signboard', ms: 'Signboard' },
    tagline: { en: 'Standard Bases & Lightboard', ms: 'Asas Standard & Lightboard' },
    Icon: Signpost,
    tileActive: 'border-orange-500 bg-orange-500/12 ring-2 ring-orange-500/20',
    iconBg: 'bg-orange-500/15 text-orange-600 dark:text-orange-300',
    iconBadge: 'bg-orange-500 text-white',
    stripBg: 'border-orange-500/35 bg-orange-500/10',
  },
  {
    id: 'essentials',
    name: { en: 'Essentials', ms: 'Essentials' },
    tagline: { en: 'Files, Bill Book, Menu, Card', ms: 'Fail, Buku Bil, Menu, Kad' },
    Icon: Briefcase,
    tileActive: 'border-violet-500 bg-violet-500/12 ring-2 ring-violet-500/20',
    iconBg: 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
    iconBadge: 'bg-violet-600 text-white',
    stripBg: 'border-violet-500/35 bg-violet-500/10',
  },
  {
    id: 'quote',
    name: { en: 'Quote', ms: 'Sebut Harga' },
    tagline: { en: 'Validity Period (Days)', ms: 'Tempoh Sah (Hari)' },
    Icon: Clock,
    tileActive: 'border-slate-500 bg-slate-500/12 ring-2 ring-slate-500/20',
    iconBg: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
    iconBadge: 'bg-slate-600 text-white',
    stripBg: 'border-slate-500/35 bg-slate-500/10',
  },
]

const CATEGORY_LABELS: Record<string, string> = {
  inkjet: 'Inkjet Printing',
  banner: 'Banner (Legacy)',
  sticker: 'Sticker',
  board: 'Board',
  signboard: 'Signboard',
  essentials: 'Business Essentials',
  quote: 'Quote',
}

interface PriceCardProps {
  id: string
  row: AdminDraftRow | undefined
  lang: 'en' | 'ms'
  edited: boolean
  invalid: boolean
  advanced: boolean
  compact?: boolean
  badge?: string
  deletingId: string | null
  confirmDeleteId: string | null
  onRateChange: (id: string, raw: string) => void
  onNoteChange: (id: string, note: string) => void
  onAskDelete: (id: string | null) => void
  onConfirmDelete: (row: AdminDraftRow) => void
}

function RateCard({
  id, row, lang, edited, invalid, advanced, compact, badge, deletingId, confirmDeleteId,
  onRateChange, onNoteChange, onAskDelete, onConfirmDelete,
}: PriceCardProps) {
  const meta = ADMIN_CATALOG_BY_ID.get(id)
  const en = lang === 'en'
  const val = row?.rateText ?? ''
  const isEmpty = val.trim() === ''
  const hasDefault = meta?.defaultRate !== undefined
  const title = meta ? meta.title[lang] : (row?.label || id)
  const desc = meta ? meta.desc[lang] : ''
  const unit = meta?.unit ?? 'RM'
  const confirming = confirmDeleteId === id

  return (
    <div
      className={cn(
        'rounded-2xl border-[1.5px] transition-all',
        compact ? 'p-3.5' : 'p-4',
        edited
          ? 'border-amber-500 bg-amber-500/[0.07] ring-2 ring-amber-500/15'
          : isEmpty && !hasDefault
            ? 'border-dashed border-border/80 bg-transparent'
            : 'border-border/90 bg-card shadow-2xs',
      )}
    >
      <div className="mb-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn(
                'size-2 shrink-0 rounded-full',
                edited
                  ? 'bg-amber-500'
                  : !isEmpty
                    ? 'bg-emerald-500'
                    : hasDefault
                      ? 'bg-sky-500/75'
                      : 'border border-muted-foreground/70 bg-transparent',
              )}
            />
            <span className="truncate text-sm font-bold text-foreground">{title}</span>
          </div>
          {desc && <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{desc}</p>}
        </div>

        {edited ? (
          <Badge variant="outline" className="shrink-0 border-amber-500/40 bg-amber-500/15 px-1.5 py-0 text-[10px] font-bold text-amber-700 dark:text-amber-300">
            {en ? 'Edited' : 'Diubah'}
          </Badge>
        ) : badge ? (
          <Badge variant="outline" className="shrink-0 border-orange-500/40 bg-orange-500/15 px-1.5 py-0 text-[10px] font-bold text-orange-700 dark:text-orange-300">
            {badge}
          </Badge>
        ) : isEmpty ? (
          <span className={cn(
            'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium',
            hasDefault
              ? 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300'
              : 'border-dashed border-border text-muted-foreground',
          )}>
            {hasDefault ? (en ? 'Default' : 'Asal') : 'Manual'}
          </span>
        ) : null}
      </div>

      <div className="relative">
        <Input
          type="number"
          inputMode="decimal"
          step={meta?.step ?? (meta?.integer ? '1' : '0.01')}
          min={0}
          value={val}
          aria-invalid={invalid || undefined}
          aria-label={`${title} (${unit})`}
          placeholder={hasDefault ? String(meta.defaultRate) : 'Manual'}
          onChange={(e) => onRateChange(id, e.target.value)}
          className={cn(
            'bg-background pr-20 text-right font-bold tabular-nums dark:bg-input/30',
            compact ? 'h-10 text-sm' : 'h-11 text-base',
          )}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] font-semibold text-muted-foreground">
          {unit}
        </span>
      </div>

      {advanced && row && (
        <div className="mt-2.5 space-y-2 border-t border-border/60 pt-2.5">
          <div className="flex items-center justify-between gap-2">
            <code className="truncate rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{id}</code>
            {row.inSheet && (
              confirming ? (
                <div className="flex items-center gap-1">
                  <Button
                    type="button" size="xs" variant="destructive"
                    disabled={deletingId === id}
                    onClick={() => onConfirmDelete(row)}
                  >
                    {deletingId === id ? <Loader2 className="size-3 animate-spin" /> : (en ? 'Delete' : 'Padam')}
                  </Button>
                  <Button type="button" size="xs" variant="ghost" onClick={() => onAskDelete(null)}>
                    {en ? 'No' : 'Tidak'}
                  </Button>
                </div>
              ) : (
                <Button
                  type="button" variant="ghost" size="xs"
                  className="h-6 px-1.5 text-[11px] text-muted-foreground hover:text-destructive"
                  onClick={() => onAskDelete(id)}
                  aria-label={`Delete ${id}`}
                >
                  <Trash2 className="size-3" />
                </Button>
              )
            )}
          </div>
          <Input
            value={row.note}
            onChange={(e) => onNoteChange(id, e.target.value)}
            placeholder={en ? 'Internal note (optional)' : 'Nota dalaman (pilihan)'}
            aria-label={`Note for ${id}`}
            className="h-8 bg-background text-xs dark:bg-input/30"
          />
        </div>
      )}
    </div>
  )
}

function LiveCheckBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-card px-4 py-2.5 text-xs shadow-2xs">
      <Badge variant="outline" className="border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
        Live Check
      </Badge>
      <span className="text-muted-foreground">{children}</span>
    </div>
  )
}

// shortcut: admin login gate bypassed temporarily; set true to re-lock Admin behind ADMIN_PASSWORD
const REQUIRE_ADMIN_AUTH = false

function pricesToAdminRows(prices: Prices): AdminRow[] {
  const rows: AdminRow[] = []
  for (const [id, rate] of Object.entries(prices)) {
    if (rate === null || rate === undefined) continue
    const meta = ADMIN_CATALOG_BY_ID.get(id)
    if (meta) {
      rows.push({ calculator: meta.calculator, key: meta.key, label: meta.sheetLabel, rate, note: '' })
    } else {
      const dot = id.indexOf('.')
      rows.push({
        calculator: dot > 0 ? id.slice(0, dot) : '',
        key: dot > 0 ? id.slice(dot + 1) : id,
        label: id,
        rate,
        note: '',
      })
    }
  }
  return rows
}

export default function AdminPage() {
  const { lang } = useI18n()
  const en = lang === 'en'
  const { prices, applyPrices, overrides, clearOverrides } = usePrices()
  const savedSession = useMemo(() => loadAdminSession(), [])

  const url = PRICES_URL
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [auth, setAuth] = useState<AdminAuth>({})

  const [authed, setAuthed] = useState(!REQUIRE_ADMIN_AUTH)
  const [busy, setBusy] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  const [originalRows, setOriginalRows] = useState<AdminRow[]>(() => (REQUIRE_ADMIN_AUTH ? [] : pricesToAdminRows(prices)))
  const [draftRows, setDraftRows] = useState<AdminDraftRow[]>(() =>
    REQUIRE_ADMIN_AUTH ? [] : buildAdminDraft(pricesToAdminRows(prices)),
  )
  const hasSheetAuth = Boolean(auth.token || auth.password)
  const [topTab, setTopTab] = useState<'prices' | 'staff'>('prices')
  const [category, setCategory] = useState<AdminCategoryId>('inkjet')
  const [advanced, setAdvanced] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Custom key form (visible in Advanced Mode)
  const [adding, setAdding] = useState(false)
  const [newCalc, setNewCalc] = useState<string>('board')
  const [newKey, setNewKey] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [newRate, setNewRate] = useState('')
  const [newNote, setNewNote] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const acceptRows = useCallback((res: AdminResponse) => {
    const rows = res.rows ?? []
    setOriginalRows(rows)
    setDraftRows(buildAdminDraft(rows))
    setAuthed(true)
    if (res.prices) applyPrices(res.prices, res.updatedAt)
  }, [applyPrices])

  const lockAdmin = useCallback((message: string | null = null) => {
    saveAdminSession(null)
    setAuth({})
    setAuthed(false)
    setPassword('')
    setOriginalRows([])
    setDraftRows([])
    setAdding(false)
    setConfirmDeleteId(null)
    if (message) setAuthError(message)
    else toast.success(en ? 'Admin locked' : 'Admin dikunci')
  }, [en])

  const sessionExpired = (res: AdminResponse) => {
    if (res.code !== 'admin_session') return false
    lockAdmin(res.error ?? (en ? 'Admin session expired. Please unlock again.' : 'Sesi admin tamat. Sila log masuk semula.'))
    return true
  }

  useEffect(() => {
    if (!savedSession) return
    let cancelled = false
    adminList(url, savedSession).then((res) => {
      if (cancelled) return
      if (!res.ok) { saveAdminSession(null); return }
      setAuth(savedSession.token ? { token: savedSession.token } : { password: savedSession.password })
      acceptRows(res)
    })
    return () => { cancelled = true }
  }, [savedSession, acceptRows, url])

  const onLoginSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!password.trim()) {
      setAuthError(en ? 'Enter the admin password.' : 'Masukkan kata laluan admin.')
      return
    }
    setBusy(true)
    setAuthError(null)
    const res = await adminLogin(url, password, currentDevice())
    setBusy(false)
    if (!res.ok) { setAuthError(res.error ?? (en ? 'Failed to unlock admin.' : 'Gagal membuka akses admin.')); return }
    const next: AdminAuth = res.token ? { token: res.token } : { password }
    setAuth(next)
    saveAdminSession({ url, ...next })
    setPassword('')
    acceptRows(res)
    toast.success(en ? 'Admin unlocked' : 'Akses admin dibuka')
  }

  const reloadSheet = async () => {
    if (!hasSheetAuth) {
      const localRows = pricesToAdminRows(prices)
      setOriginalRows(localRows)
      setDraftRows(buildAdminDraft(localRows))
      toast.success(en ? 'Reloaded local rates' : 'Harga tempatan dimuat semula')
      return
    }
    setBusy(true)
    const res = await adminList(url, auth)
    setBusy(false)
    if (!res.ok) {
      if (!sessionExpired(res)) toast.error(res.error ?? 'Failed to reload')
      return
    }
    acceptRows(res)
    setReloadKey((k) => k + 1)
    toast.success(en ? 'Reloaded latest rates from Google Sheet' : 'Harga terkini dimuat semula dari Google Sheet')
  }

  const draftById = useMemo(() => {
    const map = new Map<string, AdminDraftRow>()
    for (const r of draftRows) map.set(rowFullKey(r), r)
    return map
  }, [draftRows])

  const updateRow = useCallback((id: string, patch: Partial<AdminDraftRow>) => {
    setDraftRows((prev) => prev.map((r) => (rowFullKey(r) === id ? { ...r, ...patch } : r)))
  }, [])

  const updateRateText = useCallback((id: string, raw: string) => {
    const parsed = parseRateInput(raw)
    updateRow(id, { rateText: raw, rate: parsed.valid ? parsed.value : null })
  }, [updateRow])

  const invalidIds = useMemo(() => findInvalidDraftIds(draftRows), [draftRows])
  const changedRows = useMemo(() => diffAdminDraft(originalRows, draftRows), [originalRows, draftRows])
  const changedIds = useMemo(() => new Set(changedRows.map(rowFullKey)), [changedRows])

  // Extra custom Sheet rows that are not part of the built-in catalog
  const extraRows = useMemo(
    () => draftRows.filter((r) => !ADMIN_CATALOG_BY_ID.has(rowFullKey(r))),
    [draftRows],
  )
  const extraRowsForActiveCat = useMemo(
    () => extraRows.filter((r) =>
      r.calculator === category
      || (category === 'inkjet' && r.calculator === 'banner')
      || (!ADMIN_CATEGORIES.includes(r.calculator as (typeof ADMIN_CATEGORIES)[number]) && category === 'quote'),
    ),
    [extraRows, category],
  )

  const categoryProgress = useMemo(() => {
    const stats = {} as Record<AdminCategoryId, { filled: number; total: number; edited: number }>
    for (const meta of CATEGORY_META) {
      const items = catalogItemsFor(meta.id)
      const allItems = catalogItemsFor(meta.id, true)
      let filled = 0
      let edited = 0
      for (const item of items) {
        const row = draftById.get(item.id)
        if ((row && row.rateText.trim() !== '') || item.defaultRate !== undefined) filled++
        if (changedIds.has(item.id)) edited++
      }
      // Also count edits on fallback or extra rows belonging to this category
      for (const item of allItems) {
        if (item.fallbackOnly && changedIds.has(item.id)) edited++
      }
      for (const ex of extraRows) {
        const matchesCat = ex.calculator === meta.id || (meta.id === 'inkjet' && ex.calculator === 'banner')
        if (matchesCat && changedIds.has(rowFullKey(ex))) edited++
      }
      stats[meta.id] = { filled, total: items.length, edited }
    }
    return stats
  }, [draftById, changedIds, extraRows])

  const onSave = async () => {
    if (invalidIds.size > 0) {
      toast.error(en ? 'Fix invalid price values before saving' : 'Betulkan nilai harga yang tidak sah dahulu')
      return
    }
    if (changedRows.length === 0) return
    if (!hasSheetAuth) {
      const mergedPrices: Prices = { ...prices }
      const rowMap = new Map(originalRows.map((r) => [rowFullKey(r), r]))
      for (const row of changedRows) {
        const id = rowFullKey(row)
        mergedPrices[id] = row.rate
        rowMap.set(id, row)
      }
      const nextRows = [...rowMap.values()]
      setOriginalRows(nextRows)
      setDraftRows(buildAdminDraft(nextRows))
      applyPrices(mergedPrices)
      toast.success(
        en
          ? `Saved ${changedRows.length} rate${changedRows.length === 1 ? '' : 's'} locally on this device`
          : `Berjaya simpan ${changedRows.length} harga pada peranti ini`,
      )
      return
    }
    setSaving(true)
    const res = await adminSaveRows(url, auth, changedRows)
    setSaving(false)
    if (sessionExpired(res)) return
    if (!res.ok) {
      toast.error(res.error ?? 'Failed to save rates')
      return
    }
    const rows = res.rows ?? originalRows
    setOriginalRows(rows)
    setDraftRows(buildAdminDraft(rows))
    if (res.prices) applyPrices(res.prices, res.updatedAt)
    toast.success(
      en
        ? `Saved ${changedRows.length} rate${changedRows.length === 1 ? '' : 's'} to Google Sheet`
        : `Berjaya simpan ${changedRows.length} harga ke Google Sheet`,
    )
  }

  const onAddRow = (e: FormEvent) => {
    e.preventDefault()
    const cleanKey = newKey.trim().replace(/\s+/g, '_')
    if (!cleanKey) {
      toast.error(en ? 'Enter a rate key' : 'Masukkan kunci harga')
      return
    }
    const parsed = parseRateInput(newRate)
    if (!parsed.valid) {
      toast.error(en ? 'Enter a valid non-negative rate or leave blank' : 'Masukkan nilai sah atau kosongkan')
      return
    }
    const candidate: AdminDraftRow = {
      calculator: newCalc,
      key: cleanKey,
      label: newLabel.trim() || cleanKey,
      rate: parsed.value,
      rateText: newRate.trim(),
      note: newNote.trim(),
      inSheet: false,
      isCustomNew: true,
    }
    const id = rowFullKey(candidate)
    if (draftById.has(id)) {
      toast.error(en ? `Key "${id}" already exists` : `Kunci "${id}" sudah wujud`)
      return
    }
    setDraftRows((prev) => [...prev, candidate])
    if (ADMIN_CATEGORIES.includes(newCalc as AdminCategoryId)) setCategory(newCalc as AdminCategoryId)
    setNewKey('')
    setNewLabel('')
    setNewRate('')
    setNewNote('')
    setAdding(false)
    toast.success(en ? `Added "${id}" — click Save Changes to write to Sheet` : `"${id}" ditambah — tekan Simpan Perubahan`)
  }

  const onDeleteRow = async (row: AdminDraftRow) => {
    const id = rowFullKey(row)
    if (!row.inSheet || !hasSheetAuth) {
      const nextRows = originalRows.filter((r) => rowFullKey(r) !== id)
      setOriginalRows(nextRows)
      setDraftRows(buildAdminDraft(nextRows))
      if (!hasSheetAuth) applyPrices({ ...prices, [id]: null })
      setConfirmDeleteId(null)
      toast.success(en ? `Removed "${id}"` : `Baris "${id}" dibuang`)
      return
    }
    setDeletingId(id)
    const res = await adminDeleteRow(url, auth, row.calculator, row.key)
    setDeletingId(null)
    setConfirmDeleteId(null)
    if (sessionExpired(res)) return
    if (!res.ok) {
      toast.error(res.error ?? 'Failed to delete row')
      return
    }
    const rows = res.rows ?? originalRows.filter((r) => rowFullKey(r) !== id)
    setOriginalRows(rows)
    setDraftRows(buildAdminDraft(rows))
    if (res.prices) applyPrices(res.prices, res.updatedAt)
    toast.success(en ? `Deleted "${id}" from Google Sheet` : `"${id}" dipadam dari Google Sheet`)
  }

  const numDraft = (id: string): number | null => {
    const r = draftById.get(id)
    return r && r.rateText.trim() !== '' && r.rate !== null ? r.rate : null
  }

  const cardProps = (id: string, opts?: { compact?: boolean; badge?: string }): PriceCardProps => ({
    id,
    row: draftById.get(id),
    lang,
    edited: changedIds.has(id),
    invalid: invalidIds.has(id),
    advanced,
    compact: opts?.compact,
    badge: opts?.badge,
    deletingId,
    confirmDeleteId,
    onRateChange: updateRateText,
    onNoteChange: (rowId, note) => updateRow(rowId, { note }),
    onAskDelete: setConfirmDeleteId,
    onConfirmDelete: (r) => void onDeleteRow(r),
  })

  const overrideEntries = Object.entries(overrides)
  const activeMeta = CATEGORY_META.find((c) => c.id === category) ?? CATEGORY_META[0]

  if (!authed) {
    return (
      <main className="flex min-h-[calc(100dvh-13rem)] items-center justify-center px-4 py-8 sm:py-12">
        <Card className="w-full max-w-md gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-sm ring-0">
          <CardHeader className="flex flex-col items-center gap-0 border-b border-border/60 px-6 py-6 text-center [.border-b]:pb-6">
            <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-cream text-cream-foreground ring-1 ring-brand/40 dark:ring-brand/25">
              <Lock className="size-6" />
            </div>
            <CardTitle className="text-xl font-extrabold tracking-tight">
              {en ? 'Admin Access' : 'Akses Admin'}
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {en ? 'Enter the admin password to manage live prices.' : 'Masukkan kata laluan admin untuk urus harga langsung.'}
            </p>
          </CardHeader>

          <CardContent className="p-6">
            <form onSubmit={onLoginSubmit} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="admin-pw" className="text-[13px] font-medium text-muted-foreground">
                  {en ? 'Admin Password' : 'Kata Laluan Admin'}
                </Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="admin-pw"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={en ? 'Enter password' : 'Masukkan kata laluan'}
                    className="h-11 bg-card pr-10 pl-10 text-base dark:bg-input/30"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-1 flex w-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {authError && (
                <div className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-xs font-medium text-destructive ring-1 ring-destructive/25">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <Button type="submit" disabled={busy} className="mt-1 h-11 w-full text-sm font-bold">
                {busy ? <><Loader2 className="size-4 animate-spin" /> {en ? 'Verifying…' : 'Mengesahkan…'}</> : (en ? 'Unlock Admin' : 'Buka Akses Admin')}
              </Button>
              {!REQUIRE_ADMIN_AUTH && (
                <Button type="button" variant="ghost" onClick={() => setAuthed(true)} className="h-9 w-full text-xs text-muted-foreground">
                  {en ? 'Continue in Open Mode (local only)' : 'Teruskan dalam Mod Terbuka (tempatan)'}
                </Button>
              )}
            </form>
          </CardContent>
        </Card>
      </main>
    )
  }

  // Live check calculations (using live draft values so previews update as you type)
  const draftPrices: Prices = {}
  for (const r of draftRows) {
    const k = rowFullKey(r)
    if (k && r.rateText.trim() !== '' && r.rate !== null) draftPrices[k] = r.rate
  }

  const inkjetRetail380Hi = inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 12, draftPrices)
  const inkjetAgent380Hi = inkjetRateOf('Agent', 'Solvent Ink 720 Dpi', 'Tarpaulin 380gsm', 12, draftPrices)
  const inkjetUv380Hi = inkjetRateOf('Retail', 'UV Ink 1200 Dpi', 'Tarpaulin 380gsm', 12, draftPrices)

  const bcCfgDraft = resolveBcConfig(draftPrices)
  const bcSampleKey = JSON.stringify(['89 × 54 mm', 'Gloss Art Card 250 gsm', '2 muka', 'Laminasi matte', 'Tiada', '300'])
  const bcSamplePrice = findBcPrice(bcSampleKey, {}, true, draftPrices)

  const stickerCutoff = numDraft('sticker.short_run_max_in') ?? 12
  const stickerShort = numDraft('sticker.white_short')
  const stickerStd = numDraft('sticker.white')

  const boardAc3 = numDraft('board.acrylic.3')
  const boardUv = numDraft('board.uv')
  const boardSample = boardAc3 !== null ? 6 * (boardAc3 + (boardUv ?? 0)) : null

  const signPkg = numDraft('signboard.lightbox_uv_package')
  const quoteDays = numDraft('quote.validity_days') ?? 14

  return (
    <main className="mx-auto max-w-6xl px-4 pt-5 pb-32 sm:px-6 lg:pt-7 lg:pb-24 xl:max-w-[1380px] xl:px-8 2xl:max-w-[1680px]">
      {/* Top Header */}
      <div className="mb-6 flex flex-col gap-4 border-b border-border/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className={cn(
            'mb-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
            hasSheetAuth
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
          )}>
            <ShieldCheck className="size-3.5" />
            {hasSheetAuth
              ? (en ? 'Connected to Google Sheet' : 'Disambung ke Google Sheet')
              : (en ? 'Open Mode · Saves Locally on Device' : 'Mod Terbuka · Simpan pada Peranti')}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {en ? 'Price Sheet & Admin' : 'Tetapan Harga & Admin'}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {en
              ? 'Pick a calculator below to update its prices. Leave any box blank to let staff enter it manually.'
              : 'Pilih kalkulator di bawah untuk kemas kini harga. Kosongkan kotak jika mahu staf isi secara manual.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            className="h-10 px-4 font-bold"
            disabled={saving || changedRows.length === 0 || invalidIds.size > 0}
            onClick={() => void onSave()}
          >
            {saving
              ? <><Loader2 className="size-4 animate-spin" /> {en ? 'Saving…' : 'Menyimpan…'}</>
              : <><Save className="size-4" /> {changedRows.length > 0 ? (en ? `Save Changes (${changedRows.length})` : `Simpan (${changedRows.length})`) : (en ? 'All Saved' : 'Semua Disimpan')}</>}
          </Button>
          <Button variant="outline" className="h-10 bg-card" onClick={() => void reloadSheet()} disabled={busy || saving}>
            <RefreshCw className={cn('size-4', busy && 'animate-spin')} />
            {en ? 'Reload' : 'Muat Semula'}
          </Button>
          {hasSheetAuth ? (
            <Button variant="outline" className="h-10 bg-card text-destructive hover:text-destructive" onClick={() => lockAdmin()}>
              <LogOut className="size-4" />
              {en ? 'Lock' : 'Kunci'}
            </Button>
          ) : (
            <Button variant="outline" className="h-10 bg-card" onClick={() => setAuthed(false)}>
              <Lock className="size-4" />
              {en ? 'Sync Google Sheet' : 'Sambung Google Sheet'}
            </Button>
          )}
        </div>
      </div>

      {/* Top-Level Tabs: Price List | Staff & Logins */}
      <Tabs value={topTab} onValueChange={(v) => setTopTab(v as 'prices' | 'staff')} className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="h-10 w-fit bg-card p-1 ring-1 ring-border/80">
            <TabsTrigger value="prices" className="gap-1.5 px-3.5 text-xs font-bold data-[state=active]:bg-brand data-[state=active]:text-brand-foreground">
              <Wallet className="size-3.5" />
              {en ? 'Price List' : 'Senarai Harga'}
            </TabsTrigger>
            <TabsTrigger value="staff" className="gap-1.5 px-3.5 text-xs font-bold data-[state=active]:bg-brand data-[state=active]:text-brand-foreground">
              <UsersRound className="size-3.5" />
              {en ? 'Staff & Logins' : 'Staf & Log Masuk'}
              {overrideEntries.length > 0 && (
                <span className="ml-0.5 rounded-full bg-amber-500/20 px-1.5 py-0 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  {overrideEntries.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {topTab === 'prices' && (
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                {en ? 'Priced' : 'Diisi'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full border border-muted-foreground/70" />
                Manual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-amber-500" />
                {en ? 'Edited' : 'Diubah'}
              </span>
              <label className="flex cursor-pointer items-center gap-2 font-medium text-foreground">
                <Switch checked={advanced} onCheckedChange={setAdvanced} aria-label="Show Sheet keys and notes" />
                <span>{en ? 'Show keys & notes' : 'Tunjuk kunci & nota'}</span>
              </label>
            </div>
          )}
        </div>

        {/* PRICE LIST TAB */}
        <TabsContent value="prices" className="mt-0 space-y-6">
          {/* 6 Colour-Coded Category Tiles */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORY_META.map((meta) => {
              const active = category === meta.id
              const stats = categoryProgress[meta.id]
              const Icon = meta.Icon
              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => setCategory(meta.id)}
                  className={cn(
                    'flex cursor-pointer flex-col items-start rounded-2xl border-[1.5px] p-3.5 text-left transition-all hover:-translate-y-0.5',
                    active ? meta.tileActive : 'border-border/80 bg-card hover:border-border',
                  )}
                >
                  <div className="mb-2.5 flex w-full items-center justify-between gap-2">
                    <span className={cn('grid size-9 place-items-center rounded-xl', meta.iconBg)}>
                      <Icon className="size-4.5" />
                    </span>
                    {stats.edited > 0 ? (
                      <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-zinc-950">
                        {stats.edited} {en ? 'edited' : 'ubah'}
                      </span>
                    ) : (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground tabular-nums">
                        {stats.filled}/{stats.total}
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-extrabold leading-tight text-foreground">{meta.name[lang]}</div>
                  <div className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{meta.tagline[lang]}</div>
                </button>
              )
            })}
          </div>

          {/* Active Category Strip */}
          <div className={cn('flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3', activeMeta.stripBg)}>
            <div className="flex items-center gap-3">
              <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl shadow-xs', activeMeta.iconBadge)}>
                <activeMeta.Icon className="size-5" />
              </span>
              <div>
                <h2 className="text-base font-extrabold leading-tight text-foreground">
                  {activeMeta.name[lang]} {en ? 'Rates' : '— Kadar Harga'}
                </h2>
                <p className="text-xs text-muted-foreground">{activeMeta.tagline[lang]}</p>
              </div>
            </div>

            {advanced && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 bg-card text-xs font-semibold"
                onClick={() => { setNewCalc(category); setAdding((v) => !v) }}
              >
                <Plus className="size-3.5" />
                {en ? 'Add Custom Key' : 'Tambah Kunci Tersuai'}
              </Button>
            )}
          </div>

          {/* Add Custom Key Form (Advanced Mode only) */}
          {advanced && adding && (
            <Card className="gap-0 overflow-hidden border border-brand/50 bg-card py-0 shadow-2xs ring-0">
              <CardHeader className="border-b border-border/60 px-5 py-3.5">
                <CardTitle className="text-sm font-bold">
                  {en ? 'Add Custom Price Row' : 'Tambah Baris Harga Tersuai'}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <form onSubmit={onAddRow} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="grid gap-1.5">
                    <Label htmlFor="new-calc" className="text-xs text-muted-foreground">Calculator</Label>
                    <Select value={newCalc} onValueChange={setNewCalc}>
                      <SelectTrigger id="new-calc" className="h-10 w-full bg-card dark:bg-input/30">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper">
                        {ADMIN_CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c}>{CATEGORY_LABELS[c]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="new-key" className="text-xs text-muted-foreground">Key (e.g. custom_fee)</Label>
                    <Input id="new-key" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="custom_fee" className="h-10 bg-card dark:bg-input/30" required />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="new-label" className="text-xs text-muted-foreground">Label</Label>
                    <Input id="new-label" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Custom Fee (RM)" className="h-10 bg-card dark:bg-input/30" />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="new-rate" className="text-xs text-muted-foreground">Rate</Label>
                    <Input id="new-rate" type="number" inputMode="decimal" step="0.01" min={0} value={newRate} onChange={(e) => setNewRate(e.target.value)} placeholder="Optional" className="h-10 bg-card dark:bg-input/30" />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="new-note" className="text-xs text-muted-foreground">Note</Label>
                    <Input id="new-note" value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Optional note" className="h-10 bg-card dark:bg-input/30" />
                  </div>
                  <div className="flex items-center justify-end gap-2 sm:col-span-2 lg:col-span-5">
                    <Button type="button" variant="ghost" onClick={() => setAdding(false)}>{en ? 'Cancel' : 'Batal'}</Button>
                    <Button type="submit" className="font-semibold"><Plus className="size-4" /> {en ? 'Add to Draft' : 'Tambah ke Draf'}</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* 1. INKJET PRINTING WORKSPACE */}
          {category === 'inkjet' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-2 rounded-2xl border border-sky-500/35 bg-sky-500/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {en ? 'Inkjet Printing — Live Rate Controls' : 'Cetakan Inkjet — Kawalan Harga Langsung'}
                    </span>
                    <Badge className="bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      {en ? 'Synced to All 6 Categories' : 'Disegerak ke Semua 6 Kategori'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {en
                      ? 'Edit any box below to override the built-in default in Google Sheets. Leave a box blank to keep its blue Default value.'
                      : 'Ubah mana-mana kotak di bawah untuk ganti nilai asal dalam Google Sheets. Kosongkan kotak untuk kekalkan nilai Asal.'}
                  </p>
                </div>
              </div>

              {/* 1. Print Type Base Rates */}
              <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
                  <div>
                    <CardTitle className="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                      {en ? '1. Print Type Base Rates (Tarpaulin 340gsm Retail)' : '1. Kadar Asas Jenis Cetakan (Tarpaulin 340gsm Retail)'}
                    </CardTitle>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {en
                        ? 'Every material add-on below is added on top of these base rates. Agent rates subtract the Agent Discount.'
                        : 'Setiap tambahan bahan di bawah ditambah atas kadar asas ini. Harga Ejen menolak Diskaun Ejen.'}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[11px] font-bold">RM / sqft</Badge>
                </CardHeader>
                <div className="grid gap-3.5 p-4 sm:grid-cols-2 lg:grid-cols-4">
                  <RateCard {...cardProps('inkjet.rate.solvent720.lo', { compact: true })} />
                  <RateCard {...cardProps('inkjet.rate.solvent720.hi', { compact: true })} />
                  <RateCard {...cardProps('inkjet.rate.solvent1200.lo', { compact: true })} />
                  <RateCard {...cardProps('inkjet.rate.solvent1200.hi', { compact: true })} />
                  <RateCard {...cardProps('inkjet.rate.uv1200.lo', { compact: true })} />
                  <RateCard {...cardProps('inkjet.rate.uv1200.hi', { compact: true })} />
                  <RateCard {...cardProps('inkjet.rate.epson1440.lo', { compact: true })} />
                  <RateCard {...cardProps('inkjet.rate.epson1440.hi', { compact: true })} />
                </div>
                <div className="border-t border-border/60 bg-muted/20 p-4">
                  <div className="max-w-sm">
                    <RateCard {...cardProps('inkjet.rate.canvas', { compact: true })} />
                  </div>
                </div>
              </Card>

              {/* 2. Material Add-ons */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                    {en ? '2. Material Add-ons (+RM/sqft above 340gsm)' : '2. Tambahan Bahan (+RM/kps atas 340gsm)'}
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {en ? 'Tarpaulin 340gsm = +0.00 base' : 'Tarpaulin 340gsm = +0.00 asas'}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <RateCard {...cardProps('inkjet.mat.tarp380', { compact: true })} />
                  <RateCard {...cardProps('inkjet.mat.tarp440', { compact: true })} />
                  <RateCard {...cardProps('inkjet.mat.tarp510', { compact: true })} />
                  <RateCard {...cardProps('inkjet.mat.blackback440', { compact: true })} />
                  <RateCard {...cardProps('inkjet.mat.mesh380', { compact: true })} />
                  <RateCard {...cardProps('inkjet.mat.syn180', { compact: true })} />
                  <RateCard {...cardProps('inkjet.mat.syn210', { compact: true })} />
                </div>
              </div>

              {/* 3. Agent Discount & LO/PO Surcharge */}
              <div className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.06] p-4">
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-amber-800 uppercase dark:text-amber-300">
                  {en ? '3. Agent Discount & LO / PO Credit Terms' : '3. Diskaun Ejen & Terma Kredit LO / PO'}
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <RateCard {...cardProps('inkjet.agent_disc.lo', { compact: true })} />
                  <RateCard {...cardProps('inkjet.agent_disc.hi', { compact: true })} />
                  <RateCard {...cardProps('inkjet.lopo_pct', { compact: true })} />
                </div>
              </div>

              {/* 4. Finishing & Tripod Stand */}
              <div>
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                  {en ? '4. Finishing, White Space & Tripod Stand' : '4. Kemasan, Ruang Putih & Tripod Stand'}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <RateCard {...cardProps('inkjet.finish.eyelet', { compact: true })} />
                  <RateCard {...cardProps('inkjet.finish.string_ft', { compact: true })} />
                  <RateCard {...cardProps('inkjet.finish.nail_wire', { compact: true })} />
                  <RateCard {...cardProps('inkjet.finish.blank_std', { compact: true })} />
                  <RateCard {...cardProps('inkjet.finish.blank_light', { compact: true })} />
                  <RateCard {...cardProps('inkjet.finish.wood_ft.retail', { compact: true })} />
                  <RateCard {...cardProps('inkjet.finish.wood_ft.agent', { compact: true })} />
                  <RateCard {...cardProps('inkjet.finish.pipe.retail', { compact: true })} />
                  <RateCard {...cardProps('inkjet.finish.pipe.agent', { compact: true })} />
                  <RateCard {...cardProps('inkjet.tripod.retail', { compact: true })} />
                  <RateCard {...cardProps('inkjet.tripod.retail_bulk', { compact: true })} />
                  <RateCard {...cardProps('inkjet.tripod.agent', { compact: true })} />
                </div>
              </div>

              {/* 5. Design Fees */}
              <div>
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                  {en ? '5. Design Service Tiers' : '5. Kadar Servis Rekaan'}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <RateCard {...cardProps('inkjet.design.w1', { compact: true })} />
                  <RateCard {...cardProps('inkjet.design.w4', { compact: true })} />
                  <RateCard {...cardProps('inkjet.design.ws', { compact: true })} />
                  <RateCard {...cardProps('inkjet.design.wl', { compact: true })} />
                  <RateCard {...cardProps('inkjet.design.fd', { compact: true })} />
                </div>
              </div>

              {advanced && (
                <Card className="gap-0 border border-dashed border-border/80 bg-muted/20 p-4 shadow-none ring-0">
                  <h3 className="mb-3 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                    {en ? 'Legacy Banner Sheet Keys (Reference Only)' : 'Kunci Banner Lama (Rujukan Sahaja)'}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <RateCard {...cardProps('banner.tarpaulin', { compact: true })} />
                    <RateCard {...cardProps('banner.bunting', { compact: true })} />
                    <RateCard {...cardProps('banner.mesh', { compact: true })} />
                    <RateCard {...cardProps('banner.finish.eyelet', { compact: true })} />
                    <RateCard {...cardProps('banner.finish.rope', { compact: true })} />
                    <RateCard {...cardProps('banner.finish.pole_pocket', { compact: true })} />
                    <RateCard {...cardProps('banner.minimum', { compact: true })} />
                  </div>
                </Card>
              )}

              <LiveCheckBar>
                {en ? '6 × 2 ft Tarpaulin 380gsm (12 sqft): Solvent 720 Retail = ' : '6 × 2 ft Tarpaulin 380gsm (12 kps): Solvent 720 Retail = '}
                <b className="text-foreground">{inkjetRetail380Hi !== null ? `${money(inkjetRetail380Hi)}/sqft (${money(inkjetRetail380Hi * 12)})` : '—'}</b>
                {' · Agent = '}
                <b className="text-foreground">{inkjetAgent380Hi !== null ? `${money(inkjetAgent380Hi)}/sqft (${money(inkjetAgent380Hi * 12)})` : '—'}</b>
                {' · UV 1200 Retail = '}
                <b className="text-foreground">{inkjetUv380Hi !== null ? `${money(inkjetUv380Hi)}/sqft (${money(inkjetUv380Hi * 12)})` : '—'}</b>
              </LiveCheckBar>
            </div>
          )}

          {/* 2. STICKER WORKSPACE */}
          {category === 'sticker' && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                  {en ? '1. Sticker Materials (per sqft)' : '1. Bahan Sticker (per sqft)'}
                </h3>
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <RateCard {...cardProps('sticker.white')} />
                  <RateCard {...cardProps('sticker.transparent')} />
                  <RateCard {...cardProps('sticker.mirror')} />
                  <RateCard {...cardProps('sticker.vinyl')} />
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-[1.8fr_1fr]">
                {/* Plain-English Short-Run Rule Box */}
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/[0.07] p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Badge className="bg-emerald-600 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                      {en ? 'Special Rule' : 'Peraturan Khas'}
                    </Badge>
                    <h3 className="text-xs font-extrabold tracking-wider text-emerald-800 uppercase dark:text-emerald-300">
                      {en ? 'White Sticker — Short Run Pricing' : 'White Sticker — Kadar Larian Pendek'}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-sm leading-relaxed text-foreground">
                    <span>{en ? 'When roll length is' : 'Bila panjang gulungan'} <b>≤</b></span>
                    <div className="relative inline-block w-28">
                      <Input
                        type="number"
                        inputMode="numeric"
                        step="1"
                        min={0}
                        aria-label="Short run max length (inch)"
                        aria-invalid={invalidIds.has('sticker.short_run_max_in') || undefined}
                        value={draftById.get('sticker.short_run_max_in')?.rateText ?? ''}
                        onChange={(e) => updateRateText('sticker.short_run_max_in', e.target.value)}
                        className={cn(
                          'h-10 bg-background pr-11 text-center font-bold tabular-nums dark:bg-input/30',
                          changedIds.has('sticker.short_run_max_in') && 'border-amber-500 ring-2 ring-amber-500/20',
                        )}
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] font-semibold text-muted-foreground">
                        inch
                      </span>
                    </div>
                    <span>{en ? ', charge' : ', caj'}</span>
                    <div className="relative inline-block w-40">
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min={0}
                        aria-label="White sticker short run rate (RM/sqft)"
                        aria-invalid={invalidIds.has('sticker.white_short') || undefined}
                        placeholder="Manual"
                        value={draftById.get('sticker.white_short')?.rateText ?? ''}
                        onChange={(e) => updateRateText('sticker.white_short', e.target.value)}
                        className={cn(
                          'h-10 bg-background pr-16 text-right font-bold tabular-nums dark:bg-input/30',
                          changedIds.has('sticker.white_short') && 'border-amber-500 ring-2 ring-amber-500/20',
                        )}
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] font-semibold text-muted-foreground">
                        RM/sqft
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {en ? 'instead of the standard White Sticker rate.' : 'bukannya kadar White Sticker biasa.'}
                    </span>
                  </div>

                  {advanced && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-emerald-500/25 pt-2.5">
                      <code className="rounded bg-card/80 px-1.5 py-0.5 text-[10px] text-muted-foreground">sticker.short_run_max_in</code>
                      <code className="rounded bg-card/80 px-1.5 py-0.5 text-[10px] text-muted-foreground">sticker.white_short</code>
                    </div>
                  )}
                </div>

                <Card className="gap-0 border border-border/80 bg-card p-4 shadow-2xs ring-0">
                  <h3 className="mb-3 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                    {en ? 'Minimum Charge' : 'Caj Minimum'}
                  </h3>
                  <RateCard {...cardProps('sticker.minimum', { compact: true })} />
                </Card>
              </div>

              <LiveCheckBar>
                {stickerShort !== null && stickerStd !== null ? (
                  <>
                    {en ? 'Roll length ' : 'Panjang gulungan '}
                    <b className="text-foreground">10 in</b> (≤ {stickerCutoff} in) →{' '}
                    <b className="text-foreground">{money(stickerShort)}/sqft</b> ·{' '}
                    <b className="text-foreground">24 in</b> (&gt; {stickerCutoff} in) →{' '}
                    <b className="text-foreground">{money(stickerStd)}/sqft</b>
                  </>
                ) : (
                  en ? 'Fill in White Sticker & Short Run rates above to preview the cutoff rule.' : 'Isi kadar White Sticker & Larian Pendek di atas untuk pratonton.'
                )}
              </LiveCheckBar>
            </div>
          )}

          {/* 3. BOARD WORKSPACE */}
          {category === 'board' && (
            <div className="space-y-5">
              {/* Highlighted UV Add-on Banner */}
              <div className="flex flex-col gap-3 rounded-2xl border border-blue-500/40 bg-blue-500/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-blue-600 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                      Add-on
                    </Badge>
                    <h3 className="text-sm font-bold text-foreground">
                      {en ? 'UV Printed Sticker on Board' : 'UV Printed Sticker atas Board'}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {en
                      ? 'Added on top of the board rate below whenever "UV Printed Sticker" finish is selected.'
                      : 'Ditambah atas kadar board di bawah bila kemasan "UV Printed Sticker" dipilih.'}
                  </p>
                  {advanced && (
                    <code className="mt-1.5 inline-block rounded bg-card/80 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      board.uv
                    </code>
                  )}
                </div>
                <div className="relative w-full shrink-0 sm:w-44">
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min={0}
                    aria-label="UV printed sticker on board (RM/sqft)"
                    aria-invalid={invalidIds.has('board.uv') || undefined}
                    placeholder="Manual"
                    value={draftById.get('board.uv')?.rateText ?? ''}
                    onChange={(e) => updateRateText('board.uv', e.target.value)}
                    className={cn(
                      'h-11 bg-background pr-20 text-right text-base font-bold tabular-nums dark:bg-input/30',
                      changedIds.has('board.uv') && 'border-amber-500 ring-2 ring-amber-500/20',
                    )}
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] font-semibold text-muted-foreground">
                    RM/sqft
                  </span>
                </div>
              </div>

              {/* Board Material × Thickness Matrix */}
              <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
                  <div>
                    <CardTitle className="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                      {en ? 'Board Price Grid — Material × Thickness' : 'Jadual Harga Board — Bahan × Ketebalan'}
                    </CardTitle>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {en
                        ? 'Click any thickness box and enter the RM/sqft rate. Blank boxes stay manual.'
                        : 'Klik mana-mana kotak ketebalan untuk isi kadar RM/sqft. Kotak kosong kekal manual.'}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[11px] font-bold">RM / sqft</Badge>
                </CardHeader>

                {/* Desktop / Tablet Matrix Table */}
                <div className="hidden overflow-x-auto p-4 md:block">
                  <table className="w-full min-w-[740px] border-separate border-spacing-x-1.5 border-spacing-y-2 text-left">
                    <thead>
                      <tr>
                        <th className="w-36 pb-1 pl-2 text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase">
                          {en ? 'Material' : 'Bahan'}
                        </th>
                        {BOARD_MATRIX_THICKNESS.map((mm) => (
                          <th key={mm} className="pb-1 text-center text-xs font-extrabold text-foreground">
                            {mm}mm
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {BOARD_MATRIX_MATERIALS.map((m) => (
                        <tr key={m.key}>
                          <td className="pr-3 pl-2 align-middle">
                            <div className="text-sm font-bold text-foreground">{m.name}</div>
                            {advanced && (
                              <code className="text-[10px] text-muted-foreground">board.{m.key}.*</code>
                            )}
                          </td>
                          {BOARD_MATRIX_THICKNESS.map((mm) => {
                            const id = `board.${m.key}.${mm}`
                            const row = draftById.get(id)
                            const val = row?.rateText ?? ''
                            const edited = changedIds.has(id)
                            const invalid = invalidIds.has(id)
                            const filled = val.trim() !== ''
                            return (
                              <td key={mm}>
                                <Input
                                  type="number"
                                  inputMode="decimal"
                                  step="0.01"
                                  min={0}
                                  value={val}
                                  placeholder="—"
                                  aria-label={`${m.name} ${mm}mm (RM/sqft)`}
                                  aria-invalid={invalid || undefined}
                                  title={`${m.name} ${mm}mm (RM/sqft)`}
                                  onChange={(e) => updateRateText(id, e.target.value)}
                                  className={cn(
                                    'h-10 px-1.5 text-center text-sm font-bold tabular-nums',
                                    edited
                                      ? 'border-amber-500 bg-amber-500/12 ring-2 ring-amber-500/15'
                                      : filled
                                        ? 'border-blue-500/45 bg-blue-500/[0.06]'
                                        : 'border-dashed border-border/80 bg-transparent text-muted-foreground',
                                  )}
                                />
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Compact Material Cards (3-column thickness grid) */}
                <div className="space-y-4 p-4 md:hidden">
                  {BOARD_MATRIX_MATERIALS.map((m) => (
                    <div key={m.key} className="rounded-xl border border-border/70 p-3.5">
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="text-sm font-bold text-foreground">{m.name}</span>
                        {advanced && <code className="text-[10px] text-muted-foreground">board.{m.key}.*</code>}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {BOARD_MATRIX_THICKNESS.map((mm) => {
                          const id = `board.${m.key}.${mm}`
                          const val = draftById.get(id)?.rateText ?? ''
                          const edited = changedIds.has(id)
                          const filled = val.trim() !== ''
                          return (
                            <div key={mm} className="grid gap-1">
                              <span className="text-center text-[11px] font-semibold text-muted-foreground">{mm}mm</span>
                              <Input
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min={0}
                                value={val}
                                placeholder="—"
                                aria-label={`${m.name} ${mm}mm (RM/sqft)`}
                                aria-invalid={invalidIds.has(id) || undefined}
                                onChange={(e) => updateRateText(id, e.target.value)}
                                className={cn(
                                  'h-9 px-1.5 text-center text-xs font-bold tabular-nums',
                                  edited
                                    ? 'border-amber-500 bg-amber-500/12'
                                    : filled
                                      ? 'border-blue-500/45 bg-blue-500/[0.06]'
                                      : 'border-dashed border-border/80 bg-transparent',
                                )}
                              />
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <LiveCheckBar>
                {boardSample !== null ? (
                  <>
                    <b className="text-foreground">24 × 36 in Acrylic 3mm</b> (6 sqft)
                    {boardUv !== null ? ` + UV Sticker (+${money(boardUv)}/sqft)` : ''} ={' '}
                    <b className="text-foreground">{money(boardSample)}</b>
                  </>
                ) : (
                  en ? 'Enter an Acrylic 3mm rate in the grid above to preview a 24 × 36 in board.' : 'Masukkan kadar Acrylic 3mm di atas untuk pratonton harga board 24 × 36 in.'
                )}
              </LiveCheckBar>
            </div>
          )}

          {/* 4. SIGNBOARD WORKSPACE */}
          {category === 'signboard' && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                  {en ? '1. Standard Signboard Base Materials (per sqft)' : '1. Bahan Asas Signboard Standard (per sqft)'}
                </h3>
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  <RateCard {...cardProps('signboard.base.acp')} />
                  <RateCard {...cardProps('signboard.base.metal')} />
                  <RateCard {...cardProps('signboard.base.acrylic')} />
                  <RateCard {...cardProps('signboard.base.pvc')} />
                  <RateCard {...cardProps('signboard.base.tarpaulin')} />
                  <RateCard {...cardProps('signboard.base.polycarbonate')} />
                </div>
              </div>

              <div className="rounded-2xl border border-orange-500/40 bg-orange-500/[0.06] p-5">
                <div className="mb-3.5 flex items-center gap-2">
                  <Lightbulb className="size-4 text-orange-600 dark:text-orange-300" />
                  <h3 className="text-xs font-extrabold tracking-wider text-orange-800 uppercase dark:text-orange-300">
                    {en ? '2. Lightboard & Minimum Charge' : '2. Lightboard & Caj Minimum'}
                  </h3>
                </div>
                <div className="grid gap-3.5 md:grid-cols-3">
                  <RateCard {...cardProps('signboard.base.poly_lightbox')} />
                  <RateCard {...cardProps('signboard.lightbox_uv_package', { badge: 'All-In' })} />
                  <RateCard {...cardProps('signboard.minimum')} />
                </div>
              </div>

              <LiveCheckBar>
                {signPkg !== null ? (
                  <>
                    <b className="text-foreground">10 × 3 ft Lightboard UV Package</b> (30 sqft, {en ? 'frame & lighting included' : 'termasuk bingkai & lampu'}) ={' '}
                    <b className="text-foreground">{money(30 * signPkg)}</b>
                  </>
                ) : (
                  en ? 'Enter the Lightboard UV Package rate above to preview a 10 × 3 ft lightbox.' : 'Masukkan kadar Pakej Lightboard UV di atas untuk pratonton 10 × 3 ft.'
                )}
              </LiveCheckBar>
            </div>
          )}

          {/* 5. BUSINESS ESSENTIALS WORKSPACE */}
          {category === 'essentials' && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                  {en ? '1. Unit Rates by Product' : '1. Kadar Harga Mengikut Produk'}
                </h3>
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  <RateCard {...cardProps('essentials.arch_file')} />
                  <RateCard {...cardProps('essentials.bill_book')} />
                  <RateCard {...cardProps('essentials.envelope')} />
                  <RateCard {...cardProps('essentials.folder')} />
                  <RateCard {...cardProps('essentials.hardcover_menu')} />
                  <RateCard {...cardProps('essentials.minimum')} />
                </div>
              </div>

              <div className="rounded-2xl border border-violet-500/35 bg-violet-500/[0.06] p-5">
                <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {en ? '2. Business Card Pricing (v95)' : '2. Tetapan Harga Business Card (v95)'}
                      </span>
                      <Badge className="bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        {en ? 'Live Markup & Design' : 'Markup & Rekaan Langsung'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {en
                        ? 'Controls the profit margin applied on top of all built-in WM supplier cost tables plus Business Card design fees. Leave blank to use Default.'
                        : 'Mengawal margin keuntungan atas semua jadual kos pembekal WM serta caj rekaan Business Card. Kosongkan untuk guna nilai Asal.'}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <RateCard {...cardProps('essentials.bc_markup_pct', { compact: true })} />
                  <RateCard {...cardProps('essentials.bc_min_markup', { compact: true })} />
                  <RateCard {...cardProps('essentials.bc_design_1', { compact: true })} />
                  <RateCard {...cardProps('essentials.bc_design_2', { compact: true })} />
                </div>

                {advanced && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-violet-500/25 pt-3">
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground">
                        {en ? 'Legacy fallback key:' : 'Kunci sandaran lama:'}
                      </span>{' '}
                      <code className="rounded bg-card/80 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        essentials.business_card
                      </code>
                    </div>
                    <div className="relative w-full shrink-0 sm:w-40">
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min={0}
                        placeholder="Fallback"
                        aria-label="Business card fallback rate (RM/box)"
                        aria-invalid={invalidIds.has('essentials.business_card') || undefined}
                        value={draftById.get('essentials.business_card')?.rateText ?? ''}
                        onChange={(e) => updateRateText('essentials.business_card', e.target.value)}
                        className="h-9 bg-background pr-16 text-right text-xs font-bold tabular-nums dark:bg-input/30"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] font-semibold text-muted-foreground">
                        RM/box
                      </span>
                    </div>
                  </div>
                )}

                <LiveCheckBar>
                  {en ? '300 pcs Gloss Art Card 250gsm (2 sides, Matte): ' : '300 keping Gloss Art Card 250gsm (2 muka, Matte): '}
                  <b className="text-foreground">
                    {bcSamplePrice ? money(bcSamplePrice.base / 100) : '—'}
                  </b>
                  {' '}
                  ({en ? `WM + ${bcCfgDraft.markupPct}%, min ${money(bcCfgDraft.minMarkupSen / 100)}` : `WM + ${bcCfgDraft.markupPct}%, min ${money(bcCfgDraft.minMarkupSen / 100)}`})
                  {' · Design: '}
                  <b className="text-foreground">
                    {money(bcCfgDraft.designFeesSen.one / 100)} / {money(bcCfgDraft.designFeesSen.double / 100)}
                  </b>
                </LiveCheckBar>
              </div>
            </div>
          )}

          {/* 6. QUOTE SETTINGS WORKSPACE */}
          {category === 'quote' && (
            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="gap-0 border border-border/80 bg-card p-6 shadow-2xs ring-0">
                <h3 className="mb-3 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                  {en ? 'Quotation Validity' : 'Tempoh Sah Sebut Harga'}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-base font-medium text-foreground">
                  <span>{en ? 'Quotes are valid for' : 'Sebut harga sah selama'}</span>
                  <div className="relative inline-block w-32">
                    <Input
                      type="number"
                      inputMode="numeric"
                      step="1"
                      min={1}
                      aria-label="Quotation validity (days)"
                      aria-invalid={invalidIds.has('quote.validity_days') || undefined}
                      value={draftById.get('quote.validity_days')?.rateText ?? ''}
                      onChange={(e) => updateRateText('quote.validity_days', e.target.value)}
                      className={cn(
                        'h-11 bg-background pr-12 text-center text-lg font-extrabold tabular-nums dark:bg-input/30',
                        changedIds.has('quote.validity_days') && 'border-amber-500 ring-2 ring-amber-500/20',
                      )}
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-muted-foreground">
                      {en ? 'days' : 'hari'}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  {en
                    ? 'Automatically inserted into every WhatsApp message and printed PDF quotation.'
                    : 'Dimasukkan secara automatik dalam setiap mesej WhatsApp dan PDF sebut harga.'}
                </p>
                {advanced && (
                  <div className="mt-3">
                    <code className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      quote.validity_days
                    </code>
                  </div>
                )}
              </Card>

              <div className="rounded-2xl border border-dashed border-border p-6">
                <div className="mb-2 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  {en ? 'Preview on Customer Quote' : 'Pratonton pada Sebut Harga'}
                </div>
                <div className="rounded-xl border border-border/80 bg-card p-4 text-xs leading-relaxed">
                  <div className="font-bold text-foreground">WAN ADVERTISING · Quotation</div>
                  <div className="mt-1 text-muted-foreground">Tarpaulin Banner 6 × 2 ft — RM 30.00</div>
                  <div className="mt-2 font-semibold text-emerald-700 dark:text-emerald-300">
                    {en
                      ? `Validity: This quotation is valid for ${quoteDays} days.`
                      : `Tempoh sah: Sebut harga ini sah selama ${quoteDays} hari.`}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Extra / Custom Rows from Google Sheet (safety net so nothing in Sheet is ever hidden) */}
          {extraRowsForActiveCat.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                {en ? 'Custom Rows in Sheet' : 'Baris Tersuai dalam Sheet'} ({extraRowsForActiveCat.length})
              </h3>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {extraRowsForActiveCat.map((r) => {
                  const id = rowFullKey(r)
                  return <RateCard key={id} {...cardProps(id)} advanced />
                })}
              </div>
            </div>
          )}
        </TabsContent>

        {/* STAFF & LOGINS TAB */}
        <TabsContent value="staff" className="mt-0 space-y-6">
          <LoginHistory url={url} auth={auth} reloadKey={reloadKey} onSessionExpired={lockAdmin} />

          {overrideEntries.length > 0 && (
            <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
              <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 px-5 py-3.5">
                <CardTitle className="text-[15px] font-semibold">
                  {en ? `Local Device Overrides (${overrideEntries.length})` : `Ubah Suai Tempatan (${overrideEntries.length})`}
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-card text-xs"
                  onClick={() => {
                    clearOverrides()
                    toast.success(en ? 'Cleared local device overrides' : 'Ubah suai tempatan dikosongkan')
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  {en ? 'Clear all' : 'Kosongkan'}
                </Button>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 p-4 sm:p-5">
                {overrideEntries.map(([k, v]) => (
                  <Badge key={k} variant="outline" className="gap-1.5 px-2.5 py-1 text-xs">
                    <code>{k}</code>
                    <span className="text-muted-foreground">=</span>
                    <span className="font-semibold">RM {v || '—'}</span>
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Sticky Unsaved Changes Bar */}
      {changedRows.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 py-3 shadow-[0_-6px_24px_rgba(0,0,0,0.12)] backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-brand text-xs font-extrabold text-brand-foreground">
                {changedRows.length}
              </span>
              <span>
                {en
                  ? `unsaved change${changedRows.length === 1 ? '' : 's'}`
                  : 'perubahan belum disimpan'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="h-10 bg-card"
                disabled={saving}
                onClick={() => setDraftRows(buildAdminDraft(originalRows))}
              >
                {en ? 'Discard' : 'Batal'}
              </Button>
              <Button
                className="h-10 px-5 font-bold"
                disabled={saving || invalidIds.size > 0}
                onClick={() => void onSave()}
              >
                {saving
                  ? <><Loader2 className="size-4 animate-spin" /> {en ? 'Saving…' : 'Menyimpan…'}</>
                  : <><Save className="size-4" /> {en ? 'Save to Sheet' : 'Simpan ke Sheet'}</>}
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
