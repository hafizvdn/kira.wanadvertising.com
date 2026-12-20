import {
  Activity, Briefcase, Clock, Eye, EyeOff, FileImage, Flag, KeyRound, Layers, Loader2, Lock, LogOut, Magnet, Megaphone, Plus,
  Presentation, RectangleHorizontal, RefreshCw, RotateCcw, Save, Search, Settings2, Shirt, ShieldCheck, Signpost, Sticker,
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
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Lang } from '@/lib/i18n'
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
import { COST_FIELDS, costKey, marginOf, marginTone, priceForMargin, tileCostKeys, totalCost } from '@/lib/admin-costs'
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
  /** Sidebar group: the calculator this section prices */
  group: { en: string; ms: string }
  /** Sheet calculator column the tile belongs to */
  calc: AdminCategoryId
  name: { en: string; ms: string }
  tagline: { en: string; ms: string }
  Icon: ComponentType<{ className?: string }>
  color: string
}

const INKJET_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  bunting: Flag, banner: RectangleHorizontal, backdrop: Presentation, billboard: Megaphone, zigzag: Activity,
  poster: FileImage, sticker: Sticker, fabric: Shirt, magnetic: Magnet, general: Settings2,
}

const g = (en: string, ms = en) => ({ en, ms })
const toMeta = (t: (typeof INKJET_TILES)[number], group: TileMeta['group']): TileMeta => ({
  id: t.id, group, calc: (t.id === 'sticker' ? 'sticker' : 'inkjet') as AdminCategoryId,
  name: t.name, tagline: t.sub, Icon: INKJET_ICONS[t.id] ?? Flag, color: t.color,
})
// Sidebar order = the site's calculators: Inkjet (client's tiles), Sticker, Mounting Board, Signboard, Business Essentials, then Quotation.
const TILES: readonly TileMeta[] = [
  ...INKJET_TILES.filter((t) => t.id !== 'sticker').map((t) => toMeta(t, g('Inkjet Printing', 'Cetakan Inkjet'))),
  ...INKJET_TILES.filter((t) => t.id === 'sticker').map((t) => toMeta(t, g('Sticker'))),
  { id: 'board', group: g('Mounting Board'), calc: 'board', name: { en: 'Mounting Board', ms: 'Mounting Board' }, tagline: { en: 'Material × 2–10mm + UV', ms: 'Bahan × 2–10mm + UV' }, Icon: Layers, color: '#2563eb' },
  { id: 'signboard', group: g('Signboard'), calc: 'signboard', name: { en: 'Signboard', ms: 'Signboard' }, tagline: { en: 'Bases & Lightboard', ms: 'Asas & Lightboard' }, Icon: Signpost, color: '#ea580c' },
  { id: 'essentials', group: g('Business Essentials'), calc: 'essentials', name: { en: 'Business Essentials', ms: 'Business Essentials' }, tagline: { en: 'Business Card & 5 Items', ms: 'Kad & 5 Produk Lain' }, Icon: Briefcase, color: '#7c3aed' },
  { id: 'quote', group: g('Quotation', 'Sebut Harga'), calc: 'quote', name: { en: 'Quotation', ms: 'Sebut Harga' }, tagline: { en: 'Validity (Days)', ms: 'Tempoh Sah (Hari)' }, Icon: Clock, color: '#334155' },
]
const TILE_BY_ID = new Map(TILES.map((t) => [t.id, t]))
/** Sections grouped by calculator, in sidebar order. */
const TILE_GROUPS = [...new Set(TILES.map((t) => t.group.en))].map((en) => TILES.filter((t) => t.group.en === en))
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
  deletingId: string | null
  confirmDeleteId: string | null
  onRateChange: (id: string, raw: string) => void
  onNoteChange: (id: string, note: string) => void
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
  // "RM/sqft" is shown as RM ......... /sqft: RM on the left, the per-unit part on the right
  const rm = /^RM(\/.+)?$/.exec(unit)
  const suffix = rm ? (rm[1] ?? '') : unit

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
          'h-9 bg-background text-right text-sm font-bold tabular-nums dark:bg-input/30',
          rm ? 'pl-9' : '',
          suffix ? (rm ? 'pr-12' : 'pr-16') : 'pr-2.5',
          edited && 'border-amber-500 bg-amber-500/[0.08] ring-2 ring-amber-500/20',
          invalid && 'border-destructive ring-2 ring-destructive/20',
        )}
      />
      {rm && <span className="pointer-events-none absolute left-2.5 text-[10px] font-semibold text-muted-foreground">RM</span>}
      {suffix && (
        <span className="pointer-events-none absolute right-2.5 text-[10px] font-semibold text-muted-foreground">
          {suffix}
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

/** Material spec (340gsm, 180micron, 0.8mm) in its own colour so similar panels are easy to tell apart. */
function specTitle(title: string) {
  return title.split(/(\d+(?:\.\d+)?\s?(?:gsm|micron|mm)\b)/i).map((part, i) => (
    i % 2 ? <span key={i} className="text-sky-700 dark:text-sky-300">{part}</span> : part
  ))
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand/30 bg-brand/10 px-4 py-3 text-foreground dark:bg-brand/10">
        <h2 className="text-xs font-extrabold tracking-wider uppercase">{specTitle(title)}</h2>
        {subtitle && <span className="text-[11px] text-muted-foreground">{subtitle}</span>}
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
  good: 'text-emerald-700 dark:text-emerald-300',
  warn: 'text-orange-600 dark:text-orange-300',
  bad: 'text-red-600 dark:text-red-400',
} as const

/** `incomplete`: a print row with material/transport but no ink or supplier cost yet, so the real margin is lower than shown. */
function MarginNote({ price, cost, incomplete }: { price: number | null; cost: number | null; incomplete?: boolean }) {
  const m = marginOf(price, cost)
  if (m === null) return null
  const label = `${(m * 100).toFixed(1)}%`
  if (incomplete) {
    return (
      <div className="mt-0.5 text-[10px] font-bold text-muted-foreground tabular-nums" title="Add the ink / labour cost to see the real margin">
        ≥{label} <span className="font-semibold">· no ink cost</span>
      </div>
    )
  }
  return <div className={cn('mt-0.5 text-[10px] font-bold tabular-nums', TONE_CLS[marginTone(m)])}>{label}</div>
}

/** Margin % under a price that can be typed in: sets the price from the cost (client Admin). Locked read-only while the cost is incomplete. */
function MarginInput({ priceId, price, cost, incomplete, ctx }: { priceId: string; price: number | null; cost: number | null; incomplete: boolean; ctx: RowCtx }) {
  const [text, setText] = useState<string | null>(null)
  if (incomplete || cost === null || !(cost > 0)) return <MarginNote price={price} cost={cost} incomplete={incomplete} />
  const m = marginOf(price, cost)
  const shown = text ?? (m === null ? '' : (m * 100).toFixed(1))
  return (
    <div className="mt-0.5 flex items-center justify-end gap-0.5">
      <input
        type="number"
        inputMode="decimal"
        step="0.1"
        min={0}
        max={99.9}
        value={shown}
        placeholder="%"
        aria-label={ctx.lang === 'en' ? 'Margin % (type to set the price)' : 'Margin % (taip untuk tetapkan harga)'}
        title={ctx.lang === 'en' ? 'Type a margin % to set the price from the cost' : 'Taip margin % untuk tetapkan harga daripada kos'}
        onChange={(e) => {
          setText(e.target.value)
          const next = priceForMargin(cost, parseFloat(e.target.value))
          if (next !== null) ctx.onRateChange(priceId, String(next))
        }}
        onBlur={() => setText(null)}
        className={cn(
          'h-5 w-14 [appearance:textfield] rounded border border-transparent bg-transparent px-1 text-right text-[10px] font-bold tabular-nums hover:border-border focus:border-ring focus:bg-background focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
          m !== null && TONE_CLS[marginTone(m)],
        )}
      />
      <span className="text-[10px] font-bold text-muted-foreground">%</span>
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
  full: [{ en: 'Supplier / Material (RM)', ms: 'Pembekal / Bahan (RM)' }, { en: 'Ink / Transport (RM)', ms: 'Dakwat / Pengangkutan (RM)' }],
  material: [{ en: 'Material (RM)', ms: 'Bahan (RM)' }, { en: 'Transport (RM)', ms: 'Pengangkutan (RM)' }],
} as const

function TilePanelView({ panel, ctx, footer }: { panel: TilePanel; ctx: RowCtx; footer?: ReactNode }) {
  const en = ctx.lang === 'en'
  const modes = panel.groups.flatMap((g) => g.rows.map((r) => r.costs))
  const mode = modes.includes('full') ? 'full' : modes.includes('material') ? 'material' : 'none'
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
              <th className={TH_CLS}>{en ? 'Item' : 'Item'}</th>
              {mode !== 'none' && (
                <>
                  {COST_HEAD[mode].map((h) => <th key={h.en} className={cn(TH_CLS, 'text-right')}>{h[ctx.lang]}</th>)}
                  <th className={cn(TH_CLS, 'text-right')}>{en ? 'Total cost (RM)' : 'Jumlah kos (RM)'}</th>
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
                <td colSpan={cols} className="border-b border-amber-300/60 bg-amber-100 px-3.5 py-1.5 text-[10px] font-extrabold tracking-wider text-amber-900 uppercase dark:bg-amber-500/15 dark:text-amber-200">
                  {g.head[ctx.lang]} · {g.unit[ctx.lang]}
                </td>
              </tr>
              {g.rows.map((r) => {
                const id = r.single ?? r.retail ?? ''
                const label = r.label.en ? r.label[ctx.lang] : (ADMIN_CATALOG_BY_ID.get(id)?.title[ctx.lang] ?? id)
                const rowMode = r.costs
                const cost = rowMode === 'none' ? null : totalCost(COST_FIELDS[rowMode].map((f) => liveValue(ctx, costKey(r.id, f))))
                // Print rows need the supplier cost (outsourced, all-in) or the ink cost; material + transport alone is only part of it
                const incomplete = rowMode === 'full' && liveValue(ctx, costKey(r.id, 'supplier')) === null && liveValue(ctx, costKey(r.id, 'ink')) === null
                const retail = liveValue(ctx, r.single ?? r.retail ?? '')
                const agent = r.single ? retail : r.agent ? liveValue(ctx, r.agent) : null
                const profit = (p: number | null) => (cost === null || p === null ? '—' : money(p - cost))
                return (
                  <tr key={id} className={ZEBRA_TR}>
                    <td className="px-3.5 py-2.5">
                      <div className="text-sm font-semibold">{label}</div>
                      {ctx.advanced && (
                        <code className="text-[10px] text-muted-foreground">{[r.single, r.retail, r.agent].filter(Boolean).join(' · ')}</code>
                      )}
                    </td>
                    {mode !== 'none' && (
                      rowMode === 'none' ? <td colSpan={3} /> : (
                        <>
                          {costCell(r, 0)}
                          {costCell(r, 1)}
                          <td className="px-2 py-2 text-right">
                            <span className="inline-block min-w-16 rounded-md bg-amber-50 px-2 py-1.5 text-sm font-bold tabular-nums dark:bg-amber-500/10">
                              {cost === null ? '—' : cost.toFixed(4).replace(/0{1,2}$/, '')}
                            </span>
                          </td>
                        </>
                      )
                    )}
                    {r.single ? (
                      <td colSpan={2} className="px-3.5 py-2 text-right">
                        <div className="inline-flex items-center gap-2">
                          <span className="text-[10px] text-muted-foreground">{en ? 'Retail & Agent' : 'Retail & Ejen'}</span>
                          <div>
                            <InlineRateInput id={r.single} ctx={ctx} unitOverride={r.unit} />
                            <MarginInput priceId={r.single} price={retail} cost={cost} incomplete={incomplete} ctx={ctx} />
                          </div>
                        </div>
                      </td>
                    ) : (
                      <>
                        <td className="px-3.5 py-2 text-right">
                          {r.retail && <InlineRateInput id={r.retail} ctx={ctx} unitOverride={r.unit} />}
                          {r.retail && <MarginInput priceId={r.retail} price={retail} cost={cost} incomplete={incomplete} ctx={ctx} />}
                        </td>
                        <td className="px-3.5 py-2 text-right">
                          {r.agent && <InlineRateInput id={r.agent} ctx={ctx} unitOverride={r.unit} />}
                          {r.agent && <MarginInput priceId={r.agent} price={agent} cost={cost} incomplete={incomplete} ctx={ctx} />}
                        </td>
                      </>
                    )}
                    {mode !== 'none' && (
                      <td className="px-3.5 py-2 text-right text-xs font-semibold whitespace-nowrap tabular-nums text-muted-foreground">
                        {rowMode === 'none' ? '' : <>{profit(retail)}<br />{profit(agent)}</>}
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

function SubTabs({ tabs, active, onPick }: { tabs: { id: string; label: ReactNode }[]; active: string; onPick: (id: string) => void }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl border border-border/80 bg-card p-1">
      {tabs.map((st) => (
        <button
          key={st.id}
          type="button"
          onClick={() => onPick(st.id)}
          className={cn(
            'cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors',
            active === st.id ? 'bg-brand text-brand-foreground shadow-2xs' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
          )}
        >
          {st.label}
        </button>
      ))}
    </div>
  )
}

type Progress = Record<string, { filled: number; total: number; edited: number }>

function NavCount({ st }: { st: Progress[string] }) {
  return (
    <span className="ml-auto flex shrink-0 items-center gap-1">
      {st.edited > 0 && <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-zinc-950">{st.edited}</span>}
      <span className="text-[10px] font-semibold text-muted-foreground tabular-nums">{st.filled}/{st.total}</span>
    </span>
  )
}

/** Price sections grouped by calculator: a sticky sidebar on wide screens, a grouped dropdown on phones. */
function SectionNav({ lang, active, progress, onPick }: { lang: Lang; active: string; progress: Progress; onPick: (id: string) => void }) {
  const item = (m: TileMeta, top: boolean) => {
    const on = active === m.id
    const Icon = m.Icon
    return (
      <button
        key={m.id}
        type="button"
        onClick={() => onPick(m.id)}
        aria-current={on ? 'page' : undefined}
        style={on ? { backgroundColor: `${m.color}1f`, boxShadow: `inset 3px 0 0 ${m.color}` } : undefined}
        className={cn(
          'flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors',
          top ? 'text-[13px] font-extrabold' : 'text-xs font-semibold',
          on ? 'text-foreground' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
        )}
      >
        <span style={{ color: m.color }} className="shrink-0"><Icon className="size-3.5" /></span>
        <span className="truncate">{top ? m.group[lang] : m.name[lang]}</span>
        <NavCount st={progress[m.id]} />
      </button>
    )
  }
  return (
    <>
      <nav aria-label={lang === 'en' ? 'Price sections' : 'Bahagian harga'} className="sticky top-20 hidden max-h-[calc(100vh-6rem)] space-y-1 overflow-y-auto rounded-2xl border border-border/80 bg-card p-2 lg:block">
        {TILE_GROUPS.map((grp) => grp.length === 1 ? item(grp[0], true) : (
          <div key={grp[0].group.en} className="space-y-0.5 pb-2">
            <div className="px-2.5 pt-1 pb-0.5 text-[13px] font-extrabold text-foreground">{grp[0].group[lang]}</div>
            <div className="ml-2 border-l border-border/70 pl-1">{grp.map((m) => item(m, false))}</div>
          </div>
        ))}
      </nav>
      <div className="mb-4 lg:hidden">
        <Select value={active || undefined} onValueChange={onPick}>
          <SelectTrigger className="h-11 w-full bg-card text-sm font-bold" aria-label={lang === 'en' ? 'Price section' : 'Bahagian harga'}>
            <SelectValue placeholder={lang === 'en' ? 'Search results' : 'Hasil carian'} />
          </SelectTrigger>
          <SelectContent position="popper">
            {TILE_GROUPS.map((grp) => (
              <SelectGroup key={grp[0].group.en}>
                {grp.length > 1 && <SelectLabel>{grp[0].group[lang]}</SelectLabel>}
                {grp.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {grp.length > 1 ? m.name[lang] : m.group[lang]} · {progress[m.id].filled}/{progress[m.id].total}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  )
}

/** One client-style Inkjet tile: numbered tabs, material buttons, then one table per panel. */
function InkjetTileView({ def, ctx, footers }: { def: InkjetTile; ctx: RowCtx; footers: Record<string, ReactNode> }) {
  const [tabId, setTabId] = useState(def.tabs[0]?.id ?? '')
  const [panelId, setPanelId] = useState('all')
  const tab = def.tabs.find((x) => x.id === tabId) ?? def.tabs[0]
  if (!tab) return null
  const shown = panelId === 'all' ? tab.panels : tab.panels.filter((p) => p.id === panelId)
  const allLabel = ALL_LABEL[tab.id] ?? { en: 'All sections', ms: 'Semua bahagian' }
  const en = ctx.lang === 'en'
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
      </div>
      {tab.panels.length > 1 && (
        // All materials at a glance, one tap to filter (replaces the client's header dropdown)
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">{en ? 'Show' : 'Papar'}</span>
          <SubTabs
            tabs={[{ id: 'all', label: allLabel[ctx.lang] }, ...tab.panels.map((p) => ({ id: p.id, label: specTitle(p.title[ctx.lang]) }))]}
            active={panelId}
            onPick={setPanelId}
          />
        </div>
      )}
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
  const [category, setCategory] = useState<string>(TILES[0].id)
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
        <TabsContent value="prices" className="mt-0 space-y-5">
          <div className="lg:grid lg:grid-cols-[244px_minmax(0,1fr)] lg:items-start lg:gap-5">
          <SectionNav
            lang={lang}
            active={query.trim() ? '' : category}
            progress={categoryProgress}
            onPick={(id) => { setCategory(id); setQuery('') }}
          />
          <div className="min-w-0 space-y-5">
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
