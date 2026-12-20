import {
  Activity, Briefcase, Clock, Eye, EyeOff, FileImage, Flag, KeyRound, Layers, Loader2, Lock, LogOut, Magnet, Megaphone, Plus,
  Presentation, RectangleHorizontal, RefreshCw, RotateCcw, Save, Search, Settings2, Shirt, Signpost, Sticker,
  Trash2, TriangleAlert, UsersRound, Wallet, X,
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
import { COST_FIELDS, costKey, marginOf, marginTone, priceFromMargin, tileCostKeys, totalCost } from '@/lib/admin-costs'
import { INKJET_TILES, STICKER_TABS, tileKeys, type InkjetTile, type TilePanel, type TileRow } from '@/lib/admin-inkjet-tiles'
import { resolveInkjetConfig } from '@/lib/pricing/inkjet'
import { inkjetRowDefaults } from '@/lib/pricing/inkjet-price-list'
import { currentDevice } from '@/lib/staff'
import { money } from '@/lib/units'
import { cn } from '@/lib/utils'

// shortcut: admin login gate bypassed temporarily; set true to re-lock Admin behind ADMIN_PASSWORD
const REQUIRE_ADMIN_AUTH = false

interface TileMeta {
  id: string
  /** Sheet calculator column the tile belongs to */
  calc: AdminCategoryId
  name: { en: string; ms: string }
  tagline: { en: string; ms: string }
  Icon: ComponentType<{ className?: string; strokeWidth?: number }>
  color: string
}

const INKJET_ICONS: Record<string, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  bunting: Flag, banner: RectangleHorizontal, backdrop: Presentation, billboard: Megaphone, zigzag: Activity,
  poster: FileImage, sticker: Sticker, fabric: Shirt, magnetic: Magnet, general: Settings2,
}

// Client's Inkjet tiles first (Sticker among them), then our other calculators.
const TILES: readonly TileMeta[] = [
  ...INKJET_TILES.map((t) => ({
    id: t.id, calc: (t.id === 'sticker' ? 'sticker' : 'inkjet') as AdminCategoryId,
    name: t.name, tagline: t.sub, Icon: INKJET_ICONS[t.id] ?? Flag, color: t.color,
  })),
  { id: 'board', calc: 'board', name: { en: 'Board', ms: 'Board' }, tagline: { en: 'Material × 2–10mm + UV', ms: 'Bahan × 2–10mm + UV' }, Icon: Layers, color: '#2563eb' },
  { id: 'signboard', calc: 'signboard', name: { en: 'Signboard', ms: 'Signboard' }, tagline: { en: 'Bases & Lightboard', ms: 'Asas & Lightboard' }, Icon: Signpost, color: '#ea580c' },
  { id: 'essentials', calc: 'essentials', name: { en: 'Business Essentials', ms: 'Business Essentials' }, tagline: { en: 'Business Card & 5 Items', ms: 'Kad & 5 Produk Lain' }, Icon: Briefcase, color: '#7c3aed' },
  { id: 'quote', calc: 'quote', name: { en: 'Quotation', ms: 'Sebut Harga' }, tagline: { en: 'Validity (Days)', ms: 'Tempoh Sah (Hari)' }, Icon: Clock, color: '#334155' },
]
const TILE_BY_ID = new Map(TILES.map((t) => [t.id, t]))
/** Tile that shows a Sheet row of this calculator (custom rows; Inkjet ones go to General). */
function tileOfCalc(calc: string): string {
  if (calc === 'inkjet' || calc === 'banner') return 'general'
  return TILE_BY_ID.has(calc) ? calc : 'quote'
}
const INKJET_TILE_BY_ID = new Map(INKJET_TILES.map((t) => [t.id, t]))
/** Keys each tile edits, for the filled/total badge. */
const TILE_KEYS: Record<string, string[]> = Object.fromEntries(TILES.map((t) => {
  const ink = INKJET_TILE_BY_ID.get(t.id)
  return [t.id, ink ? tileKeys(ink) : catalogItemsFor(t.calc).map((i) => i.id)]
}))
const LEGACY_INKJET_IDS = ADMIN_CATALOG.filter((i) => i.fallbackOnly && i.id.startsWith('inkjet.') && !i.id.includes('.cost.')).map((i) => i.id)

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

interface RowCtx {
  lang: 'en' | 'ms'
  draftById: Map<string, AdminDraftRow>
  changedIds: Set<string>
  invalidIds: Set<string>
  advanced: boolean
  showCosts: boolean
  deletingId: string | null
  confirmDeleteId: string | null
  onRateChange: (id: string, raw: string) => void
  onNoteChange: (id: string, note: string) => void
  onRevertIds: (ids: string[]) => void
  onAskDelete: (id: string | null) => void
  onConfirmDelete: (row: AdminDraftRow) => void
  /** Live fallback shown in empty per-row inputs (what the old formula gives right now). */
  placeholders: Record<string, number>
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
  const unit = unitOverride ?? meta?.unit ?? 'RM'
  const label = meta ? meta.title[ctx.lang] : (row?.label || id)

