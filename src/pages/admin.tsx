import {
  Eye, EyeOff, KeyRound, Loader2, Lock, LogOut, Plus, RefreshCw, RotateCcw, Save, Search, ShieldCheck, Trash2, TriangleAlert,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  ADMIN_CATEGORIES, adminDeleteRow, adminLogin, adminSaveRows, diffRows, loadAdminSession, parseRateInput, rowFullKey,
  saveAdminSession, type AdminRow,
} from '@/lib/admin'
import { usePrices } from '@/lib/price-context'
import { PRICES_URL } from '@/lib/prices'
import { cn } from '@/lib/utils'

interface DraftRow extends AdminRow {
  rateText: string
}

const toDraft = (rows: AdminRow[]): DraftRow[] =>
  rows.map((r) => ({ ...r, rateText: r.rate === null ? '' : String(r.rate) }))

const fromDraft = (rows: DraftRow[]): AdminRow[] =>
  rows.map(({ calculator, key, label, rate, note }) => ({ calculator, key, label, rate, note }))

const CATEGORY_LABELS: Record<string, string> = {
  all: 'All',
  banner: 'Banner',
  sticker: 'Sticker',
  board: 'Board',
  signboard: 'Signboard',
  quote: 'Quote',
}

export default function AdminPage() {
  const { applyPrices, overrides, clearOverrides } = usePrices()
  const savedSession = useMemo(() => loadAdminSession(), [])

  const [url, setUrl] = useState(savedSession?.url || PRICES_URL)
  const [showCustomUrl, setShowCustomUrl] = useState(!PRICES_URL)
  const [password, setPassword] = useState(savedSession?.password || '')
  const [showPassword, setShowPassword] = useState(false)

  const [authed, setAuthed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  const [originalRows, setOriginalRows] = useState<AdminRow[]>([])
  const [draftRows, setDraftRows] = useState<DraftRow[]>([])
  const [category, setCategory] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Add-rate form state
  const [adding, setAdding] = useState(false)
  const [newCalc, setNewCalc] = useState<string>('board')
  const [newKey, setNewKey] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [newRate, setNewRate] = useState('')
  const [newNote, setNewNote] = useState('')

  const unlock = useCallback(async (endpoint: string, pw: string, silent = false) => {
    setBusy(true)
    setAuthError(null)
    const res = await adminLogin(endpoint, pw)
    setBusy(false)
    if (!res.ok) {
      if (silent) {
        saveAdminSession(null)
        setPassword('')
      } else {
        setAuthError(res.error ?? 'Failed to unlock admin.')
      }
      return false
    }
    const rows = res.rows ?? []
    setOriginalRows(rows)
    setDraftRows(toDraft(rows))
    setAuthed(true)
    saveAdminSession({ url: endpoint.trim(), password: pw })
    if (res.prices) applyPrices(res.prices, res.updatedAt)
    return true
  }, [applyPrices])

  // Auto-resume active tab session if present
  useEffect(() => {
    if (!savedSession?.url || !savedSession?.password) return
    let cancelled = false
    adminLogin(savedSession.url, savedSession.password).then((res) => {
      if (cancelled) return
      if (!res.ok) {
        saveAdminSession(null)
        setPassword('')
        return
      }
      const rows = res.rows ?? []
      setOriginalRows(rows)
      setDraftRows(toDraft(rows))
      setAuthed(true)
      if (res.prices) applyPrices(res.prices, res.updatedAt)
    })
    return () => { cancelled = true }
  }, [savedSession, applyPrices])

  const onLoginSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!password.trim()) {
      setAuthError('Enter the admin password.')
      return
    }
    const ok = await unlock(url, password, false)
    if (ok) toast.success('Admin unlocked')
  }

  const lockAdmin = () => {
    saveAdminSession(null)
    setAuthed(false)
    setPassword('')
    setOriginalRows([])
    setDraftRows([])
    setAdding(false)
    setConfirmDeleteId(null)
    toast.success('Admin locked')
  }

  const reloadSheet = async () => {
    const ok = await unlock(url, password, false)
    if (ok) toast.success('Reloaded latest rates from Google Sheet')
  }

  const updateRow = (id: string, patch: Partial<DraftRow>) => {
    setDraftRows((prev) => prev.map((r) => (rowFullKey(r) === id ? { ...r, ...patch } : r)))
  }

  const updateRateText = (id: string, raw: string) => {
    const parsed = parseRateInput(raw)
    updateRow(id, { rateText: raw, rate: parsed.valid ? parsed.value : null })
  }

  const invalidIds = useMemo(() => {
    const set = new Set<string>()
    for (const r of draftRows) {
      if (!parseRateInput(r.rateText).valid) set.add(rowFullKey(r))
    }
    return set
  }, [draftRows])

  const changedRows = useMemo(
    () => diffRows(originalRows, fromDraft(draftRows)),
    [originalRows, draftRows],
  )
  const changedIds = useMemo(() => new Set(changedRows.map(rowFullKey)), [changedRows])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: draftRows.length }
    for (const r of draftRows) {
      const c = r.calculator || 'other'
      counts[c] = (counts[c] ?? 0) + 1
    }
    return counts
  }, [draftRows])

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return draftRows.filter((r) => {
      if (category !== 'all' && r.calculator !== category) return false
      if (!q) return true
      return (
        rowFullKey(r).toLowerCase().includes(q)
        || r.label.toLowerCase().includes(q)
        || r.note.toLowerCase().includes(q)
      )
    })
  }, [draftRows, category, search])

  const onSave = async () => {
    if (invalidIds.size > 0) {
      toast.error('Fix invalid rate values before saving')
      return
    }
    if (changedRows.length === 0) return
    setSaving(true)
    const res = await adminSaveRows(url, password, changedRows)
    setSaving(false)
    if (!res.ok) {
      toast.error(res.error ?? 'Failed to save rates')
      return
    }
    const rows = res.rows ?? fromDraft(draftRows)
    setOriginalRows(rows)
    setDraftRows(toDraft(rows))
    if (res.prices) applyPrices(res.prices, res.updatedAt)
    toast.success(`Saved ${changedRows.length} rate${changedRows.length === 1 ? '' : 's'} to Google Sheet`)
  }

  const onAddRow = (e: FormEvent) => {
    e.preventDefault()
    const cleanKey = newKey.trim().replace(/\s+/g, '_')
    if (!cleanKey) {
      toast.error('Enter a rate key')
      return
    }
    const parsed = parseRateInput(newRate)
    if (!parsed.valid) {
      toast.error('Enter a valid non-negative rate or leave blank')
      return
    }
    const candidate: DraftRow = {
      calculator: newCalc,
      key: cleanKey,
      label: newLabel.trim() || cleanKey,
      rate: parsed.value,
      rateText: newRate.trim(),
      note: newNote.trim(),
    }
    const id = rowFullKey(candidate)
    if (draftRows.some((r) => rowFullKey(r) === id)) {
      toast.error(`Key "${id}" already exists`)
      return
    }
    setDraftRows((prev) => [...prev, candidate])
    setCategory('all')
    setNewKey('')
    setNewLabel('')
    setNewRate('')
    setNewNote('')
    setAdding(false)
    toast.success(`Added "${id}" — click Save to write to Google Sheet`)
  }

  const onDeleteRow = async (row: DraftRow) => {
    const id = rowFullKey(row)
    const existsInSheet = originalRows.some((r) => rowFullKey(r) === id)
    if (!existsInSheet) {
      setDraftRows((prev) => prev.filter((r) => rowFullKey(r) !== id))
      setConfirmDeleteId(null)
      toast.success(`Removed unsaved row "${id}"`)
      return
    }
    setDeletingId(id)
    const res = await adminDeleteRow(url, password, row.calculator, row.key)
    setDeletingId(null)
    setConfirmDeleteId(null)
    if (!res.ok) {
      toast.error(res.error ?? 'Failed to delete row')
      return
    }
    const rows = res.rows ?? originalRows.filter((r) => rowFullKey(r) !== id)
    setOriginalRows(rows)
    setDraftRows(toDraft(rows))
    if (res.prices) applyPrices(res.prices, res.updatedAt)
    toast.success(`Deleted "${id}" from Google Sheet`)
  }

  const overrideEntries = Object.entries(overrides)

  if (!authed) {
    return (
      <main className="mx-auto max-w-md px-4 pt-10 pb-16 sm:pt-16">
        <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-sm ring-0">
          <CardHeader className="border-b border-border/60 px-6 py-5 text-center">
            <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-cream text-cream-foreground ring-1 ring-brand/40 dark:ring-brand/25">
              <Lock className="size-6" />
            </div>
            <CardTitle className="text-xl font-extrabold tracking-tight">Admin Access</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter the password configured in Google Apps Script to manage live prices.
            </p>
          </CardHeader>

          <CardContent className="p-6">
            <form onSubmit={onLoginSubmit} className="grid gap-4">
              {showCustomUrl && (
                <div className="grid gap-1.5">
                  <Label htmlFor="admin-url" className="text-[13px] font-medium text-muted-foreground">
                    Apps Script Web App URL
                  </Label>
                  <Input
                    id="admin-url"
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="h-11 bg-card text-sm dark:bg-input/30"
                    required
                  />
                </div>
              )}

              <div className="grid gap-1.5">
                <Label htmlFor="admin-pw" className="text-[13px] font-medium text-muted-foreground">
                  Admin Password
                </Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="admin-pw"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="h-11 pr-11 pl-9 text-base bg-card dark:bg-input/30"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-1 flex w-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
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

              <Button type="submit" disabled={busy} className="h-11 w-full text-sm font-bold">
                {busy ? <><Loader2 className="size-4 animate-spin" /> Verifying…</> : 'Unlock Admin'}
              </Button>

              {PRICES_URL && (
                <button
                  type="button"
                  onClick={() => setShowCustomUrl((v) => !v)}
                  className="text-center text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  {showCustomUrl ? 'Hide custom Apps Script URL' : 'Use a different Apps Script URL'}
                </button>
              )}
            </form>

            {!PRICES_URL && (
              <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-50 p-3.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-semibold">Quick Apps Script Setup</p>
                <ol className="mt-1.5 list-decimal space-y-1 pl-4 leading-relaxed">
                  <li>Open your Google Sheet → <b>Extensions → Apps Script</b> and paste <code>docs/apps-script.gs</code>.</li>
                  <li>Go to <b>Project Settings → Script Properties</b> and add <code>ADMIN_PASSWORD</code>.</li>
                  <li>Deploy as <b>Web app</b> (Execute as: Me, Access: Anyone) and set <code>VITE_PRICES_URL</code>.</li>
                </ol>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pt-5 pb-32 sm:px-6 lg:pt-7 lg:pb-16">
      <div className="mb-6 flex flex-col gap-3 border-b border-border/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="size-3.5" />
            Authenticated via Apps Script
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Price Sheet Admin</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {draftRows.length} rates loaded from Google Sheet. Leave rate blank to let staff enter it manually.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" className="h-10 bg-card" onClick={() => void reloadSheet()} disabled={busy || saving}>
            <RefreshCw className={cn('size-4', busy && 'animate-spin')} />
            Reload
          </Button>
          <Button variant="outline" className="h-10 bg-card" onClick={() => setAdding((v) => !v)}>
            <Plus className="size-4" />
            Add Rate
          </Button>
          <Button variant="outline" className="h-10 bg-card text-destructive hover:text-destructive" onClick={lockAdmin}>
            <LogOut className="size-4" />
            Lock
          </Button>
        </div>
      </div>

      {adding && (
        <Card className="mb-6 gap-0 overflow-hidden border border-brand/50 bg-card py-0 shadow-2xs ring-0">
          <CardHeader className="border-b border-border/60 px-5 py-3.5">
            <CardTitle className="text-[15px] font-semibold">Add New Price Row</CardTitle>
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
                <Label htmlFor="new-key" className="text-xs text-muted-foreground">Key (e.g. acp.4)</Label>
                <Input id="new-key" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="pvc.8" className="h-10 bg-card dark:bg-input/30" required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="new-label" className="text-xs text-muted-foreground">Label</Label>
                <Input id="new-label" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="PVC 8mm (RM/sqft)" className="h-10 bg-card dark:bg-input/30" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="new-rate" className="text-xs text-muted-foreground">Rate (RM)</Label>
                <Input id="new-rate" type="number" inputMode="decimal" step="0.01" min={0} value={newRate} onChange={(e) => setNewRate(e.target.value)} placeholder="Optional" className="h-10 bg-card dark:bg-input/30" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="new-note" className="text-xs text-muted-foreground">Note</Label>
                <Input id="new-note" value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Optional note" className="h-10 bg-card dark:bg-input/30" />
              </div>
              <div className="flex items-center justify-end gap-2 sm:col-span-2 lg:col-span-5">
                <Button type="button" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
                <Button type="submit" className="font-semibold"><Plus className="size-4" /> Add to Draft</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:pb-0">
          {(['all', ...ADMIN_CATEGORIES] as const).map((cat) => {
            const active = category === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors',
                  active
                    ? 'border-brand bg-brand text-brand-foreground'
                    : 'border-border/80 bg-card text-muted-foreground hover:text-foreground',
                )}
              >
                <span>{CATEGORY_LABELS[cat]}</span>
                <span className={cn('rounded-full px-1.5 py-0.2 text-[10px]', active ? 'bg-black/12 text-brand-foreground' : 'bg-muted text-muted-foreground')}>
                  {categoryCounts[cat] ?? 0}
                </span>
              </button>
            )
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search key or label…"
            className="h-9 bg-card pl-9 text-sm dark:bg-input/30"
          />
        </div>
      </div>

      <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
        <div className="hidden grid-cols-[minmax(160px,1.2fr)_minmax(180px,1.5fr)_140px_minmax(140px,1.2fr)_48px] gap-3 border-b border-border/60 bg-muted/40 px-4 py-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase lg:grid">
          <span>Key</span>
          <span>Label</span>
          <span>Rate (RM)</span>
          <span>Note</span>
          <span className="text-right">Del</span>
        </div>

        <div className="divide-y divide-border/60">
          {visibleRows.length === 0 && (
            <div className="p-8 text-center text-sm text-muted-foreground">No matching rates found.</div>
          )}

          {visibleRows.map((row) => {
            const id = rowFullKey(row)
            const modified = changedIds.has(id)
            const invalid = invalidIds.has(id)
            const confirming = confirmDeleteId === id
            return (
              <div
                key={id}
                className={cn(
                  'grid grid-cols-1 gap-3 px-4 py-3.5 transition-colors lg:grid-cols-[minmax(160px,1.2fr)_minmax(180px,1.5fr)_140px_minmax(140px,1.2fr)_48px] lg:items-center',
                  modified && 'bg-amber-500/[0.06]',
                )}
              >
                <div className="flex items-center justify-between gap-2 lg:block">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="truncate text-xs font-semibold text-foreground">{id}</code>
                      {modified && (
                        <Badge variant="outline" className="border-amber-500/40 bg-amber-500/15 px-1.5 py-0 text-[10px] text-amber-700 dark:text-amber-300">
                          Edited
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground capitalize">{row.calculator || 'general'}</span>
                  </div>
                </div>

                <Input
                  value={row.label}
                  onChange={(e) => updateRow(id, { label: e.target.value })}
                  placeholder="Label"
                  aria-label={`Label for ${id}`}
                  className="h-10 bg-card text-sm dark:bg-input/30"
                />

                <div className="relative">
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min={0}
                    value={row.rateText}
                    aria-invalid={invalid || undefined}
                    aria-label={`Rate for ${id}`}
                    placeholder="Manual"
                    onChange={(e) => updateRateText(id, e.target.value)}
                    className="h-10 bg-card pr-10 text-sm tabular-nums dark:bg-input/30"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-muted-foreground">RM</span>
                </div>

                <Input
                  value={row.note}
                  onChange={(e) => updateRow(id, { note: e.target.value })}
                  placeholder="Note"
                  aria-label={`Note for ${id}`}
                  className="h-10 bg-card text-sm dark:bg-input/30"
                />

                <div className="flex justify-end">
                  {confirming ? (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="xs"
                        variant="destructive"
                        disabled={deletingId === id}
                        onClick={() => void onDeleteRow(row)}
                      >
                        {deletingId === id ? <Loader2 className="size-3 animate-spin" /> : 'Confirm'}
                      </Button>
                      <Button type="button" size="xs" variant="ghost" onClick={() => setConfirmDeleteId(null)}>
                        No
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 text-muted-foreground hover:text-destructive"
                      aria-label={`Delete ${id}`}
                      onClick={() => setConfirmDeleteId(id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {overrideEntries.length > 0 && (
        <Card className="mt-6 gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 px-5 py-3.5">
            <CardTitle className="text-[15px] font-semibold">
              Local Device Overrides ({overrideEntries.length})
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              className="bg-card text-xs"
              onClick={() => { clearOverrides(); toast.success('Cleared local device overrides') }}
            >
              <RotateCcw className="size-3.5" />
              Clear all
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

      {changedRows.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 py-3 shadow-[0_-6px_24px_rgba(0,0,0,0.12)] backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="text-sm font-medium">
              <span className="font-bold text-cream-foreground">{changedRows.length}</span> unsaved change{changedRows.length === 1 ? '' : 's'}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="h-10 bg-card"
                disabled={saving}
                onClick={() => setDraftRows(toDraft(originalRows))}
              >
                Discard
              </Button>
              <Button
                className="h-10 px-5 font-bold"
                disabled={saving || invalidIds.size > 0}
                onClick={() => void onSave()}
              >
                {saving ? <><Loader2 className="size-4 animate-spin" /> Saving…</> : <><Save className="size-4" /> Save to Sheet</>}
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
