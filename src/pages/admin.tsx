import {
  Briefcase, Clock, Eye, EyeOff, Flag, KeyRound, Layers, Loader2, Lock, LogOut, Plus,
  RefreshCw, RotateCcw, Save, Search, ShieldCheck, Signpost, Sticker, Trash2, TriangleAlert,
  UsersRound, Wallet, X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ComponentType, type FormEvent, type ReactNode } from 'react'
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
  ADMIN_CATALOG, ADMIN_CATALOG_BY_ID, BOARD_MATRIX_MATERIALS, BOARD_MATRIX_THICKNESS, buildAdminDraft,
  catalogItemsFor, diffAdminDraft, findInvalidDraftIds, type AdminCategoryId, type AdminDraftRow,
} from '@/lib/admin-catalog'
import { useI18n } from '@/lib/i18n-context'
import { usePrices } from '@/lib/price-context'
import { PRICES_URL, type Prices } from '@/lib/prices'
import { findBcPrice, resolveBcConfig } from '@/lib/pricing/business-card'
import { inkjetRateOf, resolveInkjetConfig } from '@/lib/pricing/inkjet'
import { currentDevice } from '@/lib/staff'
import { money } from '@/lib/units'
import { cn } from '@/lib/utils'

// shortcut: admin login gate bypassed temporarily; set true to re-lock Admin behind ADMIN_PASSWORD
const REQUIRE_ADMIN_AUTH = false

interface CategoryMeta {
  id: AdminCategoryId
  name: { en: string; ms: string }
  tagline: { en: string; ms: string }
  Icon: ComponentType<{ className?: string }>
  tileActive: string
  iconBg: string
  iconBadge: string
}

const CATEGORY_META: readonly CategoryMeta[] = [
  {
    id: 'inkjet',
    name: { en: 'Inkjet Printing', ms: 'Cetakan Inkjet' },
    tagline: { en: 'Print, Materials, Finishing', ms: 'Cetakan, Bahan, Kemasan' },
    Icon: Flag,
    tileActive: 'border-sky-500 bg-sky-500/10 ring-2 ring-sky-500/20',
    iconBg: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
    iconBadge: 'bg-sky-600 text-white',
  },
  {
    id: 'sticker',
    name: { en: 'Sticker', ms: 'Sticker' },
    tagline: { en: '50" Roll & Short Run', ms: 'Gulungan 50" & Pendek' },
    Icon: Sticker,
    tileActive: 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20',
    iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    iconBadge: 'bg-emerald-600 text-white',
  },
  {
    id: 'board',
    name: { en: 'Board', ms: 'Board' },
    tagline: { en: 'Material × 2–10mm + UV', ms: 'Bahan × 2–10mm + UV' },
    Icon: Layers,
    tileActive: 'border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/20',
    iconBg: 'bg-blue-500/15 text-blue-600 dark:text-blue-300',
    iconBadge: 'bg-blue-600 text-white',
  },
  {
    id: 'signboard',
    name: { en: 'Signboard', ms: 'Signboard' },
    tagline: { en: 'Bases & Lightboard', ms: 'Asas & Lightboard' },
    Icon: Signpost,
    tileActive: 'border-orange-500 bg-orange-500/10 ring-2 ring-orange-500/20',
    iconBg: 'bg-orange-500/15 text-orange-600 dark:text-orange-300',
    iconBadge: 'bg-orange-500 text-white',
  },
  {
    id: 'essentials',
    name: { en: 'Business Essentials', ms: 'Business Essentials' },
    tagline: { en: 'Business Card & 5 Items', ms: 'Kad & 5 Produk Lain' },
    Icon: Briefcase,
    tileActive: 'border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/20',
    iconBg: 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
    iconBadge: 'bg-violet-600 text-white',
  },
  {
    id: 'quote',
    name: { en: 'Quotation', ms: 'Sebut Harga' },
    tagline: { en: 'Validity (Days)', ms: 'Tempoh Sah (Hari)' },
    Icon: Clock,
    tileActive: 'border-slate-500 bg-slate-500/10 ring-2 ring-slate-500/20',
    iconBg: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
    iconBadge: 'bg-slate-600 text-white',
  },
]

const CATEGORY_LABELS: Record<string, string> = {
  inkjet: 'Inkjet Printing',
  banner: 'Banner (Legacy)',
  sticker: 'Sticker',
  board: 'Board',
  signboard: 'Signboard',
  essentials: 'Business Essentials',
  quote: 'Quotation',
}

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

function shortUnit(unit: string): string {
  return unit
    .replace('RM/sqft', '/sf')
    .replace('+RM/sqft', '+RM')
    .replace('RM/pc', '/pc')
    .replace('RM/ft', '/ft')
    .replace('RM/book', '/bk')
    .replace('RM/box', '/box')
}

interface RowCtx {
  lang: 'en' | 'ms'
  draftById: Map<string, AdminDraftRow>
  changedIds: Set<string>
  invalidIds: Set<string>
  advanced: boolean
  deletingId: string | null
  confirmDeleteId: string | null
  onRateChange: (id: string, raw: string) => void
  onNoteChange: (id: string, note: string) => void
  onAskDelete: (id: string | null) => void
  onConfirmDelete: (row: AdminDraftRow) => void
}

function InlineRateInput({
  id,
  ctx,
  unitOverride,
  className,
}: {
  id: string
  ctx: RowCtx
  unitOverride?: string
  className?: string
}) {
  const meta = ADMIN_CATALOG_BY_ID.get(id)
  const row = ctx.draftById.get(id)
  const val = row?.rateText ?? ''
  const edited = ctx.changedIds.has(id)
  const invalid = ctx.invalidIds.has(id)
  const hasDefault = meta?.defaultRate !== undefined
  const unit = unitOverride ?? shortUnit(meta?.unit ?? 'RM')
  const label = meta ? meta.title[ctx.lang] : (row?.label || id)

  return (
    <div className={cn('relative inline-flex w-28 shrink-0 items-center', className)}>
      <Input
        type="number"
        inputMode="decimal"
        step={meta?.step ?? (meta?.integer ? '1' : '0.01')}
        min={0}
        value={val}
        aria-invalid={invalid || undefined}
        aria-label={`${label} (${meta?.unit ?? unit})`}
        placeholder={hasDefault ? String(meta.defaultRate) : 'Manual'}
        onChange={(e) => ctx.onRateChange(id, e.target.value)}
        className={cn(
          'h-9 bg-background pr-10 text-right text-sm font-bold tabular-nums dark:bg-input/30',
          edited && 'border-amber-500 bg-amber-500/[0.08] ring-2 ring-amber-500/20',
          invalid && 'border-destructive ring-2 ring-destructive/20',
        )}
      />
      <span className="pointer-events-none absolute right-2.5 text-[10px] font-semibold text-muted-foreground">
        {unit}
      </span>
    </div>
  )
}

