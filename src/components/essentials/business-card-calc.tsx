import { ArrowLeft, HelpCircle, RotateCcw, Save, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { CalcLayout, Section } from '@/components/calc/calc-layout'
import { PreviewCard } from '@/components/calc/preview-card'
import { QuoteActions } from '@/components/calc/quote-actions'
import { Stats, TotalCard } from '@/components/calc/total-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useI18n } from '@/lib/i18n-context'
import {
  BC_BEST_SELLERS, BC_CATEGORIES, BC_CORNER_CHOICES, BC_DESIGN_FEES_SEN, BC_FOIL_COLOURS, BC_FROSTED_STOCK,
  BC_OTHER_PAPERS, BC_PACKAGES, BC_QUANTITIES, clearBcDraftState, defaultBcState, deriveBcSpec, formatCornerLabel,
  formatSizeOption, loadBcDraftState, loadBcSavedPrices, orientedSize, saveBcDraftState, saveBcSavedPrices,
  type BcCategory, type BcDesignOption, type BcFoilColour, type BcOrientation, type BcSavedPriceMap, type BcSpecState,
} from '@/lib/pricing/business-card'
import { ESSENTIAL_PRODUCTS } from '@/lib/pricing/essentials'
import type { QuoteLine } from '@/lib/quote'
import { go } from '@/lib/router'
import { money } from '@/lib/units'
import { cn } from '@/lib/utils'
import { BusinessCardV73Preview, HotStampingGuideDialog } from './business-card-preview'

const fmtNum = (n: number) => new Intl.NumberFormat('en-MY').format(n)
const senToRm = (sen: number | null | undefined) => (sen == null ? '—' : money(sen / 100))
const toSen = (raw: string) => {
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0
}

const EMPTY_SENTINEL = '__empty__'

interface SelectOpt {
  value: string
  label: string
  badge?: string
}

function ShadSelect({
  id,
  value,
  placeholder,
  disabled,
  options,
  onChange,
}: {
  id: string
  value: string
  placeholder?: string
  disabled?: boolean
  options: readonly SelectOpt[]
  onChange: (v: string) => void
}) {
  const hasEmptyOpt = options.some((o) => o.value === '')
  const selectVal = value === '' ? (hasEmptyOpt ? EMPTY_SENTINEL : '') : value
  return (
    <Select
      value={selectVal}
      disabled={disabled}
      onValueChange={(v) => onChange(v === EMPTY_SENTINEL ? '' : v)}
    >
      <SelectTrigger id={id} className="h-11 w-full bg-card text-sm data-[size=default]:h-11 dark:bg-input/30">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((o) => (
          <SelectItem key={o.value || EMPTY_SENTINEL} value={o.value === '' ? EMPTY_SENTINEL : o.value} className="py-2 text-sm">
            <span className="flex items-center gap-2">
              <span>{o.label}</span>
              {o.badge && (
                <Badge variant="outline" className="border-rose-500/40 bg-rose-500/10 px-1.5 py-0 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                  {o.badge}
                </Badge>
              )}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function PillRadioGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string
  value: T
  options: readonly { value: T; label: string; dotHex?: string }[]
  onChange: (v: T) => void
  disabled?: boolean
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = value === o.value
        return (
          <Button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            variant={active ? 'default' : 'outline'}
            size="sm"
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-9 gap-1.5 px-2.5 text-xs font-semibold',
              !active && 'bg-background text-foreground hover:border-brand/60',
            )}
          >
            {o.dotHex && (
              <span
                className="inline-block size-3.5 rounded-full border border-black/25"
                style={{ backgroundColor: o.dotHex }}
                aria-hidden="true"
              />
            )}
            <span>{o.label}</span>
          </Button>
        )
      })}
    </div>
  )
}