  return (
    <div className={cn('relative inline-flex w-36 shrink-0 items-center', className)}>
      <Input
        type="number"
        inputMode="decimal"
        step={meta?.step ?? (meta?.integer ? '1' : '0.01')}
        min={0}
        value={val}
        aria-invalid={invalid || undefined}
        aria-label={`${label} (${meta?.unit ?? unit})`}
        placeholder={ctx.placeholders[id] !== undefined ? String(ctx.placeholders[id]) : hasDefault ? String(meta.defaultRate) : id.includes('.cost.') ? '—' : 'Manual'}
        onChange={(e) => ctx.onRateChange(id, e.target.value)}
        className={cn(
          'h-9 text-right text-sm tabular-nums',
          val.trim() === ''
            ? 'bg-muted/30 font-normal text-muted-foreground placeholder:text-muted-foreground/65 dark:bg-input/15'
            : 'bg-background font-medium text-foreground dark:bg-input/30',
          unit ? 'pr-16' : 'pr-3',
          edited && 'border-amber-500/80 bg-amber-500/[0.06] font-medium text-foreground ring-1 ring-amber-500/30',
          invalid && 'border-destructive ring-1 ring-destructive/40',
        )}
      />
      {unit && (
        <span className="pointer-events-none absolute right-2.5 text-xs font-normal text-muted-foreground">
          {unit}
        </span>
      )}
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
    <div className="px-4 py-3 transition-colors odd:bg-card even:bg-muted/25 hover:bg-muted/45 dark:even:bg-muted/15 dark:hover:bg-muted/30">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-foreground">{title}</span>
            {edited && (
              <>
                <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                  {en ? 'Edited' : 'Diubah'}
                </span>
                <button
                  type="button"
                  onClick={() => ctx.onRevertIds([id])}
                  title={en ? 'Revert this rate' : 'Batal perubahan ini'}
                  aria-label={en ? `Revert ${title}` : `Batal ${title}`}
                  className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <RotateCcw className="size-3.5" />
                </button>
              </>
            )}
            {ctx.advanced && (
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{id}</code>
            )}
          </div>
          {desc && <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>}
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
    <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-2xs ring-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/35 px-4 py-3 text-foreground">
        <h2 className="text-sm font-semibold">
          {/* Material spec (340gsm, 180micron, 0.8mm) highlighted as a print-shop signature */}
          {title.split(/(\d+(?:\.\d+)?\s?(?:gsm|micron|mm)\b)/i).map((part, i) => (
            i % 2 ? <span key={i} className="font-mono text-[13px] font-medium text-brand-ink dark:text-brand">{part}</span> : part
          ))}
        </h2>
        {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
      </div>
      {children}
      {footer && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 bg-muted/25 px-4 py-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Preview</span>
          <span className="text-border">·</span>
          <span>{footer}</span>
        </div>
      )}
    </Card>
  )
}

const ALL_LABEL: Record<string, { en: string; ms: string }> = {
  print: { en: 'All materials', ms: 'Semua bahan' },
  finish: { en: 'All finishing', ms: 'Semua kemasan' },
}

/** What a key is worth right now: the typed value, else the live fallback / built-in default. */
function liveValue(ctx: RowCtx, id: string): number | null {
  const row = ctx.draftById.get(id)
  if (row && row.rateText.trim() !== '') return row.rate
  return ctx.placeholders[id] ?? ADMIN_CATALOG_BY_ID.get(id)?.defaultRate ?? null
}

const TONE_CLS = {
  good: 'bg-emerald-500/12 text-emerald-700 ring-1 ring-emerald-500/25 dark:text-emerald-300',
  warn: 'bg-orange-500/12 text-orange-700 ring-1 ring-orange-500/25 dark:text-orange-300',
  bad: 'bg-red-500/12 text-red-700 ring-1 ring-red-500/25 dark:text-red-300',
} as const