function RateRow({ id, ctx, unitOverride }: { id: string; ctx: RowCtx; unitOverride?: string }) {
  const meta = ADMIN_CATALOG_BY_ID.get(id)
  const row = ctx.draftById.get(id)
  const en = ctx.lang === 'en'
  const title = meta ? meta.title[ctx.lang] : (row?.label || id)
  const desc = meta ? meta.desc[ctx.lang] : ''
  const edited = ctx.changedIds.has(id)
  const confirming = ctx.confirmDeleteId === id

  return (
    <div className="px-4 py-2.5 transition-colors odd:bg-card even:bg-muted/35 hover:bg-muted/60 dark:even:bg-muted/20 dark:hover:bg-muted/35">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold text-foreground">{title}</span>
            {edited && (
              <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                {en ? 'Edited' : 'Diubah'}
              </span>
            )}
            {ctx.advanced && (
              <code className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{id}</code>
            )}
          </div>
          {desc && <p className="text-[11px] text-muted-foreground">{desc}</p>}
        </div>
        <InlineRateInput id={id} ctx={ctx} unitOverride={unitOverride} />
      </div>

      {ctx.advanced && row && (
        <div className="mt-2 flex items-center gap-2 border-t border-border/50 pt-2">
          <Input
            value={row.note}
            onChange={(e) => ctx.onNoteChange(id, e.target.value)}
            placeholder={en ? 'Internal note (optional)' : 'Nota dalaman (pilihan)'}
            aria-label={`Note for ${id}`}
            className="h-8 flex-1 bg-background text-xs dark:bg-input/30"
          />
          {row.inSheet && (
            confirming ? (
              <div className="flex items-center gap-1">
                <Button
                  type="button" size="xs" variant="destructive"
                  disabled={ctx.deletingId === id}
                  onClick={() => ctx.onConfirmDelete(row)}
                >
                  {ctx.deletingId === id ? <Loader2 className="size-3 animate-spin" /> : (en ? 'Delete' : 'Padam')}
                </Button>
                <Button type="button" size="xs" variant="ghost" onClick={() => ctx.onAskDelete(null)}>
                  {en ? 'No' : 'Tidak'}
                </Button>
              </div>
            ) : (
              <Button
                type="button" variant="ghost" size="xs"
                className="h-8 px-2 text-muted-foreground hover:text-destructive"
                onClick={() => ctx.onAskDelete(id)}
                aria-label={`Delete ${id}`}
              >
                <Trash2 className="size-3.5" />
              </Button>
            )
          )}
        </div>
      )}
    </div>
  )
}

function Panel({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string
  subtitle?: string
  footer?: ReactNode
  children: ReactNode
}) {
  return (
    <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 bg-brand px-4 py-3 text-brand-foreground dark:border-white/10">
        <h2 className="text-xs font-extrabold tracking-wider uppercase">{title}</h2>
        {subtitle && <span className="text-[11px] opacity-75">{subtitle}</span>}
      </div>
      {children}
      {footer && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
          <Badge variant="outline" className="border-emerald-500/35 bg-emerald-500/12 px-1.5 py-0 text-[10px] font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
            Live Check
          </Badge>
          <span>{footer}</span>
        </div>
      )}
    </Card>
  )
}

function AutoVal({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded-md bg-muted/70 px-2 py-1 text-xs font-semibold text-muted-foreground tabular-nums">
      {children}
    </span>
  )
}