export function BusinessCardCalculator() {
  const { lang, t } = useI18n()
  const ms = lang === 'ms'

  const [spec, setSpec] = useState<BcSpecState>(loadBcDraftState)
  const [savedPrices, setSavedPrices] = useState<BcSavedPriceMap>(loadBcSavedPrices)
  const [stampingDialogOpen, setStampingDialogOpen] = useState(false)

  // Persist current form selections across browser refresh until Reset is clicked
  useEffect(() => {
    saveBcDraftState(spec)
  }, [spec])

  // Editable draft inputs in 02 Pricing (keyed by spec key so switching spec resets cleanly to found price)
  const derived = useMemo(() => deriveBcSpec(spec, savedPrices), [spec, savedPrices])
  const [rateDrafts, setRateDrafts] = useState<{
    key: string | null
    base: string
    extra: string
    design: string
  }>({ key: null, base: '', extra: '', design: '' })

  const syncedDrafts = useMemo(() => {
    if (rateDrafts.key === derived.key) return rateDrafts
    const p = derived.price
    return {
      key: derived.key,
      base: p ? String(p.base / 100) : '',
      extra: p && derived.hasExtra ? String(p.extra / 100) : '',
      design: p && p.design > 0 ? String(p.design / 100) : '',
    }
  }, [rateDrafts, derived.key, derived.price, derived.hasExtra])

  const setDraft = (patch: Partial<{ base: string; extra: string; design: string }>) => {
    setRateDrafts({ ...syncedDrafts, ...patch, key: derived.key })
  }

  // Category switch (matches v73 defaults per category)
  const changeCategory = (nextCat: BcCategory) => {
    setSpec((prev) => {
      const nextPlastic = nextCat === 'Plastic Card'
      const nextStd = nextCat === 'Standard Card'
      const prevPlastic = prev.category === 'Plastic Card'
      return {
        ...prev,
        category: nextCat,
        stock: nextPlastic ? BC_FROSTED_STOCK : nextStd ? '' : BC_OTHER_PAPERS[0],
        size: nextPlastic ? '89 × 54 mm' : prevPlastic ? '' : prev.size,
        sides: nextPlastic ? 'plastic-4c' : '1 muka',
        surface: nextPlastic ? 'Tiada' : nextStd ? '' : 'Varnis gloss',
        spotUV: '',
        packageCount: nextStd ? prev.packageCount : 1,
      }
    })
  }

  const resetAll = () => {
    clearBcDraftState()
    setSpec(defaultBcState())
    setRateDrafts({ key: null, base: '', extra: '', design: '' })
    toast.success(ms ? 'Borang dikosongkan ke tetapan asal.' : 'Reset to default.')
  }

  // Orientation change (auto-swaps custom H/W when valid, matching v73)
  const changeOrientation = (nextOri: BcOrientation) => {
    setSpec((prev) => {
      if (prev.size === 'custom' && derived.customValid) {
        const [w, h] = orientedSize(Number(prev.customH), Number(prev.customW), nextOri)
        return { ...prev, orientation: nextOri, customH: String(h), customW: String(w) }
      }
      return { ...prev, orientation: nextOri }
    })
  }

  // Compute live totals (combining found/saved price + live manual design fee, matching v73)
  const manualDesignSen = syncedDrafts.design.trim() !== '' ? toSen(syncedDrafts.design) : 0
  const designFeeSen = BC_DESIGN_FEES_SEN[spec.designOption] + manualDesignSen
  const activePrice = derived.price
  const totalSen = activePrice ? activePrice.base + activePrice.extra + designFeeSen : null
  const perCardRm = totalSen !== null && derived.totalCards ? totalSen / 100 / derived.totalCards : null

  const saveCustomPackagePrice = (e: FormEvent) => {
    e.preventDefault()
    if (!derived.key) return
    if (syncedDrafts.base.trim() === '' || !Number.isFinite(Number(syncedDrafts.base)) || Number(syncedDrafts.base) < 0) {
      toast.error(ms ? 'Masukkan harga pakej yang sah.' : 'Enter a valid package price.')
      return
    }
    const next: BcSavedPriceMap = {
      ...savedPrices,
      [derived.key]: {
        base: toSen(syncedDrafts.base),
        extra: derived.hasExtra ? toSen(syncedDrafts.extra) : 0,
        design: toSen(syncedDrafts.design),
      },
    }
    setSavedPrices(next)
    const ok = saveBcSavedPrices(next)
    toast.success(ok
      ? (ms ? 'Harga pakej disimpan dalam pelayar ini.' : 'Package price saved in this browser.')
      : (ms ? 'Harga digunakan untuk sesi ini sahaja.' : 'Changes apply for this session.'))
  }

  const removeCustomPackagePrice = () => {
    if (!derived.key || !Object.hasOwn(savedPrices, derived.key)) return
    const next = { ...savedPrices }
    delete next[derived.key]
    setSavedPrices(next)
    saveBcSavedPrices(next)
    setRateDrafts({ key: null, base: '', extra: '', design: '' })
    toast.success(ms ? 'Harga pakej yang disimpan dipadam.' : 'Saved package price removed.')
  }

  // Summary & QuoteLine
  const paperLabel = derived.stockOptions.find((o) => o.value === spec.stock)?.label ?? spec.stock
  const sidesLabel = derived.sideOptions.find((o) => o.value === spec.sides)?.label ?? spec.sides
  const surfaceLabel = derived.surfaceOptions.find((o) => o.value === derived.effectiveSurface)?.label ?? derived.effectiveSurface
  const designOptionLabel =
    spec.designOption === 'one' ? (ms ? '1 Muka' : 'One Sided') :
    spec.designOption === 'double' ? (ms ? '2 Muka' : 'Double Sided') :
    (ms ? 'Tiada' : 'None')

  const summaryParts = [
    spec.category,
    derived.sizeLabel,
    spec.orientation,
    `${ms ? 'Rekaan' : 'Design'}: ${designOptionLabel}`,
    paperLabel,
    sidesLabel,
    ...(derived.surfaceVisible ? [surfaceLabel] : []),
    !spec.quantity
      ? (ms ? 'Kuantiti belum dipilih' : 'Quantity pending')
      : derived.multiDesign
        ? `${fmtNum(Number(spec.quantity))} ${ms ? 'kad / rekaan' : 'cards / design'}`
        : `${fmtNum(Number(spec.quantity))} ${ms ? 'kad' : 'cards'}`,
    ...(derived.multiDesign && derived.totalCards != null
      ? [`${fmtNum(derived.designs)} ${ms ? 'rekaan' : 'designs'}`, `${fmtNum(derived.totalCards)} ${ms ? 'jumlah kad' : 'cards total'}`]
      : []),
  ]

  const quoteLine: QuoteLine | null = totalSen !== null && derived.totalCards ? {
    item: `${ms ? 'Kad Perniagaan' : 'Business Card'} (${spec.category})`,
    spec: [
      `${ms ? 'Saiz' : 'Size'}: ${derived.sizeLabel} (${spec.orientation})`,
      `${ms ? 'Kertas' : 'Paper'}: ${paperLabel}`,
      `${ms ? 'Cetakan' : 'Print'}: ${sidesLabel}${derived.surfaceVisible ? ` · ${surfaceLabel}` : ''}`,
      ...(derived.extraLabels.length > 0 ? [`${ms ? 'Kemasan' : 'Finishing'}: ${derived.extraLabels.join(' · ')}`] : []),
      ...(designFeeSen > 0 ? [`${ms ? 'Caj Rekaan' : 'Design fee'}: ${senToRm(designFeeSen)}`] : []),
      ...(derived.multiDesign ? [`${ms ? 'Pakej' : 'Package'}: ${derived.designs} In 1 (${fmtNum(Number(spec.quantity))} × ${derived.designs})`] : []),
    ],
    qty: derived.totalCards,
    unitPrice: perCardRm ?? 0,
    total: totalSen / 100,
  } : null

  const actions = <QuoteActions line={quoteLine} />

  const topBar = (
    <div className="mb-4 flex flex-col gap-2.5 lg:mb-5">
      <button
        type="button"
        onClick={() => go('essentials')}
        className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        {t.beBackPicker}
      </button>
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
        {ESSENTIAL_PRODUCTS.map((p) => {
          const active = p.id === 'business_card'
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => go('essentials', p.id)}
              className={cn(
                'h-8 shrink-0 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors',
                active
                  ? 'border-violet-600 bg-violet-600 text-white shadow-2xs dark:border-violet-400 dark:bg-violet-500 dark:text-white'
                  : 'border-border/80 bg-card text-muted-foreground hover:border-violet-500/50 hover:text-foreground',
              )}
            >
              {p.shortName[lang]}
            </button>
          )
        })}
      </div>
    </div>
  )

  const foilOptions = BC_FOIL_COLOURS.map((c) => ({ value: c.name, label: c.name, dotHex: c.hex }))

  return (
    <>
      <CalcLayout
        route="essentials"
        title={ms ? 'Kad Perniagaan' : 'Business Card'}
        subtitle={ms
          ? 'Kira harga cetakan kad perniagaan mengikut kategori, saiz, kertas, kemasan & kuantiti.'
          : 'Calculate business card printing prices by category, size, paper, finishing & quantity.'}
        topBar={topBar}
        total={
          <TotalCard
            total={totalSen !== null ? totalSen / 100 : null}
            perPiece={perCardRm}
            perPieceDp={3}
            pending={derived.pendingMessage}
            emptyTotalLabel={derived.custom ? (ms ? 'Sila dapatkan sebut harga' : 'Please get a quote') : undefined}
            formula={
              activePrice && derived.totalCards
                ? `${senToRm(activePrice.base)}${activePrice.extra > 0 ? ` + ${senToRm(activePrice.extra)}` : ''}${designFeeSen > 0 ? ` + ${senToRm(designFeeSen)} ${ms ? 'rekaan' : 'design'}` : ''} · ${fmtNum(derived.totalCards)} ${ms ? 'kad' : 'cards'}`
                : undefined
            }
            notices={[
              totalSen !== null && designFeeSen > 0 && (ms ? 'Termasuk Rekaan' : 'Including Designs'),
              derived.isCustomSavedPrice && (ms ? 'Harga khas disimpan' : 'Custom saved price'),
              derived.multiDesign && `${derived.designs} In 1`,
            ].filter(Boolean) as string[]}
            actions={actions}
          />
        }
        actions={actions}
        form={
          <Section
            n="01"
            title={t.secSpec}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetAll}
                className="h-8 gap-1.5 bg-card px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" />
                {ms ? 'Set Semula' : 'Reset'}
              </Button>
            }
          >
            {/* GENERAL BAND */}
            <div className="col-span-2 rounded-lg border border-brand/35 bg-cream px-3 py-1.5 text-xs font-bold text-cream-foreground">
              {ms ? 'Umum (General)' : 'General'}
            </div>

            {/* Category */}
            <fieldset disabled={derived.lockedBySize} className="col-span-2 grid gap-1.5 disabled:opacity-55">
              <Label className="text-xs font-medium text-muted-foreground">
                {ms ? 'Kategori' : 'Category'} <span className="text-rose-600">*</span>
              </Label>
              <PillRadioGroup
                label="Category"
                value={spec.category}
                disabled={derived.lockedBySize}
                options={BC_CATEGORIES.map((c) => ({ value: c, label: c }))}
                onChange={changeCategory}
              />
            </fieldset>

            {/* Size */}
            <div className="col-span-2 grid gap-1.5">
              <Label htmlFor="bc-size" className="text-xs font-medium text-muted-foreground">
                {ms ? 'Saiz' : 'Size'} <span className="text-rose-600">*</span>
              </Label>
              <ShadSelect
                id="bc-size"
                value={spec.size}
                placeholder={ms ? '-- Pilih Saiz --' : '-- Select Size --'}
                options={derived.sizeOptions
                  .filter((s) => s !== '')
                  .map((s) => ({
                    value: s,
                    label: formatSizeOption(s, ms ? '-- Pilih Saiz --' : '-- Select Size --', ms ? 'Lain-lain (Saiz Khas)' : 'Other (Custom Size)'),
                  }))}
                onChange={(v) => setSpec((p) => ({ ...p, size: v }))}
              />
              {derived.custom && (
                <p className="text-[11px] italic text-rose-700/85 dark:text-rose-300/85">
                  {ms
                    ? 'Masukkan tinggi dan lebar dalam mm. Dimensi laras automatik ikut orientasi.'
                    : 'Enter the height and width in mm. Dimensions adjust automatically to the selected orientation.'}
                </p>
              )}
            </div>

            {/* Custom Size Inputs */}
            {derived.custom && (
              <div className="col-span-2 grid grid-cols-2 gap-3 rounded-xl border border-border/80 bg-muted/35 p-3">
                <div className="grid gap-1">
                  <Label htmlFor="bc-custom-h" className="text-[11px] text-muted-foreground">
                    {derived.standard
                      ? (spec.orientation === 'Portrait' ? 'Height (40–89 mm)' : 'Height (40–54 mm)')
                      : 'Height (mm)'}
                  </Label>
                  <div className="flex items-center gap-1.5">
                    <Input
                      id="bc-custom-h"
                      type="number"
                      step="0.01"
                      min={derived.standard ? 40 : 0.01}
                      max={derived.standard ? 89 : undefined}
                      value={spec.customH}
                      onChange={(e) => setSpec((p) => ({ ...p, customH: e.target.value }))}
                      className="h-9 bg-card text-sm tabular-nums"
                    />
                    <span className="text-xs text-muted-foreground">mm</span>
                  </div>
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="bc-custom-w" className="text-[11px] text-muted-foreground">
                    {derived.standard
                      ? (spec.orientation === 'Portrait' ? 'Width (40–54 mm)' : 'Width (40–89 mm)')
                      : 'Width (mm)'}
                  </Label>
                  <div className="flex items-center gap-1.5">
                    <Input
                      id="bc-custom-w"
                      type="number"
                      step="0.01"
                      min={derived.standard ? 40 : 0.01}
                      max={derived.standard ? 89 : undefined}
                      value={spec.customW}
                      onChange={(e) => setSpec((p) => ({ ...p, customW: e.target.value }))}
                      aria-invalid={derived.wrongEqualDims || undefined}
                      className="h-9 bg-card text-sm tabular-nums"
                    />
                    <span className="text-xs text-muted-foreground">mm</span>
                  </div>
                </div>
                {derived.wrongEqualDims && (
                  <p className="col-span-2 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    {ms ? 'Tinggi dan lebar mesti berbeza untuk Standard Card.' : 'Height and width must be different for Standard Card.'}
                  </p>
                )}
                {derived.invalidCustomDims && (
                  <p className="col-span-2 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    {derived.standard
                      ? (ms ? 'Sisi pendek mesti 40–54 mm dan sisi panjang 40–89 mm.' : 'The shorter side must be 40–54 mm and the longer side must be 40–89 mm.')
                      : (ms ? 'Masukkan dimensi sah dalam mm.' : 'Enter valid dimensions in mm.')}
                  </p>
                )}
              </div>
            )}

            {/* Orientation */}
            <div className="col-span-2 grid gap-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                {ms ? 'Orientasi' : 'Orientation'} <span className="text-rose-600">*</span>
              </Label>
              <PillRadioGroup
                label="Orientation"
                value={spec.orientation}
                disabled={derived.lockedBySize}
                options={[
                  { value: 'Landscape', label: ms ? 'Melintang (Landscape)' : 'Landscape' },
                  { value: 'Portrait', label: ms ? 'Menegak (Portrait)' : 'Portrait' },
                ]}
                onChange={changeOrientation}
              />
            </div>

            {/* Rest of General fields (locked if custom size invalid) */}
            <fieldset disabled={derived.lockedBySize} className="col-span-2 grid grid-cols-2 gap-x-3.5 gap-y-3.5 disabled:opacity-55">
              {/* Design Fee selector */}
              <div className="col-span-2 grid gap-1.5">
                <Label htmlFor="bc-design-opt" className="text-xs font-medium text-muted-foreground">
                  {ms ? 'Rekaan (Design)' : 'Design'}
                </Label>
                <ShadSelect
                  id="bc-design-opt"
                  value={spec.designOption}
                  disabled={derived.lockedBySize}
                  options={[
                    { value: 'none', label: ms ? 'Tiada' : 'None' },
                    { value: 'one', label: ms ? '1 Muka' : 'One Sided' },
                    { value: 'double', label: ms ? '2 Muka' : 'Double Sided' },
                  ]}
                  onChange={(v) => setSpec((p) => ({ ...p, designOption: v as BcDesignOption }))}
                />
              </div>

              {/* Paper */}
              <div className="col-span-2 grid gap-1.5">
                <Label htmlFor="bc-stock" className="text-xs font-medium text-muted-foreground">
                  {ms ? 'Kertas' : 'Paper'} <span className="text-rose-600">*</span>
                </Label>
                <ShadSelect
                  id="bc-stock"
                  value={spec.stock}
                  disabled={derived.lockedBySize}
                  placeholder={ms ? '-- Pilih Kertas --' : '-- Select Paper --'}
                  options={derived.stockOptions.filter((o) => o.value !== '')}
                  onChange={(v) => setSpec((p) => ({ ...p, stock: v }))}
                />
              </div>

              {/* Print Colour */}
              <div className="col-span-2 grid gap-1.5">
                <Label htmlFor="bc-sides" className="text-xs font-medium text-muted-foreground">
                  {ms ? 'Warna Cetakan' : 'Print Colour'} <span className="text-rose-600">*</span>
                </Label>
                <ShadSelect
                  id="bc-sides"
                  value={spec.sides}
                  disabled={derived.lockedBySize}
                  options={derived.sideOptions}
                  onChange={(v) => setSpec((p) => ({ ...p, sides: v }))}
                />
              </div>

              {/* Paper Lamination / Surface finish */}
              {derived.surfaceVisible && (
                <div className="col-span-2 grid gap-1.5">
                  <Label htmlFor="bc-surface" className="text-xs font-medium text-muted-foreground">
                    {derived.standard ? (ms ? 'Laminasi Kertas' : 'Paper Lamination') : (ms ? 'Kemasan Permukaan' : 'Surface finish')} <span className="text-rose-600">*</span>
                  </Label>
                  <ShadSelect
                    id="bc-surface"
                    value={derived.effectiveSurface}
                    disabled={derived.lockedBySize}
                    placeholder={ms ? '-- Pilih Laminasi Kertas --' : '-- Select Paper Lamination --'}
                    options={derived.surfaceOptions.filter((o) => o.value !== '')}
                    onChange={(v) => setSpec((p) => ({ ...p, surface: v }))}
                  />
                </div>
              )}

              {/* Silkscreen Spot UV (Standard Card) */}
              {derived.standard && (
                <div className="col-span-2 grid gap-1.5">
                  <Label htmlFor="bc-spot-uv" className="text-xs font-medium text-muted-foreground">
                    Silkscreen Spot UV
                  </Label>
                  <ShadSelect
                    id="bc-spot-uv"
                    value={derived.effectiveSpotUV}
                    disabled={derived.lockedBySize || !derived.spotAvailable}
                    options={derived.spotOptions}
                    onChange={(v) => setSpec((p) => ({ ...p, spotUV: v as '' | 'Front' | 'Both sides' }))}
                  />
                  <p className="text-[11px] italic leading-relaxed text-rose-700/85 dark:text-rose-300/85">
                    {ms
                      ? 'Tersedia dengan Matte Lamination (Both) pada Gloss Art Card 250gsm / 310gsm. Kuantiti: 300, 500, 1,000–10,000. Tidak serasi dengan Embossing.'
                      : 'Available with Matte Lamination (Both Sides) on Gloss Art Card 250gsm or 310gsm. Quantities: 300, 500, and 1,000–10,000. Incompatible with Embossing.'}
                  </p>
                </div>
              )}

              {/* Quantity */}
              <div className="col-span-2 grid gap-1.5">
                <Label htmlFor="bc-qty" className="text-xs font-medium text-muted-foreground">
                  {derived.multiDesign
                    ? (ms ? 'Kuantiti setiap rekaan' : 'Quantity per design')
                    : t.quantity} <span className="text-rose-600">*</span>
                </Label>
                <ShadSelect
                  id="bc-qty"
                  value={spec.quantity}
                  disabled={derived.lockedBySize}
                  placeholder={ms ? '-- Pilih Kuantiti --' : '-- Select Quantity --'}
                  options={BC_QUANTITIES.map((q) => ({
                    value: String(q),
                    label: fmtNum(q),
                    badge: BC_BEST_SELLERS.includes(q) ? 'Best Seller' : undefined,
                  }))}
                  onChange={(v) => setSpec((p) => ({ ...p, quantity: v }))}
                />
                {derived.standard && (
                  <p className="text-[11px] italic text-rose-700/85 dark:text-rose-300/85">
                    {ms
                      ? 'Kuantiti Spot UV: 300, 500, dan 1,000 hingga 10,000 (gandaan 1,000).'
                      : 'Spot UV quantities: 300, 500, and 1,000 to 10,000 in steps of 1,000.'}
                  </p>
                )}
              </div>

              {/* Package (1-10 In 1, Standard Card) */}
              {derived.standard && (
                <div className="col-span-2 grid gap-1.5">
                  <Label htmlFor="bc-package" className="text-xs font-medium text-muted-foreground">
                    {ms ? 'Pakej Rekaan' : 'Package'} <span className="text-rose-600">*</span>
                  </Label>
                  <ShadSelect
                    id="bc-package"
                    value={String(spec.packageCount)}
                    disabled={derived.lockedBySize}
                    options={BC_PACKAGES.map((n) => ({
                      value: String(n),
                      label: n === 1 ? 'Normal (1 Design)' : `${n} In 1 (${n} Designs)`,
                    }))}
                    onChange={(v) => setSpec((p) => ({ ...p, packageCount: Number(v) }))}
                  />
                  <p className="text-[11px] italic leading-relaxed text-rose-700/85 dark:text-rose-300/85">
                    {ms
                      ? 'Tempah beberapa set dengan rekaan berbeza. Setiap set guna spesifikasi sama (saiz, kertas, kuantiti & Spot UV).'
                      : 'Order multiple sets with different designs. Each set uses the same specifications, including size, paper, quantity and Spot UV.'}
                  </p>
                </div>
              )}

              {/* Plastic / non-standard hint */}
              {derived.plastic && (
                <p className="col-span-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-800 dark:text-sky-200">
                  {ms
                    ? 'Proses: 3 hari bekerja (tidak termasuk hari tempahan & terima). Tutup tempahan: 1 pm.'
                    : 'Processing: 3 days, excluding order and receipt days. Cut-off: 1 pm.'}
                </p>
              )}

              {/* OPTIONAL FINISHING BAND */}
              <div className="col-span-2 mt-2 rounded-lg border border-brand/35 bg-cream px-3 py-1.5 text-xs font-bold text-cream-foreground">
                {ms ? 'Kemasan Pilihan (Optional Finishing)' : 'Optional Finishing'}
              </div>

              {derived.standard ? (
                <>
                  {/* 1. Hot Stamping */}
                  <div className="col-span-2 grid gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="bc-stamping" className="text-xs font-medium text-muted-foreground">
                        Hot Stamping
                      </Label>
                      <button
                        type="button"
                        onClick={() => setStampingDialogOpen(true)}
                        aria-label="Show hot stamping examples"
                        title={ms ? 'Lihat contoh warna foil' : 'Show hot stamping foil colours'}
                        className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full bg-brand px-2 text-[11px] font-bold text-brand-foreground transition-opacity hover:opacity-90"
                      >
                        <HelpCircle className="size-3.5" />
                        <span>{ms ? 'Contoh' : 'Guide'}</span>
                      </button>
                    </div>
                    <ShadSelect
                      id="bc-stamping"
                      value={derived.activeStampingMode.label}
                      disabled={derived.lockedBySize}
                      options={derived.stampingModes.map((m) => ({ value: m.label, label: m.label }))}
                      onChange={(v) => setSpec((p) => ({ ...p, hotStamping: v }))}
                    />
                    <p className="text-[11px] italic text-rose-700/85 dark:text-rose-300/85">
                      {ms
                        ? '6 warna: Gold, Silver, Green, Blue, Black & Red. Bahagian Belakang perlukan Gloss Art Card.'
                        : '6 colours: Gold, Silver, Green, Blue, Black & Red. Options with Back side require Gloss Art Card.'}
                    </p>

                    {(derived.activeStampingMode.front > 0 || derived.activeStampingMode.back > 0) && (
                      <div className="mt-1 space-y-2.5 rounded-xl border border-brand/35 bg-cream/60 p-3">
                        {derived.activeStampingMode.front >= 1 && (
                          <div className="space-y-1">
                            <div className="text-[11px] font-semibold text-foreground">Front — Colour 1</div>
                            <PillRadioGroup
                              label="Front colour 1"
                              value={spec.foilFront1}
                              options={foilOptions}
                              onChange={(v) => setSpec((p) => ({ ...p, foilFront1: v }))}
                            />
                          </div>
                        )}
                        {derived.activeStampingMode.front >= 2 && (
                          <div className="space-y-1">
                            <div className="text-[11px] font-semibold text-foreground">Front — Colour 2</div>
                            <PillRadioGroup
                              label="Front colour 2"
                              value={spec.foilFront2}
                              options={foilOptions}
                              onChange={(v) => setSpec((p) => ({ ...p, foilFront2: v }))}
                            />
                          </div>
                        )}
                        {derived.activeStampingMode.back >= 1 && (
                          <div className="space-y-1">
                            <div className="text-[11px] font-semibold text-foreground">Back — Colour 1</div>
                            <PillRadioGroup
                              label="Back colour 1"
                              value={spec.foilBack1}
                              options={foilOptions}
                              onChange={(v) => setSpec((p) => ({ ...p, foilBack1: v }))}
                            />
                          </div>
                        )}
                        {derived.activeStampingMode.back >= 2 && (
                          <div className="space-y-1">
                            <div className="text-[11px] font-semibold text-foreground">Back — Colour 2</div>
                            <PillRadioGroup
                              label="Back colour 2"
                              value={spec.foilBack2}
                              options={foilOptions}
                              onChange={(v) => setSpec((p) => ({ ...p, foilBack2: v }))}
                            />
                          </div>
                        )}
                        <div className="flex items-center justify-between rounded-lg bg-card/80 px-2.5 py-1.5 text-[11px]">
                          <span className="font-semibold text-muted-foreground">Hot Stamping Block</span>
                          <span className="font-bold text-foreground">None</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 2. Round Corner (15 patterns R6mm) */}
                  <div className="col-span-2 grid gap-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Round Corner</Label>
                    <PillRadioGroup
                      label="Round corner"
                      value={spec.roundCorner}
                      options={[
                        { value: 'no', label: ms ? 'Tiada' : 'No Round Corner' },
                        { value: 'yes', label: ms ? 'Bucu Bulat (R6 mm)' : 'Required Round Corner' },
                      ]}
                      onChange={(v) => setSpec((p) => ({ ...p, roundCorner: v }))}
                    />
                    {spec.roundCorner === 'yes' && (
                      <div className="mt-1 grid gap-1">
                        <Label htmlFor="bc-corner-pattern" className="text-[11px] text-muted-foreground">
                          Rounded corners (R6 mm)
                        </Label>
                        <ShadSelect
                          id="bc-corner-pattern"
                          value={spec.cornerPattern}
                          disabled={derived.lockedBySize}
                          options={BC_CORNER_CHOICES.map((c) => ({ value: c, label: formatCornerLabel(c) }))}
                          onChange={(v) => setSpec((p) => ({ ...p, cornerPattern: v }))}
                        />
                        <p className="text-[11px] italic leading-relaxed text-rose-700/85 dark:text-rose-300/85">
                          {ms
                            ? 'Nota: Ini ialah kedudukan sebenar bucu bulat (Depan), sama ada menegak atau melintang. Tiada putaran diperlukan.'
                            : 'Note: This is the actual round corner position (Front), for either portrait or landscape. No rotation required.'}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* 3. Hole Punching */}
                  <div className="col-span-2 grid gap-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Hole Punching</Label>
                    <PillRadioGroup
                      label="Hole punching"
                      value={spec.holePunching}
                      options={[
                        { value: 'no', label: ms ? 'Tiada' : 'No Hole Punching' },
                        { value: '3 mm', label: 'Diameter 3mm' },
                        { value: '5 mm', label: 'Diameter 5mm' },
                      ]}
                      onChange={(v) => setSpec((p) => ({ ...p, holePunching: v }))}
                    />
                    <p className="text-[11px] italic text-rose-700/85 dark:text-rose-300/85">
                      {ms ? '1 lubang pada kedudukan tetap di sisi pendek.' : '1 hole at fixed position on shorter side.'}
                    </p>
                  </div>

                  {/* 4. Embossing (hidden when Spot UV active) */}
                  {!derived.effectiveSpotUV && (
                    <div className="col-span-2 grid gap-1.5">
                      <Label htmlFor="bc-emboss" className="text-xs font-medium text-muted-foreground">Embossing</Label>
                      <ShadSelect
                        id="bc-emboss"
                        value={derived.effectiveEmbossing}
                        disabled={derived.lockedBySize || !derived.canEmboss}
                        options={[
                          { value: 'Not Required', label: 'Not Required' },
                          ...(derived.canEmboss
                            ? [{ value: 'Front', label: 'Front' }, { value: 'Back', label: 'Back' }]
                            : []),
                        ]}
                        onChange={(v) => setSpec((p) => ({ ...p, embossing: v as 'Not Required' | 'Front' | 'Back' }))}
                      />
                      <p className="text-[11px] italic leading-relaxed text-rose-700/85 dark:text-rose-300/85">
                        {ms
                          ? 'Satu muka sahaja (Front/Back). Tersedia pada Gloss Art 250/310, Linen 240, Super White 250 & Suwen 240. Tidak serasi dengan Spot UV. +1 hari produksi (cut-off 6 pm).'
                          : 'One side only: Front or Back. Available on Gloss Art Card 250/310gsm, Linen 240gsm, Super White 250gsm & Suwen 240gsm. Incompatible with Spot UV. Adds 1 production day (cut-off 6 pm).'}
                      </p>
                    </div>
                  )}
                </>
              ) : (
                /* Non-Standard (Fold / Die-Cut / Plastic) single Add-on */
                <>
                  <div className="col-span-2 grid gap-1.5">
                    <Label htmlFor="bc-legacy-extra" className="text-xs font-medium text-muted-foreground">
                      {ms ? 'Tambahan (Add-on)' : 'Add-on'}
                    </Label>
                    <ShadSelect
                      id="bc-legacy-extra"
                      value={derived.effectiveLegacyExtra}
                      disabled={derived.lockedBySize}
                      options={derived.legacyExtras.map((ex) => ({
                        value: ex,
                        label: ex === 'Tiada' ? (ms ? 'Tiada' : 'None') : ex,
                      }))}
                      onChange={(v) => setSpec((p) => ({
                        ...p,
                        legacyExtra: v as BcSpecState['legacyExtra'],
                      }))}
                    />
                  </div>

                  {derived.effectiveLegacyExtra === 'Hot Stamping' && (
                    <>
                      <div className="col-span-2 grid gap-1.5">
                        <Label htmlFor="bc-legacy-side" className="text-xs font-medium text-muted-foreground">Add-on side</Label>
                        <ShadSelect
                          id="bc-legacy-side"
                          value={derived.legacySideOptions.includes(spec.legacySide) ? spec.legacySide : 'Front'}
                          disabled={derived.lockedBySize}
                          options={derived.legacySideOptions.map((s) => ({ value: s, label: s }))}
                          onChange={(v) => setSpec((p) => ({ ...p, legacySide: v as BcSpecState['legacySide'] }))}
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <Label htmlFor="bc-legacy-foil" className="text-xs font-medium text-muted-foreground">Foil colour</Label>
                        <ShadSelect
                          id="bc-legacy-foil"
                          value={spec.legacyFoil}
                          disabled={derived.lockedBySize}
                          options={BC_FOIL_COLOURS.map((c) => ({ value: c.name, label: c.name }))}
                          onChange={(v) => setSpec((p) => ({ ...p, legacyFoil: v as BcFoilColour }))}
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <Label htmlFor="bc-legacy-foil2" className="text-xs font-medium text-muted-foreground">Second foil</Label>
                        <ShadSelect
                          id="bc-legacy-foil2"
                          value={spec.legacySecondFoil}
                          disabled={derived.lockedBySize}
                          options={[
                            { value: 'None', label: 'None' },
                            ...BC_FOIL_COLOURS.filter((c) => c.name !== spec.legacyFoil).map((c) => ({ value: c.name, label: c.name })),
                          ]}
                          onChange={(v) => setSpec((p) => ({ ...p, legacySecondFoil: v as 'None' | BcFoilColour }))}
                        />
                      </div>
                    </>
                  )}

                  {derived.effectiveLegacyExtra === 'Round Corner' && (
                    <div className="col-span-2 grid gap-1.5">
                      <Label htmlFor="bc-legacy-corner" className="text-xs font-medium text-muted-foreground">
                        Rounded corners (R6 mm)
                      </Label>
                      <ShadSelect
                        id="bc-legacy-corner"
                        value={spec.legacyDetail}
                        disabled={derived.lockedBySize}
                        options={BC_CORNER_CHOICES.map((c) => ({ value: c, label: formatCornerLabel(c) }))}
                        onChange={(v) => setSpec((p) => ({ ...p, legacyDetail: v }))}
                      />
                    </div>
                  )}
                </>
              )}
            </fieldset>
          </Section>
        }
        pricing={
          <Section n="02" title={t.secPricing}>
            <form onSubmit={saveCustomPackagePrice} className="col-span-2 space-y-4">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {ms
                  ? 'Harga pakej standard diisi automatik. Anda juga boleh masukkan atau simpan harga khas untuk pakej ini (disimpan dalam pelayar).'
                  : 'Standard package prices auto-fill from the v73 rate tables. You can also enter or save a custom override for this exact package in this browser.'}
              </p>

              <fieldset disabled={derived.lockedBySize} className="space-y-3.5 disabled:opacity-55">
                <div className="grid gap-1.5">
                  <Label htmlFor="bc-base-price" className="text-xs font-medium text-muted-foreground">
                    {derived.multiDesign
                      ? (ms ? 'Harga pakej semua rekaan (RM)' : 'Package price for all designs (RM)')
                      : (ms ? 'Harga pakej (RM)' : 'Package price (RM)')}
                  </Label>
                  <Input
                    id="bc-base-price"
                    type="number"
                    min={0}
                    max={9999999}
                    step="0.01"
                    placeholder="0.00"
                    value={syncedDrafts.base}
                    onChange={(e) => setDraft({ base: e.target.value })}
                    className="h-11 bg-card text-base font-semibold tabular-nums dark:bg-input/30"
                  />
                </div>

                {derived.hasExtra && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="bc-extra-price" className="text-xs font-medium text-muted-foreground">
                      {ms ? 'Caj tambahan / kemasan (RM)' : 'Add-on fee (RM)'}
                    </Label>
                    <Input
                      id="bc-extra-price"
                      type="number"
                      min={0}
                      max={9999999}
                      step="0.01"
                      placeholder="0.00"
                      value={syncedDrafts.extra}
                      onChange={(e) => setDraft({ extra: e.target.value })}
                      className="h-11 bg-card text-base font-semibold tabular-nums dark:bg-input/30"
                    />
                  </div>
                )}

                <div className="grid gap-1.5">
                  <Label htmlFor="bc-design-fee" className="text-xs font-medium text-muted-foreground">
                    {ms ? 'Caj rekaan tambahan (RM)' : 'Additional design fee (RM)'}
                  </Label>
                  <Input
                    id="bc-design-fee"
                    type="number"
                    min={0}
                    max={9999999}
                    step="0.01"
                    placeholder="0"
                    value={syncedDrafts.design}
                    onChange={(e) => setDraft({ design: e.target.value })}
                    className="h-11 bg-card text-base font-semibold tabular-nums dark:bg-input/30"
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button type="submit" disabled={!derived.key} className="h-10 flex-1 gap-1.5 text-xs font-bold">
                    <Save className="size-3.5" />
                    {ms ? 'Simpan harga' : 'Save price'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!derived.isCustomSavedPrice}
                    onClick={removeCustomPackagePrice}
                    className="h-10 gap-1.5 bg-card text-xs font-semibold"
                  >
                    <Trash2 className="size-3.5" />
                    {ms ? 'Padam' : 'Remove'}
                  </Button>
                </div>
              </fieldset>
            </form>
          </Section>
        }
        visuals={
          <>
            <Stats
              items={[
                [ms ? 'Saiz' : 'Size', derived.sizeReady ? derived.sizeLabel : '—'],
                [ms ? 'Muka cetakan' : 'Print sides', sidesLabel],
                [ms ? 'Harga / kad' : 'Price / card', perCardRm !== null ? money(perCardRm, 3) : '—'],
                [t.quantity, derived.totalCards !== null ? fmtNum(derived.totalCards) : '—'],
              ]}
            />
            <PreviewCard
              title={ms ? 'Pratonton kad perniagaan' : 'Business card preview'}
              large={<BusinessCardV73Preview state={spec} derived={derived} lang={lang} expanded />}
              footer={
                <dl className="mt-4 divide-y divide-border/70 border-t border-border/70 text-xs">
                  <div className="flex items-start justify-between gap-4 py-2">
                    <dt className="shrink-0 text-muted-foreground">{ms ? 'Spesifikasi' : 'Specifications'}</dt>
                    <dd className="text-right font-semibold text-foreground">{summaryParts.join(' · ')}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">{ms ? 'Harga pakej cetak' : 'Print package price'}</dt>
                    <dd className="font-semibold tabular-nums">{senToRm(activePrice?.base)}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-2">
                    <dt className="shrink-0 text-muted-foreground">{ms ? 'Kemasan' : 'Add-on'}</dt>
                    <dd className="text-right font-semibold">
                      {derived.hasExtra
                        ? `${derived.extraLabels.join(' · ')}${activePrice ? ` · ${activePrice.extra === 0 ? (ms ? 'Termasuk' : 'Included') : senToRm(activePrice.extra)}` : ''}`
                        : (ms ? 'Tiada' : 'None')}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">{ms ? 'Caj rekaan' : 'Design fee'}</dt>
                    <dd className="font-semibold tabular-nums">{senToRm(designFeeSen)}</dd>
                  </div>
                </dl>
              }
            >
              <BusinessCardV73Preview state={spec} derived={derived} lang={lang} />
            </PreviewCard>
          </>
        }
      />

      <HotStampingGuideDialog open={stampingDialogOpen} onClose={() => setStampingDialogOpen(false)} lang={lang} />
    </>
  )
}