function MarginInput({
  price,
  cost,
  targetId,
  ctx,
}: {
  price: number | null
  cost: number | null
  targetId?: string
  ctx: RowCtx
}) {
  const m = marginOf(price, cost)
  const formatted = m === null ? '' : (m * 100).toFixed(1)
  const [text, setText] = useState(formatted)
  const [focused, setFocused] = useState(false)
  const en = ctx.lang === 'en'

  useEffect(() => {
    if (!focused) setText(formatted)
  }, [formatted, focused])

  if (cost === null || !targetId) return null

  const commit = () => {
    setFocused(false)
    const trimmed = text.trim()
    if (!trimmed || trimmed === formatted) { setText(formatted); return }
    const pct = Number(trimmed)
    const nextPrice = priceFromMargin(cost, pct)
    if (nextPrice === null) {
      toast.error(en ? 'Enter a margin below 100%' : 'Masukkan margin bawah 100%')
      setText(formatted)
      return
    }
    ctx.onRateChange(targetId, String(nextPrice))
  }

  return (
    <div className="mt-1 flex items-center justify-end gap-0.5">
      <input
        type="number"
        inputMode="decimal"
        step="0.5"
        max={99.9}
        value={focused ? text : formatted}
        placeholder="%"
        aria-label={en ? 'Target margin %' : 'Sasaran margin %'}
        title={en ? 'Type target margin % to calculate price' : 'Taip sasaran margin % untuk kira harga'}
        onFocus={() => { setFocused(true); setText(formatted) }}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() }
          if (e.key === 'Escape') { setText(formatted); e.currentTarget.blur() }
        }}
        className={cn(
          'h-6 w-14 rounded-md px-1.5 text-right text-xs font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-ring/40',
          m === null ? 'bg-muted text-muted-foreground' : TONE_CLS[marginTone(m)],
        )}
      />
      <span className="text-xs font-normal text-muted-foreground">%</span>
    </div>
  )
}

const COST_TAG = {
  supplier: { en: 'supp.', ms: 'pemb.' },
  material: { en: 'mat.', ms: 'bahan' },
  ink: { en: 'ink', ms: 'dakwat' },
  transport: { en: 'trans.', ms: 'angkut' },
} as const

const COST_HEAD = {
  full: [{ en: 'Supplier / Material', ms: 'Pembekal / Bahan' }, { en: 'Ink / Transport', ms: 'Dakwat / Pengangkutan' }],
  material: [{ en: 'Material', ms: 'Bahan' }, { en: 'Transport', ms: 'Pengangkutan' }],
} as const