const ZEBRA_TR = 'border-b border-border/50 last:border-b-0 odd:bg-card even:bg-muted/35 hover:bg-muted/60 dark:even:bg-muted/20 dark:hover:bg-muted/35 transition-colors'
const TH_CLS = 'bg-accent px-3.5 py-2.5 text-[10px] font-extrabold tracking-wider text-accent-foreground uppercase border-b border-brand/50'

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
  const [inkjetSub, setInkjetSub] = useState<'rates' | 'finishing' | 'design' | 'v2'>('rates')
  const [query, setQuery] = useState('')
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
    if (CATEGORY_META.some((c) => c.id === newCalc)) setCategory(newCalc as AdminCategoryId)
    setNewKey('')
    setNewLabel('')
    setNewRate('')
    setNewNote('')
    setAdding(false)
    toast.success(en ? `Added "${id}" — click Save Changes` : `"${id}" ditambah — tekan Simpan`)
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

  const rowCtx: RowCtx = {
    lang,
    draftById,
    changedIds,
    invalidIds,
    advanced,
    deletingId,
    confirmDeleteId,
    onRateChange: updateRateText,
    onNoteChange: (rowId, note) => updateRow(rowId, { note }),
    onAskDelete: setConfirmDeleteId,
    onConfirmDelete: (r) => void onDeleteRow(r),
  }

  const overrideEntries = Object.entries(overrides)

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return ADMIN_CATALOG.filter((item) => {
      if (item.fallbackOnly && !advanced) return false
      return (
        item.id.toLowerCase().includes(q)
        || item.title.en.toLowerCase().includes(q)
        || item.title.ms.toLowerCase().includes(q)
        || item.desc.en.toLowerCase().includes(q)
        || item.desc.ms.toLowerCase().includes(q)
      )
    })
  }, [query, advanced])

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

  // Live draft prices so all preview columns & Live Check strips update as you type
  const draftPrices: Prices = {}
  for (const r of draftRows) {
    const k = rowFullKey(r)
    if (k && r.rateText.trim() !== '' && r.rate !== null) draftPrices[k] = r.rate
  }

  const inkCfg = resolveInkjetConfig(draftPrices)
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

  const inkjetPrintRows = [
    { name: 'Solvent Ink 720 Dpi', sub: en ? 'Outdoor ~3 months' : 'Luar ~3 bulan', lo: 'inkjet.rate.solvent720.lo', hi: 'inkjet.rate.solvent720.hi' },
    { name: 'Solvent Ink 1200 Dpi', sub: en ? 'Outdoor ~6 months' : 'Luar ~6 bulan', lo: 'inkjet.rate.solvent1200.lo', hi: 'inkjet.rate.solvent1200.hi' },
    { name: 'UV Ink 1200 Dpi', sub: en ? 'Indoor / outdoor ~24 months' : 'Dalam / luar ~24 bulan', lo: 'inkjet.rate.uv1200.lo', hi: 'inkjet.rate.uv1200.hi' },
    { name: 'Epson Ink 1440 Dpi', sub: en ? 'High-res indoor ~24 months' : 'Resolusi tinggi ~24 bulan', lo: 'inkjet.rate.epson1440.lo', hi: 'inkjet.rate.epson1440.hi' },
  ] as const

  const inkjetMatRows = [
    { name: 'Tarpaulin 380gsm', id: 'inkjet.mat.tarp380', allowSolvent: true },
    { name: 'Tarpaulin 440gsm', id: 'inkjet.mat.tarp440', allowSolvent: true },
    { name: 'Tarpaulin 510gsm', id: 'inkjet.mat.tarp510', allowSolvent: true },
    { name: 'Tarpaulin Black Back 440gsm', id: 'inkjet.mat.blackback440', allowSolvent: true },
    { name: 'Mesh Vinyl 380gsm', id: 'inkjet.mat.mesh380', allowSolvent: true },
    { name: 'Synthetic Paper 180micron', id: 'inkjet.mat.syn180', allowSolvent: false },
    { name: 'Synthetic Paper 210micron', id: 'inkjet.mat.syn210', allowSolvent: false },
  ] as const

  return (
    <main className="mx-auto max-w-6xl px-4 pt-5 pb-32 sm:px-6 lg:pt-6 lg:pb-24 xl:max-w-[1380px] xl:px-8 2xl:max-w-[1680px]">
      {/* Top Header */}
      <div className="mb-5 flex flex-col gap-3 border-b border-border/60 pb-4 sm:flex-row sm:items-end sm:justify-between">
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
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            {en
              ? 'Edit any number to override the default. Leave blank to keep its built-in default or stay manual.'
              : 'Ubah mana-mana nombor untuk ganti nilai asal. Kosongkan untuk kekalkan nilai asal atau manual.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            className="h-9 px-4 text-xs font-bold sm:h-10 sm:text-sm"
            disabled={saving || changedRows.length === 0 || invalidIds.size > 0}
            onClick={() => void onSave()}
          >
            {saving
              ? <><Loader2 className="size-4 animate-spin" /> {en ? 'Saving…' : 'Menyimpan…'}</>
              : <><Save className="size-4" /> {changedRows.length > 0 ? (en ? `Save (${changedRows.length})` : `Simpan (${changedRows.length})`) : (en ? 'All Saved' : 'Semua Disimpan')}</>}
          </Button>
          <Button variant="outline" className="h-9 bg-card text-xs sm:h-10 sm:text-sm" onClick={() => void reloadSheet()} disabled={busy || saving}>
            <RefreshCw className={cn('size-3.5', busy && 'animate-spin')} />
            {en ? 'Reload' : 'Muat Semula'}
          </Button>
          {hasSheetAuth ? (
            <Button variant="outline" className="h-9 bg-card text-xs text-destructive hover:text-destructive sm:h-10 sm:text-sm" onClick={() => lockAdmin()}>
              <LogOut className="size-3.5" />
              {en ? 'Lock' : 'Kunci'}
            </Button>
          ) : (
            <Button variant="outline" className="h-9 bg-card text-xs sm:h-10 sm:text-sm" onClick={() => setAuthed(false)}>
              <Lock className="size-3.5" />
              {en ? 'Sync Sheet' : 'Sambung Sheet'}
            </Button>
          )}
        </div>
      </div>

      {/* Top Tabs + Search + Advanced Toggle */}
      <Tabs value={topTab} onValueChange={(v) => setTopTab(v as 'prices' | 'staff')} className="space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={en ? 'Search any rate (e.g. eyelet, uv)…' : 'Cari kadar (cth: eyelet, uv)…'}
                  aria-label={en ? 'Search rates' : 'Cari kadar'}
                  className="h-9 bg-card pr-8 pl-8 text-xs dark:bg-input/30"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute inset-y-0 right-2 flex cursor-pointer items-center text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                <Switch checked={advanced} onCheckedChange={setAdvanced} aria-label="Show Sheet keys and notes" />
                <span>{en ? 'Show keys & notes' : 'Tunjuk kunci & nota'}</span>
              </label>

              {advanced && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9 bg-card text-xs"
                  onClick={() => { setNewCalc(category); setAdding((v) => !v) }}
                >
                  <Plus className="size-3.5" />
                  {en ? 'Add Key' : 'Tambah Kunci'}
                </Button>
              )}
            </div>
          )}
        </div>

        {/* PRICE LIST TAB */}
        <TabsContent value="prices" className="mt-0 space-y-5">
          {/* 6 Horizontal Calculator Tiles (kept cleanly on top!) */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORY_META.map((meta) => {
              const active = !query.trim() && category === meta.id
              const st = categoryProgress[meta.id]
              const Icon = meta.Icon
              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => { setCategory(meta.id); setQuery('') }}
                  className={cn(
                    'flex cursor-pointer flex-col gap-1.5 rounded-2xl border p-3 text-left transition-all',
                    active
                      ? meta.tileActive
                      : 'border-border/80 bg-card hover:border-border hover:bg-muted/30',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('grid size-8 place-items-center rounded-lg', active ? meta.iconBadge : meta.iconBg)}>
                      <Icon className="size-4" />
                    </span>
                    <div className="flex items-center gap-1">
                      {st.edited > 0 && (
                        <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-zinc-950">
                          {st.edited}
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                        {st.filled}/{st.total}
                      </span>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold text-foreground sm:text-sm">{meta.name[lang]}</div>
                    <div className="truncate text-[10px] text-muted-foreground">{meta.tagline[lang]}</div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Add Custom Key Form (Advanced Mode) */}
          {adding && advanced && (
            <Card className="gap-0 border border-border/80 bg-card shadow-2xs ring-0">
              <CardHeader className="border-b border-border/60 px-4 py-3">
                <CardTitle className="text-xs font-extrabold uppercase">
                  {en ? 'Add Custom Sheet Key' : 'Tambah Kunci Sheet Tersuai'}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <form onSubmit={onAddRow} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="grid gap-1">
                    <Label className="text-xs text-muted-foreground">Calculator</Label>
                    <Select value={newCalc} onValueChange={setNewCalc}>
                      <SelectTrigger className="h-9 bg-card text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent position="popper">
                        {ADMIN_CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c}>{CATEGORY_LABELS[c] ?? c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor="new-key" className="text-xs text-muted-foreground">Key</Label>
                    <Input id="new-key" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="custom_fee" className="h-9 bg-card text-xs" required />
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor="new-label" className="text-xs text-muted-foreground">Label</Label>
                    <Input id="new-label" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Custom Fee (RM)" className="h-9 bg-card text-xs" />
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor="new-rate" className="text-xs text-muted-foreground">Rate</Label>
                    <Input id="new-rate" type="number" inputMode="decimal" step="0.01" min={0} value={newRate} onChange={(e) => setNewRate(e.target.value)} placeholder="Optional" className="h-9 bg-card text-xs" />
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor="new-note" className="text-xs text-muted-foreground">Note</Label>
                    <Input id="new-note" value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Optional note" className="h-9 bg-card text-xs" />
                  </div>
                  <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-5">
                    <Button type="button" size="sm" variant="ghost" onClick={() => setAdding(false)}>{en ? 'Cancel' : 'Batal'}</Button>
                    <Button type="submit" size="sm" className="font-bold"><Plus className="size-3.5" /> {en ? 'Add to Draft' : 'Tambah'}</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* SEARCH RESULTS MODE */}
          {query.trim() ? (
            <Panel
              title={en ? `Search Results (${searchMatches.length})` : `Keputusan Carian (${searchMatches.length})`}
              subtitle={en ? `Matching "${query.trim()}" across all calculators` : `Padanan "${query.trim()}"`}
            >
              {searchMatches.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                  {en ? 'No matching rates found.' : 'Tiada kadar ditemui.'}
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {searchMatches.map((item) => (
                    <RateRow key={item.id} id={item.id} ctx={rowCtx} />
                  ))}
                </div>
              )}
            </Panel>
          ) : (
            <>
              {/* 1. INKJET PRINTING — Clean 3 Sub-Tabs + Zebra Tables */}
              {category === 'inkjet' && (
                <div className="space-y-4">
                  <div className="inline-flex flex-wrap gap-1 rounded-xl border border-border/80 bg-card p-1">
                    {([
                      { id: 'rates' as const, label: en ? '1. Print & Materials' : '1. Cetakan & Bahan' },
                      { id: 'finishing' as const, label: en ? '2. Finishing & Tripod' : '2. Kemasan & Tripod' },
                      { id: 'design' as const, label: en ? '3. Design & Terms' : '3. Rekaan & Terma' },
                      { id: 'v2' as const, label: en ? '4. Fabric, Magnetic & Sticker' : '4. Kain, Magnet & Stiker' },
                    ]).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setInkjetSub(st.id)}
                        className={cn(
                          'cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors',
                          inkjetSub === st.id
                            ? 'bg-brand text-brand-foreground shadow-2xs'
                            : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                        )}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {inkjetSub === 'rates' && (
                    <div className="space-y-4">
                      <Panel
                        title={en ? 'Base Print Rates (Tarpaulin 340gsm)' : 'Kadar Asas Cetakan (Tarpaulin 340gsm)'}
                        subtitle={en ? 'Agent columns auto-subtract your Agent Discount' : 'Lajur Ejen menolak Diskaun Ejen secara automatik'}
                      >
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[600px] border-collapse text-left">
                            <thead>
                              <tr>
                                <th className={TH_CLS}>{en ? 'Print Type' : 'Jenis Cetakan'}</th>
                                <th className={cn(TH_CLS, 'text-right')}>Retail &lt; 11 sqft</th>
                                <th className={cn(TH_CLS, 'text-right')}>Retail 11+ sqft</th>
                                <th className={cn(TH_CLS, 'text-right')}>Agent &lt; 11 (auto)</th>
                                <th className={cn(TH_CLS, 'text-right')}>Agent 11+ (auto)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {inkjetPrintRows.map((pr) => {
                                const [lo, hi] = inkCfg.base[pr.name]
                                return (
                                  <tr key={pr.name} className={ZEBRA_TR}>
                                    <td className="px-3.5 py-2.5">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="text-sm font-semibold text-foreground">{pr.name}</span>
                                        {advanced && <code className="rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">{pr.lo}</code>}
                                      </div>
                                      <div className="text-[11px] text-muted-foreground">{pr.sub}</div>
                                    </td>
                                    <td className="px-3.5 py-2 text-right"><InlineRateInput id={pr.lo} ctx={rowCtx} /></td>
                                    <td className="px-3.5 py-2 text-right"><InlineRateInput id={pr.hi} ctx={rowCtx} /></td>
                                    <td className="px-3.5 py-2 text-right"><AutoVal>{money(Math.max(0, lo - inkCfg.agentDiscLo))}</AutoVal></td>
                                    <td className="px-3.5 py-2 text-right"><AutoVal>{money(Math.max(0, hi - inkCfg.agentDiscHi))}</AutoVal></td>
                                  </tr>
                                )
                              })}
                              <tr className={ZEBRA_TR}>
                                <td className="px-3.5 py-2.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-sm font-semibold text-foreground">Canvas 400micron (UV)</span>
                                    {advanced && <code className="rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">inkjet.rate.canvas</code>}
                                  </div>
                                  <div className="text-[11px] text-muted-foreground">{en ? 'Flat poster rate' : 'Kadar rata poster kanvas'}</div>
                                </td>
                                <td className="px-3.5 py-2 text-right" colSpan={2}>
                                  <InlineRateInput id="inkjet.rate.canvas" ctx={rowCtx} className="w-32" />
                                </td>
                                <td className="px-3.5 py-2 text-right"><AutoVal>{money(Math.max(0, inkCfg.canvas - inkCfg.agentDiscLo))}</AutoVal></td>
                                <td className="px-3.5 py-2 text-right"><AutoVal>{money(Math.max(0, inkCfg.canvas - inkCfg.agentDiscHi))}</AutoVal></td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </Panel>

                      <Panel
                        title={en ? 'Material Upgrades (+RM/sqft above 340gsm)' : 'Tambahan Bahan (+RM/kps atas 340gsm)'}
                        subtitle={en ? 'Final 11+ sqft Retail rates update live on the right' : 'Kadar akhir Retail 11+ kps dikira automatik'}
                        footer={
                          <>
                            6 × 2 ft Tarpaulin 380gsm (12 sqft): Solvent 720 Retail ={' '}
                            <b className="text-foreground">{inkjetRetail380Hi !== null ? `${money(inkjetRetail380Hi)}/sf (${money(inkjetRetail380Hi * 12)})` : '—'}</b>
                            {' · Agent = '}
                            <b className="text-foreground">{inkjetAgent380Hi !== null ? `${money(inkjetAgent380Hi)}/sf` : '—'}</b>
                            {' · UV 1200 = '}
                            <b className="text-foreground">{inkjetUv380Hi !== null ? `${money(inkjetUv380Hi)}/sf (${money(inkjetUv380Hi * 12)})` : '—'}</b>
                          </>
                        }
                      >
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[540px] border-collapse text-left">
                            <thead>
                              <tr>
                                <th className={TH_CLS}>{en ? 'Material' : 'Bahan'}</th>
                                <th className={cn(TH_CLS, 'text-right')}>{en ? 'Upgrade (+RM/sf)' : 'Tambahan (+RM/sf)'}</th>
                                <th className={cn(TH_CLS, 'text-right')}>Solvent 720 (11+)</th>
                                <th className={cn(TH_CLS, 'text-right')}>UV 1200 (11+)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {inkjetMatRows.map((m) => {
                                const meta = ADMIN_CATALOG_BY_ID.get(m.id)
                                const solRate = m.allowSolvent
                                  ? inkjetRateOf('Retail', 'Solvent Ink 720 Dpi', m.name, 12, draftPrices)
                                  : null
                                const uvRate = inkjetRateOf('Retail', 'UV Ink 1200 Dpi', m.name, 12, draftPrices)
                                return (
                                  <tr key={m.id} className={ZEBRA_TR}>
                                    <td className="px-3.5 py-2.5">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="text-sm font-semibold text-foreground">{meta?.title[lang] ?? m.name}</span>
                                        {advanced && <code className="rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">{m.id}</code>}
                                      </div>
                                      {meta?.desc[lang] && <div className="text-[11px] text-muted-foreground">{meta.desc[lang]}</div>}
                                    </td>
                                    <td className="px-3.5 py-2 text-right"><InlineRateInput id={m.id} ctx={rowCtx} /></td>
                                    <td className="px-3.5 py-2 text-right"><AutoVal>{solRate !== null ? money(solRate) : 'N/A'}</AutoVal></td>
                                    <td className="px-3.5 py-2 text-right"><AutoVal>{uvRate !== null ? money(uvRate) : '—'}</AutoVal></td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      </Panel>
                    </div>
                  )}

                  {inkjetSub === 'finishing' && (
                    <div className="grid gap-4 lg:grid-cols-2">
                      <Panel
                        title={en ? 'Eyelets, String & Borders' : 'Eyelet, Tali & Sempadan'}
                        subtitle={en ? 'Per piece / ft / sqft' : 'Per unit / kaki / kps'}
                      >
                        <div className="divide-y divide-border/50">
                          <RateRow id="inkjet.finish.eyelet" ctx={rowCtx} />
                          <RateRow id="inkjet.finish.string_ft" ctx={rowCtx} />
                          <RateRow id="inkjet.finish.nail_wire" ctx={rowCtx} />
                          <RateRow id="inkjet.finish.blank_std" ctx={rowCtx} />
                          <RateRow id="inkjet.finish.blank_light" ctx={rowCtx} />
                        </div>
                      </Panel>

                      <Panel
                        title={en ? 'Rods & Tripod Stand' : 'Kayu, Paip PVC & Tripod'}
                        subtitle={en ? 'Retail vs Agent side by side' : 'Retail dan Ejen bersebelahan'}
                      >
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left">
                            <thead>
                              <tr>
                                <th className={TH_CLS}>{en ? 'Item' : 'Item'}</th>
                                <th className={cn(TH_CLS, 'text-right')}>Retail</th>
                                <th className={cn(TH_CLS, 'text-right')}>Agent</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className={ZEBRA_TR}>
                                <td className="px-3.5 py-2.5">
                                  <div className="text-sm font-semibold">{en ? 'Wood Rod' : 'Kayu Bunting'}</div>
                                  <div className="text-[11px] text-muted-foreground">{en ? 'Per foot (min 2ft)' : 'Setiap kaki (min 2 kaki)'}</div>
                                </td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.finish.wood_ft.retail" ctx={rowCtx} /></td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.finish.wood_ft.agent" ctx={rowCtx} /></td>
                              </tr>
                              <tr className={ZEBRA_TR}>
                                <td className="px-3.5 py-2.5">
                                  <div className="text-sm font-semibold">{en ? 'PVC Pipe' : 'Paip PVC'}</div>
                                  <div className="text-[11px] text-muted-foreground">{en ? 'Per foot (min 2ft)' : 'Setiap kaki (min 2 kaki)'}</div>
                                </td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.finish.pipe.retail" ctx={rowCtx} /></td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.finish.pipe.agent" ctx={rowCtx} /></td>
                              </tr>
                              <tr className={ZEBRA_TR}>
                                <td className="px-3.5 py-2.5">
                                  <div className="text-sm font-semibold">Tripod (1–3 pcs)</div>
                                  <div className="text-[11px] text-muted-foreground">{en ? 'Standard bunting stand' : 'Kadar biasa'}</div>
                                </td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.tripod.retail" ctx={rowCtx} /></td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.tripod.agent" ctx={rowCtx} /></td>
                              </tr>
                              <tr className={ZEBRA_TR}>
                                <td className="px-3.5 py-2.5">
                                  <div className="text-sm font-semibold">Tripod (4+ pcs)</div>
                                  <div className="text-[11px] text-muted-foreground">{en ? 'Retail bulk rate' : 'Kadar borong Retail'}</div>
                                </td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.tripod.retail_bulk" ctx={rowCtx} /></td>
                                <td className="px-3.5 py-2 text-right"><AutoVal>{money(inkCfg.tripodAgent)}</AutoVal></td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </Panel>
                    </div>
                  )}

                  {inkjetSub === 'design' && (
                    <div className="grid gap-4 lg:grid-cols-2">
                      <Panel
                        title={en ? 'Design Service Tiers' : 'Kadar Servis Rekaan'}
                        subtitle={en ? 'Flat RM per order' : 'RM tetap setiap tempahan'}
                      >
                        <div className="divide-y divide-border/50">
                          <RateRow id="inkjet.design.w1" ctx={rowCtx} />
                          <RateRow id="inkjet.design.w4" ctx={rowCtx} />
                          <RateRow id="inkjet.design.ws" ctx={rowCtx} />
                          <RateRow id="inkjet.design.wl" ctx={rowCtx} />
                          <RateRow id="inkjet.design.fd" ctx={rowCtx} />
                          <RateRow id="inkjet.design.dx" ctx={rowCtx} />
                        </div>
                      </Panel>

                      <Panel
                        title={en ? 'Agent Discount & LO / PO Terms' : 'Diskaun Ejen & Terma LO / PO'}
                        subtitle={en ? 'Applied automatically across Inkjet' : 'Digunakan secara automatik'}
                      >
                        <div className="divide-y divide-border/50">
                          <RateRow id="inkjet.agent_disc.lo" ctx={rowCtx} />
                          <RateRow id="inkjet.agent_disc.hi" ctx={rowCtx} />
                          <RateRow id="inkjet.lopo_pct" ctx={rowCtx} />
                        </div>
                      </Panel>
                    </div>
                  )}

                  {inkjetSub === 'v2' && (
                    <div className="space-y-4">
                      <div className="grid gap-4 lg:grid-cols-2">
                        <Panel
                          title={en ? 'Fabric Rates (Pongee / Polymesh / Trafela)' : 'Kadar Kain (Pongee / Polymesh / Trafela)'}
                          subtitle={en ? 'Same rate for Retail & Agent' : 'Kadar sama untuk Retail & Ejen'}
                        >
                          <div className="divide-y divide-border/50">
                            <RateRow id="inkjet.fabric.cut" ctx={rowCtx} />
                            <RateRow id="inkjet.fabric.sewn" ctx={rowCtx} />
                          </div>
                        </Panel>

                        <Panel
                          title={en ? 'Magnetic Sheet 0.8mm' : 'Kepingan Magnet 0.8mm'}
                          subtitle={en ? 'Auto-rounded to nearest 5 sen' : 'Dibundar automatik kepada 5 sen'}
                          footer={
                            <>
                              Magnet only: Retail ={' '}
                              <b className="text-foreground">
                                {money(Math.round(inkCfg.magneticCost * inkCfg.magneticRetailMult * 20) / 20)}/sf
                              </b>
                              {' · Agent = '}
                              <b className="text-foreground">
                                {money(Math.round(inkCfg.magneticCost * inkCfg.magneticAgentMult * 20) / 20)}/sf
                              </b>
                            </>
                          }
                        >
                          <div className="divide-y divide-border/50">
                            <RateRow id="inkjet.magnetic.cost" ctx={rowCtx} />
                            <RateRow id="inkjet.magnetic.retail_mult" ctx={rowCtx} />
                            <RateRow id="inkjet.magnetic.agent_mult" ctx={rowCtx} />
                          </div>
                        </Panel>
                      </div>

                      <Panel
                        title={en ? 'Sticker Suite Markups (Supplier Cost Multipliers)' : 'Gandaan Suite Stiker (Faktor Kos Pembekal)'}
                        subtitle={en ? 'Controls Retail & Agent margins while keeping supplier tables intact' : 'Mengawal margin Retail & Ejen atas jadual kos pembekal'}
                      >
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[520px] border-collapse text-left">
                            <thead>
                              <tr>
                                <th className={TH_CLS}>{en ? 'Sticker Family' : 'Kumpulan Stiker'}</th>
                                <th className={cn(TH_CLS, 'text-right')}>Retail (×)</th>
                                <th className={cn(TH_CLS, 'text-right')}>Agent (×)</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className={ZEBRA_TR}>
                                <td className="px-3.5 py-2.5">
                                  <div className="text-sm font-semibold">Standard Mirrorkote (13×19″)</div>
                                  <div className="text-[11px] text-muted-foreground">{en ? 'Base RM 5.00 + lam/die-cut × multiplier' : 'Asas RM 5.00 + lam/die-cut × gandaan'}</div>
                                </td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.sticker.mk_retail_mult" ctx={rowCtx} /></td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.sticker.mk_agent_mult" ctx={rowCtx} /></td>
                              </tr>
                              <tr className={ZEBRA_TR}>
                                <td className="px-3.5 py-2.5">
                                  <div className="text-sm font-semibold">Digital UV &amp; Inkjet Label</div>
                                  <div className="text-[11px] text-muted-foreground">{en ? 'A4 & large label sheet multiplier' : 'Gandaan helaian label A4 & besar'}</div>
                                </td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.sticker.uv_retail_mult" ctx={rowCtx} /></td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.sticker.uv_agent_mult" ctx={rowCtx} /></td>
                              </tr>
                              <tr className={ZEBRA_TR}>
                                <td className="px-3.5 py-2.5">
                                  <div className="text-sm font-semibold">Floor / Vehicle / Roadtax Sheets</div>
                                  <div className="text-[11px] text-muted-foreground">{en ? 'Rounded to nearest 5 sen per sqft' : 'Dibundar 5 sen setiap kps'}</div>
                                </td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.sticker.sheet_retail_mult" ctx={rowCtx} /></td>
                                <td className="px-3.5 py-2 text-right"><InlineRateInput id="inkjet.sticker.sheet_agent_mult" ctx={rowCtx} /></td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </Panel>
                    </div>
                  )}

                  {advanced && (
                    <Panel title={en ? 'Legacy Banner Keys (Reference Only)' : 'Kunci Banner Lama (Rujukan)'}>
                      <div className="divide-y divide-border/50">
                        <RateRow id="banner.tarpaulin" ctx={rowCtx} />
                        <RateRow id="banner.bunting" ctx={rowCtx} />
                        <RateRow id="banner.mesh" ctx={rowCtx} />
                        <RateRow id="banner.finish.eyelet" ctx={rowCtx} />
                        <RateRow id="banner.finish.rope" ctx={rowCtx} />
                        <RateRow id="banner.finish.pole_pocket" ctx={rowCtx} />
                        <RateRow id="banner.minimum" ctx={rowCtx} />
                      </div>
                    </Panel>
                  )}
                </div>
              )}

              {/* 2. STICKER — Clean 2-Column Zebra Row Panels */}
              {category === 'sticker' && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <Panel
                    title={en ? 'Sticker Materials' : 'Bahan Sticker'}
                    subtitle={en ? '50" roll · RM / sqft' : 'Gulungan 50" · RM / kps'}
                  >
                    <div className="divide-y divide-border/50">
                      <RateRow id="sticker.white" ctx={rowCtx} />
                      <RateRow id="sticker.transparent" ctx={rowCtx} />
                      <RateRow id="sticker.mirror" ctx={rowCtx} />
                      <RateRow id="sticker.vinyl" ctx={rowCtx} />
                    </div>
                  </Panel>

                  <Panel
                    title={en ? 'Short-Run Rule & Minimum' : 'Peraturan Larian Pendek & Minimum'}
                    subtitle={en ? 'White Sticker cutoff' : 'Had White Sticker'}
                    footer={
                      stickerShort !== null && stickerStd !== null ? (
                        <>
                          {en ? 'Roll ≤ ' : 'Gulungan ≤ '}<b className="text-foreground">{stickerCutoff}″</b> →{' '}
                          <b className="text-foreground">{money(stickerShort)}/sf</b> · &gt;{' '}
                          <b className="text-foreground">{stickerCutoff}″</b> →{' '}
                          <b className="text-foreground">{money(stickerStd)}/sf</b>
                        </>
                      ) : (
                        en ? 'Fill in White Sticker & Short Run rates to preview.' : 'Isi kadar White Sticker & Larian Pendek.'
                      )
                    }
                  >
                    <div className="divide-y divide-border/50">
                      <RateRow id="sticker.short_run_max_in" ctx={rowCtx} unitOverride="in" />
                      <RateRow id="sticker.white_short" ctx={rowCtx} />
                      <RateRow id="sticker.minimum" ctx={rowCtx} />
                    </div>
                  </Panel>
                </div>
              )}

              {/* 3. BOARD — UV Panel + Zebra Material × Thickness Matrix */}
              {category === 'board' && (
                <div className="space-y-4">
                  <Panel
                    title={en ? 'UV Printed Sticker Add-on' : 'Tambahan UV Printed Sticker'}
                    subtitle={en ? 'Added on top of board rate when UV finish is chosen' : 'Ditambah atas kadar board bila kemasan UV dipilih'}
                  >
                    <RateRow id="board.uv" ctx={rowCtx} />
                  </Panel>

                  <Panel
                    title={en ? 'Board Rate Grid — Material × Thickness (RM / sqft)' : 'Jadual Harga Board — Bahan × Ketebalan (RM / kps)'}
                    subtitle={en ? 'Leave blank for manual entry' : 'Kosongkan untuk manual'}
                    footer={
                      boardSample !== null ? (
                        <>
                          <b className="text-foreground">3 × 2 ft Acrylic 3mm</b> (6 sqft){boardUv ? ' + UV' : ''} ={' '}
                          <b className="text-foreground">{money(boardSample)}</b>
                        </>
                      ) : (
                        en ? 'Enter Acrylic 3mm rate to preview a 3 × 2 ft board.' : 'Isi kadar Acrylic 3mm untuk pratonton.'
                      )
                    }
                  >
                    {/* Desktop Zebra Matrix */}
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full min-w-[740px] border-collapse text-left">
                        <thead>
                          <tr>
                            <th className={cn(TH_CLS, 'w-36')}>{en ? 'Material' : 'Bahan'}</th>
                            {BOARD_MATRIX_THICKNESS.map((mm) => (
                              <th key={mm} className={cn(TH_CLS, 'text-center')}>{mm}mm</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {BOARD_MATRIX_MATERIALS.map((m) => (
                            <tr key={m.key} className={ZEBRA_TR}>
                              <td className="px-3.5 py-2.5">
                                <div className="text-sm font-semibold text-foreground">{m.name}</div>
                                {advanced && <code className="text-[10px] text-muted-foreground">board.{m.key}.*</code>}
                              </td>
                              {BOARD_MATRIX_THICKNESS.map((mm) => {
                                const id = `board.${m.key}.${mm}`
                                const row = draftById.get(id)
                                const val = row?.rateText ?? ''
                                const edited = changedIds.has(id)
                                const invalid = invalidIds.has(id)
                                return (
                                  <td key={mm} className="px-1.5 py-2 text-center">
                                    <Input
                                      type="number"
                                      inputMode="decimal"
                                      step="0.01"
                                      min={0}
                                      placeholder="—"
                                      aria-label={`${m.name} ${mm}mm (RM/sqft)`}
                                      aria-invalid={invalid || undefined}
                                      value={val}
                                      onChange={(e) => updateRateText(id, e.target.value)}
                                      className={cn(
                                        'h-9 w-full bg-background px-1.5 text-center text-xs font-bold tabular-nums dark:bg-input/30',
                                        edited && 'border-amber-500 bg-amber-500/[0.08] ring-2 ring-amber-500/20',
                                        invalid && 'border-destructive ring-2 ring-destructive/20',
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

                    {/* Mobile Compact Matrix */}
                    <div className="divide-y divide-border/50 md:hidden">
                      {BOARD_MATRIX_MATERIALS.map((m) => (
                        <div key={m.key} className="p-3.5 odd:bg-card even:bg-muted/30">
                          <div className="mb-2 text-sm font-bold text-foreground">{m.name}</div>
                          <div className="grid grid-cols-3 gap-2">
                            {BOARD_MATRIX_THICKNESS.map((mm) => {
                              const id = `board.${m.key}.${mm}`
                              const row = draftById.get(id)
                              const edited = changedIds.has(id)
                              return (
                                <div key={mm} className="grid gap-1">
                                  <Label className="text-[10px] font-bold text-muted-foreground">{mm}mm</Label>
                                  <Input
                                    type="number"
                                    inputMode="decimal"
                                    step="0.01"
                                    min={0}
                                    placeholder="—"
                                    value={row?.rateText ?? ''}
                                    onChange={(e) => updateRateText(id, e.target.value)}
                                    className={cn(
                                      'h-9 bg-background text-center text-xs font-bold tabular-nums',
                                      edited && 'border-amber-500 bg-amber-500/[0.08]',
                                    )}
                                  />
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Panel>
                </div>
              )}

              {/* 4. SIGNBOARD — Clean 2-Column Zebra Row Panels */}
              {category === 'signboard' && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <Panel
                    title={en ? 'Standard Signboard Bases' : 'Bahan Asas Signboard'}
                    subtitle="RM / sqft"
                  >
                    <div className="divide-y divide-border/50">
                      <RateRow id="signboard.base.acp" ctx={rowCtx} />
                      <RateRow id="signboard.base.metal" ctx={rowCtx} />
                      <RateRow id="signboard.base.acrylic" ctx={rowCtx} />
                      <RateRow id="signboard.base.pvc" ctx={rowCtx} />
                      <RateRow id="signboard.base.tarpaulin" ctx={rowCtx} />
                      <RateRow id="signboard.base.polycarbonate" ctx={rowCtx} />
                    </div>
                  </Panel>

                  <Panel
                    title={en ? 'Lightboard & Minimum Charge' : 'Lightboard & Caj Minimum'}
                    subtitle={en ? 'Lightbox & floor price' : 'Lightbox & harga lantai'}
                    footer={
                      signPkg !== null ? (
                        <>
                          <b className="text-foreground">10 × 3 ft Lightboard UV</b> (30 sqft) ={' '}
                          <b className="text-foreground">{money(30 * signPkg)}</b>
                        </>
                      ) : (
                        en ? 'Enter Lightboard UV Package rate to preview 10 × 3 ft.' : 'Isi kadar Pakej Lightboard UV untuk pratonton.'
                      )
                    }
                  >
                    <div className="divide-y divide-border/50">
                      <RateRow id="signboard.base.poly_lightbox" ctx={rowCtx} />
                      <RateRow id="signboard.lightbox_uv_package" ctx={rowCtx} />
                      <RateRow id="signboard.minimum" ctx={rowCtx} />
                    </div>
                  </Panel>
                </div>
              )}

              {/* 5. BUSINESS ESSENTIALS — Business Card (v95) + 5 Print Items */}
              {category === 'essentials' && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <Panel
                    title={en ? 'Business Card (v95) — Margin & Design' : 'Business Card (v95) — Margin & Rekaan'}
                    subtitle={en ? 'Applies across all WM supplier tables' : 'Untuk semua jadual kos pembekal WM'}
                    footer={
                      <>
                        300 pcs Gloss 250gsm Matte ={' '}
                        <b className="text-foreground">{bcSamplePrice ? money(bcSamplePrice.base / 100) : '—'}</b>
                        {' '}(WM + {bcCfgDraft.markupPct}%, min {money(bcCfgDraft.minMarkupSen / 100)})
                      </>
                    }
                  >
                    <div className="divide-y divide-border/50">
                      <RateRow id="essentials.bc_markup_pct" ctx={rowCtx} />
                      <RateRow id="essentials.bc_min_markup" ctx={rowCtx} />
                      <RateRow id="essentials.bc_design_1" ctx={rowCtx} />
                      <RateRow id="essentials.bc_design_2" ctx={rowCtx} />
                      {advanced && <RateRow id="essentials.business_card" ctx={rowCtx} />}
                    </div>
                  </Panel>

                  <Panel
                    title={en ? 'Other Business Essentials' : 'Produk Business Essentials Lain'}
                    subtitle={en ? 'Unit rates & minimum' : 'Kadar unit & minimum'}
                  >
                    <div className="divide-y divide-border/50">
                      <RateRow id="essentials.arch_file" ctx={rowCtx} />
                      <RateRow id="essentials.bill_book" ctx={rowCtx} />
                      <RateRow id="essentials.envelope" ctx={rowCtx} />
                      <RateRow id="essentials.folder" ctx={rowCtx} />
                      <RateRow id="essentials.hardcover_menu" ctx={rowCtx} />
                      <RateRow id="essentials.minimum" ctx={rowCtx} />
                    </div>
                  </Panel>
                </div>
              )}

              {/* 6. QUOTATION — Compact Validity + Preview */}
              {category === 'quote' && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <Panel
                    title={en ? 'Quotation Validity' : 'Tempoh Sah Sebut Harga'}
                    subtitle={en ? 'Shown on WhatsApp & PDF quotes' : 'Dipaparkan dalam WhatsApp & PDF'}
                  >
                    <RateRow id="quote.validity_days" ctx={rowCtx} unitOverride={en ? 'days' : 'hari'} />
                  </Panel>

                  <Panel title={en ? 'Preview on Customer Quote' : 'Pratonton pada Sebut Harga'}>
                    <div className="p-4 text-xs leading-relaxed">
                      <div className="font-bold text-foreground">WAN ADVERTISING · Quotation</div>
                      <div className="mt-1 text-muted-foreground">Tarpaulin Banner 6 × 2 ft — RM 30.00</div>
                      <div className="mt-2 font-semibold text-emerald-700 dark:text-emerald-300">
                        {en
                          ? `Validity: This quotation is valid for ${quoteDays} days.`
                          : `Tempoh sah: Sebut harga ini sah selama ${quoteDays} hari.`}
                      </div>
                    </div>
                  </Panel>
                </div>
              )}

              {/* Extra / Custom Rows from Google Sheet */}
              {extraRowsForActiveCat.length > 0 && (
                <Panel title={`${en ? 'Custom Rows in Sheet' : 'Baris Tersuai dalam Sheet'} (${extraRowsForActiveCat.length})`}>
                  <div className="divide-y divide-border/50">
                    {extraRowsForActiveCat.map((r) => {
                      const id = rowFullKey(r)
                      return <RateRow key={id} id={id} ctx={{ ...rowCtx, advanced: true }} />
                    })}
                  </div>
                </Panel>
              )}
            </>
          )}
        </TabsContent>

        {/* STAFF & LOGINS TAB */}
        <TabsContent value="staff" className="mt-0 space-y-5">
          {!hasSheetAuth ? (
            <Panel
              title={en ? 'Staff Logins & Active Devices' : 'Log Masuk Staf & Peranti Aktif'}
              subtitle={en ? 'Protected by Google Apps Script' : 'Dilindungi Google Apps Script'}
            >
              <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
                <p className="max-w-md text-xs text-muted-foreground">
                  {en
                    ? 'Sign in with your Admin password via Sync Sheet to inspect active staff sessions, revoke devices, or view login history.'
                    : 'Log masuk dengan kata laluan Admin melalui Sambung Sheet untuk lihat peranti staf aktif dan sejarah log masuk.'}
                </p>
                <Button variant="outline" size="sm" className="bg-card" onClick={() => setAuthed(false)}>
                  <Lock className="size-3.5" />
                  {en ? 'Sync Google Sheet' : 'Sambung Google Sheet'}
                </Button>
              </div>
            </Panel>
          ) : (
            <LoginHistory url={url} auth={auth} reloadKey={reloadKey} onSessionExpired={lockAdmin} />
          )}

          {overrideEntries.length > 0 && (
            <Panel
              title={en ? `Local Device Overrides (${overrideEntries.length})` : `Ubah Suai Tempatan (${overrideEntries.length})`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex flex-wrap gap-2">
                  {overrideEntries.map(([k, v]) => (
                    <Badge key={k} variant="outline" className="gap-1.5 px-2.5 py-1 text-xs">
                      <code>{k}</code>
                      <span className="text-muted-foreground">=</span>
                      <span className="font-semibold">RM {v || '—'}</span>
                    </Badge>
                  ))}
                </div>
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
              </div>
            </Panel>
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
                className="h-9 bg-card text-xs sm:h-10 sm:text-sm"
                disabled={saving}
                onClick={() => setDraftRows(buildAdminDraft(originalRows))}
              >
                {en ? 'Discard' : 'Batal'}
              </Button>
              <Button
                className="h-9 px-4 text-xs font-bold sm:h-10 sm:px-5 sm:text-sm"
                disabled={saving || invalidIds.size > 0}
                onClick={() => void onSave()}
              >
                {saving
                  ? <><Loader2 className="size-4 animate-spin" /> {en ? 'Saving…' : 'Menyimpan…'}</>
                  : <><Save className="size-4" /> {hasSheetAuth ? (en ? 'Save to Sheet' : 'Simpan ke Sheet') : (en ? 'Save Changes' : 'Simpan')}</>}
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