function TilePanelView({ panel, ctx, footer }: { panel: TilePanel; ctx: RowCtx; footer?: ReactNode }) {
  const en = ctx.lang === 'en'
  const modes = panel.groups.flatMap((g) => g.rows.map((r) => r.costs))
  const rawMode = modes.includes('full') ? 'full' : modes.includes('material') ? 'material' : 'none'
  const mode = ctx.showCosts ? rawMode : 'none'
  const cols = mode === 'none' ? 3 : 7
  const costCell = (r: TileRow, i: number) => {
    const fields = COST_FIELDS[r.costs]
    // full rows stack 2 boxes per cell (Supplier over Material, Ink over Transport), like the client's Admin
    const pick = fields.length === 4 ? fields.slice(i * 2, i * 2 + 2) : fields.slice(i, i + 1)
    return (
      <td className="px-2 py-2 text-right">
        <div className="inline-flex flex-col gap-1">
          {pick.map((f) => <InlineRateInput key={f} id={costKey(r.id, f)} ctx={ctx} unitOverride={COST_TAG[f][ctx.lang]} className="w-32" />)}
        </div>
      </td>
    )
  }
  return (
    <Panel title={panel.title[ctx.lang]} subtitle={panel.note?.[ctx.lang]} footer={footer}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr>
              <th className={cn(TH_CLS, 'sticky left-0 z-10 shadow-[1px_0_0_0_var(--border)]')}>{en ? 'Item' : 'Item'}</th>
              {mode !== 'none' && (
                <>
                  {COST_HEAD[mode].map((h) => <th key={h.en} className={cn(TH_CLS, 'text-right')}>{h[ctx.lang]}</th>)}
                  <th className={cn(TH_CLS, 'text-right')}>{en ? 'Total cost' : 'Jumlah kos'}</th>
                </>
              )}
              <th className={cn(TH_CLS, 'text-right')}>Retail</th>
              <th className={cn(TH_CLS, 'text-right')}>{en ? 'Agent' : 'Ejen'}</th>
              {mode !== 'none' && <th className={cn(TH_CLS, 'text-right')}>{en ? 'Profit / unit' : 'Untung / unit'}</th>}
            </tr>
          </thead>
          {panel.groups.map((g) => (
            <tbody key={g.head.en}>
              <tr>
                <td colSpan={cols} className="border-b border-border/70 bg-muted/40 px-4 py-2 text-xs font-medium text-foreground">
                  {g.head[ctx.lang]} <span className="text-muted-foreground">· {g.unit[ctx.lang]}</span>
                </td>
              </tr>
              {g.rows.map((r) => {
                const id = r.single ?? r.retail ?? ''
                const label = r.label.en ? r.label[ctx.lang] : (ADMIN_CATALOG_BY_ID.get(id)?.title[ctx.lang] ?? id)
                const rowMode = r.costs
                const rowKeys = [
                  ...[r.single, r.retail, r.agent].filter((x): x is string => Boolean(x)),
                  ...COST_FIELDS[rowMode].map((f) => costKey(r.id, f)),
                ]
                const rowDirty = rowKeys.some((k) => ctx.changedIds.has(k))
                const cost = rowMode === 'none' ? null : totalCost(COST_FIELDS[rowMode].map((f) => liveValue(ctx, costKey(r.id, f))))
                const retail = liveValue(ctx, r.single ?? r.retail ?? '')
                const agent = r.single ? retail : r.agent ? liveValue(ctx, r.agent) : null
                const profit = (p: number | null) => (cost === null || p === null ? '—' : money(p - cost))
                return (
                  <tr key={id} className={ZEBRA_TR}>
                    <td className="sticky left-0 z-10 bg-card px-4 py-3 shadow-[1px_0_0_0_var(--border)]">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{label}</span>
                        {rowDirty && (
                          <button
                            type="button"
                            onClick={() => ctx.onRevertIds(rowKeys)}
                            title={en ? 'Revert this row' : 'Batal perubahan baris ini'}
                            aria-label={en ? `Revert ${label}` : `Batal ${label}`}
                            className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            <RotateCcw className="size-3.5" />
                          </button>
                        )}
                      </div>
                      {ctx.advanced && (
                        <code className="mt-0.5 block text-xs text-muted-foreground">{[r.single, r.retail, r.agent].filter(Boolean).join(' · ')}</code>
                      )}
                    </td>
                    {mode !== 'none' && (
                      rowMode === 'none' ? <td colSpan={3} /> : (
                        <>
                          {costCell(r, 0)}
                          {costCell(r, 1)}
                          <td className="px-3 py-2 text-right">
                            <span className="inline-block min-w-16 rounded-md bg-muted/60 px-2 py-1.5 text-sm font-medium tabular-nums text-foreground">
                              {cost === null ? '—' : cost.toFixed(4).replace(/0{1,2}$/, '')}
                            </span>
                          </td>
                        </>
                      )
                    )}
                    {r.single ? (
                      <td colSpan={2} className="px-4 py-2 text-right">
                        <div className="inline-flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{en ? 'Retail & Agent' : 'Retail & Ejen'}</span>
                          <div>
                            <InlineRateInput id={r.single} ctx={ctx} unitOverride={r.unit} />
                            {ctx.showCosts && <MarginInput price={retail} cost={cost} targetId={r.single} ctx={ctx} />}
                          </div>
                        </div>
                      </td>
                    ) : (
                      <>
                        <td className="px-4 py-2 text-right align-top">
                          {r.retail && <InlineRateInput id={r.retail} ctx={ctx} unitOverride={r.unit} />}
                          {ctx.showCosts && <MarginInput price={retail} cost={cost} targetId={r.retail} ctx={ctx} />}
                        </td>
                        <td className="px-4 py-2 text-right align-top">
                          {r.agent && <InlineRateInput id={r.agent} ctx={ctx} unitOverride={r.unit} />}
                          {ctx.showCosts && <MarginInput price={agent} cost={cost} targetId={r.agent} ctx={ctx} />}
                        </td>
                      </>
                    )}
                    {mode !== 'none' && (
                      <td className="px-4 py-2 text-right text-xs whitespace-nowrap tabular-nums text-muted-foreground">
                        {rowMode === 'none' ? '' : (
                          <div className="inline-flex flex-col items-end gap-1">
                            <span className="inline-flex items-center gap-2">
                              <span className="font-mono text-xs text-muted-foreground">R</span>
                              <span className="font-medium text-foreground">{profit(retail)}</span>
                            </span>
                            <span className="inline-flex items-center gap-2">
                              <span className="font-mono text-xs text-muted-foreground">A</span>
                              <span>{profit(agent)}</span>
                            </span>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          ))}
        </table>
      </div>
    </Panel>
  )
}

function SubTabs({ tabs, active, onPick }: { tabs: { id: string; label: string }[]; active: string; onPick: (id: string) => void }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl border border-border/80 bg-card p-1">
      {tabs.map((st) => (
        <button
          key={st.id}
          type="button"
          onClick={() => onPick(st.id)}
          className={cn(
            'cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors',
            active === st.id ? 'bg-brand text-brand-foreground' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
          )}
        >
          {st.label}
        </button>
      ))}
    </div>
  )
}

/** One client-style Inkjet tile: numbered tabs, a panel picker, then one table per panel. */
function InkjetTileView({ def, ctx, footers }: { def: InkjetTile; ctx: RowCtx; footers: Record<string, ReactNode> }) {
  const [tabId, setTabId] = useState(def.tabs[0]?.id ?? '')
  const [panelId, setPanelId] = useState('all')
  const tab = def.tabs.find((x) => x.id === tabId) ?? def.tabs[0]
  if (!tab) return null
  const shown = panelId === 'all' ? tab.panels : tab.panels.filter((p) => p.id === panelId)
  const allLabel = ALL_LABEL[tab.id] ?? { en: 'All sections', ms: 'Semua bahagian' }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {def.tabs.length > 1 && (
          <SubTabs
            tabs={def.tabs.map((x) => ({ id: x.id, label: x.label[ctx.lang] }))}
            active={tab.id}
            onPick={(id) => { setTabId(id); setPanelId('all') }}
          />
        )}
        {tab.panels.length > 1 && (
          <Select value={panelId} onValueChange={setPanelId}>
            <SelectTrigger className="h-9 w-56 bg-card text-xs" aria-label={allLabel[ctx.lang]}><SelectValue /></SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">{allLabel[ctx.lang]}</SelectItem>
              {tab.panels.map((p) => <SelectItem key={p.id} value={p.id}>{p.title[ctx.lang]}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>
      <div className="grid items-start gap-4">
        {shown.map((p) => <TilePanelView key={p.id} panel={p} ctx={ctx} footer={footers[p.id]} />)}
      </div>
    </div>
  )
}

/** Sticker tile: the client's sticker types as tabs (view only) with the markup each one uses. */
function StickerTileView({ ctx }: { ctx: RowCtx }) {
  const en = ctx.lang === 'en'
  const [tabId, setTabId] = useState<string>(STICKER_TABS[0].id)
  const tab = STICKER_TABS.find((x) => x.id === tabId) ?? STICKER_TABS[0]
  return (
    <div className="space-y-4">
      <SubTabs tabs={STICKER_TABS.map((x) => ({ id: x.id, label: x.label }))} active={tab.id} onPick={setTabId} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel
          title={tab.id}
          subtitle={en ? 'View only' : 'Lihat sahaja'}
          footer={en
            ? 'These prices come from the client price list in the code (src/lib/pricing/sticker-cost.ts, inkjet-sticker.ts). They change with sheet size and area, so check a price in the calculator.'
            : 'Harga ini dari senarai harga klien dalam kod (src/lib/pricing/sticker-cost.ts, inkjet-sticker.ts). Ia berubah ikut saiz helaian dan keluasan, jadi semak harga dalam kalkulator.'}
        >
          <ul className="divide-y divide-border/50">
            {tab.options.map((o) => (
              <li key={o} className="px-4 py-2.5 text-sm font-semibold odd:bg-card even:bg-muted/35">{o}</li>
            ))}
          </ul>
        </Panel>
        <Panel title={en ? 'Markup (editable)' : 'Markup (boleh ubah)'} subtitle={en ? 'Retail = supplier cost × markup' : 'Retail = kos pembekal × markup'}>
          <div className="divide-y divide-border/50">
            {tab.markup.map((id) => <RateRow key={id} id={id} ctx={ctx} />)}
          </div>
        </Panel>
      </div>
    </div>
  )
}

const ZEBRA_TR = 'border-b border-border/50 last:border-b-0 odd:bg-card even:bg-muted/25 hover:bg-muted/45 dark:even:bg-muted/15 dark:hover:bg-muted/30 transition-colors'
const TH_CLS = 'bg-muted/50 px-4 py-2.5 text-xs font-medium text-muted-foreground border-b border-border/80'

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
  const [category, setCategory] = useState<string>(TILES[0].id)
  const [query, setQuery] = useState('')
  const [advanced, setAdvanced] = useState(false)
  const [showCosts, setShowCosts] = useState(true)
  const [editedOnly, setEditedOnly] = useState(false)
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

  const revertIds = useCallback((ids: string[]) => {
    const target = new Set(ids)
    const origById = new Map(originalRows.map((r) => [rowFullKey(r), r]))
    setDraftRows((prev) =>
      prev.flatMap((r) => {
        const id = rowFullKey(r)
        if (!target.has(id)) return [r]
        const orig = origById.get(id)
        if (orig) {
          return [{
            ...r,
            label: orig.label,
            rate: orig.rate,
            rateText: orig.rate === null ? '' : String(orig.rate),
            note: orig.note ?? '',
          }]
        }
        if (r.isCustomNew) return []
        return [{ ...r, rate: null, rateText: '', note: '' }]
      }),
    )
  }, [originalRows])

  const invalidIds = useMemo(() => findInvalidDraftIds(draftRows), [draftRows])
  const changedRows = useMemo(() => diffAdminDraft(originalRows, draftRows), [originalRows, draftRows])
  const changedIds = useMemo(() => new Set(changedRows.map(rowFullKey)), [changedRows])

  const extraRows = useMemo(
    () => draftRows.filter((r) => !ADMIN_CATALOG_BY_ID.has(rowFullKey(r))),
    [draftRows],
  )
  const extraRowsForActiveCat = useMemo(
    () => extraRows.filter((r) =>
      tileOfCalc(r.calculator) === category,
    ),
    [extraRows, category],
  )

  const categoryProgress = useMemo(() => {
    const stats: Record<string, { filled: number; total: number; edited: number }> = {}
    for (const meta of TILES) {
      const ids = TILE_KEYS[meta.id]
      let filled = 0
      let edited = 0
      for (const id of ids) {
        const row = draftById.get(id)
        if ((row && row.rateText.trim() !== '') || ADMIN_CATALOG_BY_ID.get(id)?.defaultRate !== undefined) filled++
        if (changedIds.has(id)) edited++
      }
      const inkTile = INKJET_TILE_BY_ID.get(meta.id)
      if (inkTile) for (const id of tileCostKeys(inkTile)) if (changedIds.has(id)) edited++
      if (meta.id === 'general') {
        for (const id of LEGACY_INKJET_IDS) if (changedIds.has(id)) edited++
      }
      for (const item of catalogItemsFor(meta.calc, true)) {
        if (meta.calc !== 'inkjet' && item.fallbackOnly && changedIds.has(item.id)) edited++
      }
      for (const ex of extraRows) {
        if (tileOfCalc(ex.calculator) === meta.id && changedIds.has(rowFullKey(ex))) edited++
      }
      stats[meta.id] = { filled, total: ids.length, edited }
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
    setCategory(tileOfCalc(newCalc))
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

  const rowFallbacks = useMemo(() => {
    const dp: Prices = {}
    for (const r of draftRows) {
      const k = rowFullKey(r)
      if (k && r.rateText.trim() !== '' && r.rate !== null) dp[k] = r.rate
    }
    return inkjetRowDefaults(resolveInkjetConfig(dp))
  }, [draftRows])

  const rowCtx: RowCtx = {
    placeholders: rowFallbacks,
    lang,
    draftById,
    changedIds,
    invalidIds,
    advanced,
    showCosts,
    deletingId,
    confirmDeleteId,
    onRateChange: updateRateText,
    onNoteChange: (rowId, note) => updateRow(rowId, { note }),
    onRevertIds: revertIds,
    onAskDelete: setConfirmDeleteId,
    onConfirmDelete: (r) => void onDeleteRow(r),
  }

  useEffect(() => {
    if (!authed) return
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (!saving && changedRows.length > 0 && invalidIds.size === 0) void onSave()
      } else if (e.key === 'Escape' && query) {
        setQuery('')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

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
  const tileFooters: Record<string, ReactNode> = {
    magnet: (
      <>
        {en ? 'Magnet only' : 'Magnet sahaja'}: Retail ={' '}
        <b className="text-foreground">{money(Math.round(inkCfg.magneticCost * inkCfg.magneticRetailMult * 20) / 20)}/sf</b>
        {' · Agent = '}
        <b className="text-foreground">{money(Math.round(inkCfg.magneticCost * inkCfg.magneticAgentMult * 20) / 20)}/sf</b>
      </>
    ),
  }

  const bcCfgDraft = resolveBcConfig(draftPrices)
  const bcSampleKey = JSON.stringify(['89 × 54 mm', 'Gloss Art Card 250 gsm', '2 muka', 'Laminasi matte', 'Tiada', '300'])
  const bcSamplePrice = findBcPrice(bcSampleKey, {}, true, draftPrices)


  const boardAc3 = numDraft('board.acrylic.3')
  const boardUv = numDraft('board.uv')
  const boardSample = boardAc3 !== null ? 6 * (boardAc3 + (boardUv ?? 0)) : null

  const signPkg = numDraft('signboard.lightbox_uv_package')
  const quoteDays = numDraft('quote.validity_days') ?? 14

  return (
    <main className="mx-auto max-w-6xl px-4 pt-5 pb-32 sm:px-6 lg:pt-6 lg:pb-24 xl:max-w-[1380px] xl:px-8 2xl:max-w-[1680px]">
      {/* Top Header */}
      <div className="mb-6 flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 text-xs text-muted-foreground">
            <span className={cn('size-1.5 rounded-full', hasSheetAuth ? 'bg-emerald-600' : 'bg-muted-foreground/70')} />
            <span>
              {hasSheetAuth
                ? (en ? 'Connected to Google Sheet' : 'Disambung ke Google Sheet')
                : (en ? 'Open mode · saves locally on this device' : 'Mod terbuka · simpan pada peranti ini')}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {en ? 'Price Sheet & Admin' : 'Tetapan Harga & Admin'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {en
              ? 'Override any built-in rate or clear a cell to restore its default'
              : 'Ganti mana-mana kadar asal atau kosongkan untuk guna nilai asal'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            className="h-9 px-4 text-sm font-medium"
            disabled={saving || changedRows.length === 0 || invalidIds.size > 0}
            onClick={() => void onSave()}
          >
            {saving
              ? <><Loader2 className="size-4 animate-spin" /> {en ? 'Saving…' : 'Menyimpan…'}</>
              : <><Save className="size-4" /> {changedRows.length > 0 ? (en ? `Save (${changedRows.length})` : `Simpan (${changedRows.length})`) : (en ? 'All saved' : 'Semua disimpan')}</>}
          </Button>
          <Button variant="outline" className="h-9 bg-card text-sm font-normal" onClick={() => void reloadSheet()} disabled={busy || saving}>
            <RefreshCw className={cn('size-4', busy && 'animate-spin')} />
            {en ? 'Reload' : 'Muat semula'}
          </Button>
          {hasSheetAuth ? (
            <Button variant="outline" className="h-9 bg-card text-sm font-normal text-destructive hover:text-destructive" onClick={() => lockAdmin()}>
              <LogOut className="size-4" />
              {en ? 'Lock' : 'Kunci'}
            </Button>
          ) : (
            <Button variant="outline" className="h-9 bg-card text-sm font-normal" onClick={() => setAuthed(false)}>
              <Lock className="size-4" />
              {en ? 'Sync Sheet' : 'Sambung Sheet'}
            </Button>
          )}
        </div>
      </div>

      {/* Top Tabs + Search + Advanced Toggle */}
      <Tabs value={topTab} onValueChange={(v) => setTopTab(v as 'prices' | 'staff')} className="space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TabsList className="h-10 w-fit rounded-xl bg-card p-1 ring-1 ring-border/80">
            <TabsTrigger value="prices" className="gap-2 rounded-lg px-3.5 text-sm font-medium data-[state=active]:bg-brand data-[state=active]:text-brand-foreground">
              <Wallet className="size-4" />
              {en ? 'Price list' : 'Senarai harga'}
            </TabsTrigger>
            <TabsTrigger value="staff" className="gap-2 rounded-lg px-3.5 text-sm font-medium data-[state=active]:bg-brand data-[state=active]:text-brand-foreground">
              <UsersRound className="size-4" />
              {en ? 'Staff & logins' : 'Staf & log masuk'}
              {overrideEntries.length > 0 && (
                <span className="ml-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                  {overrideEntries.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {topTab === 'prices' && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={en ? 'Search rates' : 'Cari kadar'}
                  aria-label={en ? 'Search rates' : 'Cari kadar'}
                  className="h-9 bg-card pr-8 pl-9 text-sm dark:bg-input/30"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute inset-y-0 right-2 flex cursor-pointer items-center text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                <Switch checked={showCosts} onCheckedChange={setShowCosts} aria-label={en ? 'Show cost and margin columns' : 'Tunjuk lajur kos & margin'} />
                <span>{en ? 'Cost & margin' : 'Kos & margin'}</span>
              </label>

              <Button
                type="button"
                size="sm"
                variant={editedOnly ? 'default' : 'outline'}
                className={cn('h-9 gap-2 text-xs font-medium', !editedOnly && 'bg-card')}
                onClick={() => setEditedOnly((v) => !v)}
              >
                <span>{en ? 'Edited only' : 'Diubah sahaja'}</span>
                <span className="font-mono text-xs tabular-nums opacity-75">
                  {changedRows.length}
                </span>
              </Button>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                <Switch checked={advanced} onCheckedChange={setAdvanced} aria-label="Show Sheet keys and notes" />
                <span>{en ? 'Keys & notes' : 'Kunci & nota'}</span>
              </label>

              {advanced && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9 bg-card text-xs"
                  onClick={() => { setNewCalc(TILE_BY_ID.get(category)?.calc ?? 'quote'); setAdding((v) => !v) }}
                >
                  <Plus className="size-3.5" />
                  {en ? 'Add Key' : 'Tambah Kunci'}
                </Button>
              )}
            </div>
          )}
        </div>

        {/* PRICE LIST TAB */}
        <TabsContent value="prices" className="mt-0 space-y-4">
          {/* Mobile Horizontal Category Strip */}
          <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {TILES.map((meta) => {
              const active = !editedOnly && !query.trim() && category === meta.id
              const st = categoryProgress[meta.id]
              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => { setCategory(meta.id); setQuery(''); setEditedOnly(false) }}
                  className={cn(
                    'inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors',
                    active
                      ? 'border-brand bg-brand text-brand-foreground'
                      : 'border-border/80 bg-card text-foreground hover:bg-muted/40',
                  )}
                >
                  <span>{meta.name[lang]}</span>
                  {st.edited > 0 && (
                    <span className="font-mono text-xs tabular-nums opacity-75">+{st.edited}</span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[248px_minmax(0,1fr)]">
            {/* Desktop Grouped Left Sidebar */}
            <aside className="sticky top-20 hidden rounded-2xl border border-border/80 bg-card p-3 shadow-2xs lg:block">
              {[
                { label: en ? 'Inkjet & Sticker' : 'Inkjet & Sticker', items: TILES.filter((t) => INKJET_TILE_BY_ID.has(t.id)) },
                { label: en ? 'Other calculators' : 'Kalkulator lain', items: TILES.filter((t) => !INKJET_TILE_BY_ID.has(t.id)) },
              ].map((grp, gi) => (
                <div key={grp.label} className={cn(gi > 0 && 'mt-5 border-t border-border/60 pt-4')}>
                  <div className="mb-2 px-2.5 text-xs font-medium text-muted-foreground">
                    {grp.label}
                  </div>
                  <nav className="space-y-1">
                    {grp.items.map((meta) => {
                      const active = !editedOnly && !query.trim() && category === meta.id
                      const st = categoryProgress[meta.id]
                      const Icon = meta.Icon
                      return (
                        <button
                          key={meta.id}
                          type="button"
                          onClick={() => { setCategory(meta.id); setQuery(''); setEditedOnly(false) }}
                          className={cn(
                            'relative flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 text-left text-sm transition-colors',
                            active
                              ? 'bg-muted font-medium text-foreground'
                              : 'font-normal text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                          )}
                        >
                          {active && <span className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-brand" />}
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon className={cn('size-4 shrink-0', active ? 'text-foreground' : 'text-muted-foreground')} strokeWidth={1.5} />
                            <span className="truncate">{meta.name[lang]}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs tabular-nums">
                            {st.edited > 0 && (
                              <span className="font-medium text-amber-700 dark:text-amber-300">+{st.edited}</span>
                            )}
                            <span className="text-muted-foreground">{st.filled}/{st.total}</span>
                          </span>
                        </button>
                      )
                    })}
                  </nav>
                </div>
              ))}
            </aside>

            <div className="min-w-0 space-y-6">

          {/* Add Custom Key Form (Advanced Mode) */}
          {adding && advanced && (
            <Card className="gap-0 rounded-2xl border border-border/80 bg-card shadow-2xs ring-0">
              <CardHeader className="border-b border-border/60 px-4 py-3">
                <CardTitle className="text-sm font-semibold">
                  {en ? 'Add custom Sheet key' : 'Tambah kunci Sheet tersuai'}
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

          {/* EDITED ONLY REVIEW MODE */}
          {editedOnly ? (
            <Panel
              title={en ? `Unsaved Changes (${changedRows.length})` : `Perubahan Belum Disimpan (${changedRows.length})`}
              subtitle={en ? 'Review or revert individual rates before saving' : 'Semak atau batal perubahan satu per satu sebelum simpan'}
            >
              {changedRows.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-muted-foreground">
                  {en ? 'No unsaved changes yet.' : 'Tiada perubahan belum disimpan.'}
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {changedRows.map((r) => {
                    const id = rowFullKey(r)
                    return <RateRow key={id} id={id} ctx={rowCtx} />
                  })}
                </div>
              )}
            </Panel>
          ) : query.trim() ? (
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
              {/* INKJET TILES (client layout) */}
              {INKJET_TILE_BY_ID.has(category) && category !== 'sticker' && (
                <InkjetTileView key={category} def={INKJET_TILE_BY_ID.get(category)!} ctx={rowCtx} footers={tileFooters} />
              )}

              {category === 'general' && advanced && (
                <div className="grid items-start gap-4 lg:grid-cols-2">
                  <Panel
                    title={en ? 'Legacy Formula Keys (Fallback)' : 'Kunci Formula Lama (Sandaran)'}
                    subtitle={en ? 'Empty per-row prices use these' : 'Harga per baris yang kosong guna ini'}
                  >
                    <div className="divide-y divide-border/50">
                      {LEGACY_INKJET_IDS.map((id) => <RateRow key={id} id={id} ctx={rowCtx} />)}
                    </div>
                  </Panel>
                  <Panel title={en ? 'Legacy Banner Keys (Reference Only)' : 'Kunci Banner Lama (Rujukan)'}>
                    <div className="divide-y divide-border/50">
                      {['tarpaulin', 'bunting', 'mesh', 'finish.eyelet', 'finish.rope', 'finish.pole_pocket', 'minimum'].map((k) => (
                        <RateRow key={k} id={`banner.${k}`} ctx={rowCtx} />
                      ))}
                    </div>
                  </Panel>
                </div>
              )}

              {category === 'sticker' && <StickerTileView ctx={rowCtx} />}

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
            </div>
          </div>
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
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="ml-1 bg-amber-500/10 text-amber-800 border-amber-500/30 hover:bg-amber-500/20 dark:text-amber-300"
                onClick={() => setEditedOnly((v) => !v)}
              >
                {editedOnly ? (en ? 'Back to category' : 'Kembali') : (en ? 'Review edited' : 'Semak diubah')}
              </Button>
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
