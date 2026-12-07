import {
  ArrowLeft, ArrowUpRight, Lock, Minus, Plus, Printer, RotateCcw, Save, Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { CalcLayout, Section } from '@/components/calc/calc-layout'
import { CalcNav } from '@/components/calc/calc-nav'
import { PreviewCard } from '@/components/calc/preview-card'
import { QuoteActions } from '@/components/calc/quote-actions'
import { Stats, TotalCard } from '@/components/calc/total-card'
import { InkjetArtworkGuide } from '@/components/inkjet/artwork-guide'
import { InkjetCategoryIcon, InkjetPreviewSvg } from '@/components/inkjet/inkjet-preview'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useI18n } from '@/lib/i18n-context'
import {
  clearInkjetDraft, defaultInkjetState, deleteInkjetSavedPrice, deriveInkjet, DESIGN_BY_CODE, DESIGN_TIERS,
  getInkjetCategoryBySlug, INKJET_CATEGORIES, INKJET_UNITS, loadInkjetDraft, loadInkjetSavedPrice,
  PRINT_TYPE_NOTES, saveInkjetDraft, saveInkjetSavedPrice, type InkjetCategoryDef, type InkjetCustomerType,
  type InkjetDesignCode, type InkjetOrientation, type InkjetPaymentTerm, type InkjetSpecState,
} from '@/lib/pricing/inkjet'
import type { QuoteLine } from '@/lib/quote'
import { go, useLocation } from '@/lib/router'
import { money } from '@/lib/units'
import { cn } from '@/lib/utils'

function InkjetPicker() {
  const { lang, t } = useI18n()
  const ms = lang === 'ms'

  return (
    <main className="mx-auto max-w-6xl px-4 pt-4 pb-16 sm:px-6 lg:pt-6 xl:max-w-[1380px] xl:px-8 2xl:max-w-[1760px]">
      <div className="mb-5 flex flex-col gap-3 lg:mb-7 lg:flex-row-reverse lg:items-end lg:justify-between lg:border-b lg:border-border/60 lg:pb-5">
        <CalcNav current="inkjet" />
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => go('home')}
            className="mb-1.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            {t.beBackHome}
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-500/12 text-sky-700 ring-1 ring-sky-500/30 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/30">
              <Printer className="size-5" strokeWidth={1.8} />
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.catInkjet}</h1>
            <Badge variant="outline" className="border-sky-500/35 bg-sky-500/10 text-[11px] font-bold text-sky-700 dark:text-sky-300">
              {ms ? '6 Sedia · 4 Akan Datang' : '6 Ready · 4 Coming Soon'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{t.inkjetPickerSub}</p>
        </div>
      </div>

      {/* 10 Category Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {INKJET_CATEGORIES.map((c, idx) => {
          const cardInner = (
            <Card
              className={cn(
                'relative flex h-full flex-col justify-between gap-0 overflow-hidden border p-0 shadow-2xs ring-0 transition-all duration-200',
                c.live
                  ? 'border-border/80 bg-card group-hover:-translate-y-0.5 group-hover:border-sky-500/70 group-hover:shadow-md dark:group-hover:border-sky-400/60'
                  : 'border-dashed border-border/70 bg-muted/20 opacity-65',
              )}
            >
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="grid size-12 shrink-0 place-items-center rounded-xl ring-1 ring-black/5 dark:ring-white/10"
                    style={{ backgroundColor: `${c.accentHex}1c`, color: c.accentHex }}
                  >
                    <InkjetCategoryIcon slug={c.slug} className="size-8" />
                  </div>

                  {c.live ? (
                    <div className="flex items-center gap-1.5">
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{ backgroundColor: `${c.accentHex}1a`, color: c.accentHex }}
                      >
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="grid size-8 place-items-center rounded-full border border-border bg-background/70 text-muted-foreground transition-colors group-hover:border-sky-500 group-hover:bg-sky-500 group-hover:text-white">
                        <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  ) : (
                    <Badge variant="outline" className="gap-1 border-border/80 bg-background/70 text-[10px] font-semibold text-muted-foreground">
                      <Lock className="size-3" />
                      {ms ? 'Akan datang' : 'Coming soon'}
                    </Badge>
                  )}
                </div>

                <div className="mt-4">
                  <h2 className="text-base font-extrabold tracking-tight text-foreground">{c.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.desc[lang]}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                        style={
                          c.live
                            ? { backgroundColor: `${c.accentHex}14`, color: c.accentHex }
                            : undefined
                        }
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border/60 bg-muted/30 px-5 py-3 text-xs font-semibold">
                <span style={c.live ? { color: c.accentHex } : undefined} className={!c.live ? 'text-muted-foreground' : undefined}>
                  {c.fromRate[lang]}
                </span>
                <span className={c.live ? 'text-muted-foreground transition-colors group-hover:text-foreground' : 'text-muted-foreground'}>
                  {c.live ? t.beCalcCta : (ms ? 'Belum sedia' : 'Not ready')}
                </span>
              </div>
            </Card>
          )

          if (!c.live) {
            return (
              <div key={c.slug} aria-disabled="true" title={ms ? 'Akan datang' : 'Coming soon'}>
                {cardInner}
              </div>
            )
          }

          return (
            <a
              key={c.slug}
              href={`#/inkjet/${c.slug}`}
              className="group rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              {cardInner}
            </a>
          )
        })}
      </div>
    </main>
  )
}

function InkjetCalculator({ categoryDef }: { categoryDef: InkjetCategoryDef }) {
  const { lang, t } = useI18n()
  const ms = lang === 'ms'

  const [spec, setSpec] = useState<InkjetSpecState>(() => loadInkjetDraft(categoryDef.name))
  const [savedTick, setSavedTick] = useState(0)

  useEffect(() => {
    saveInkjetDraft(spec)
  }, [spec])

  // Compute current storageKey first via a lightweight derive, then pull any saved custom manual price
  const baseDerived = useMemo(() => deriveInkjet(spec, null), [spec])
  const savedManualPrice = useMemo(
    () => (savedTick >= 0 ? loadInkjetSavedPrice(baseDerived.storageKey) : null),
    [baseDerived.storageKey, savedTick],
  )
  const d = useMemo(
    () => (savedManualPrice !== null && !baseDerived.rateLocked ? deriveInkjet(spec, savedManualPrice) : baseDerived),
    [spec, savedManualPrice, baseDerived],
  )

  const patch = (next: Partial<InkjetSpecState>) => setSpec((prev) => ({ ...prev, ...next }))

  const setOrientation = (nextOri: InkjetOrientation, swap: boolean) => {
    setSpec((prev) => {
      const w = Number(prev.width)
      const h = Number(prev.height)
      if (swap && prev.width && prev.height && Number.isFinite(w) && Number.isFinite(h)) {
        if ((nextOri === 'Portrait' && w > h) || (nextOri === 'Landscape' && w < h)) {
          return { ...prev, orientation: nextOri, width: prev.height, height: prev.width }
        }
      }
      return { ...prev, orientation: nextOri }
    })
  }

  const onDimBlur = () => {
    const w = Number(spec.width)
    const h = Number(spec.height)
    if (!spec.width || !spec.height || !Number.isFinite(w) || !Number.isFinite(h) || w === h) return
    if (spec.category === 'Bunting') setOrientation('Portrait', true)
    else setOrientation(w > h ? 'Landscape' : 'Portrait', false)
  }

  const resetAll = () => {
    clearInkjetDraft(categoryDef.name)
    setSpec(defaultInkjetState(categoryDef.name))
    toast.success(ms ? 'Borang dikosongkan ke tetapan asal.' : 'Reset to default.')
  }

  const onSaveManualPrice = () => {
    const val = Number(spec.manualPackagePrice)
    if (!Number.isFinite(val) || val < 0) {
      toast.error(ms ? 'Masukkan harga pakej yang sah.' : 'Enter a valid package price.')
      return
    }
    const ok = saveInkjetSavedPrice(d.storageKey, val)
    setSavedTick((n) => n + 1)
    toast.success(ok
      ? (ms ? 'Harga khas disimpan dalam pelayar ini.' : 'Custom price saved for this package.')
      : (ms ? 'Tidak dapat simpan dalam pelayar.' : 'Could not save in this browser.'))
  }

  const onRemoveManualPrice = () => {
    deleteInkjetSavedPrice(d.storageKey)
    patch({ manualPackagePrice: '' })
    setSavedTick((n) => n + 1)
    toast.success(ms ? 'Harga khas dipadam.' : 'Saved custom price removed.')
  }

  // Step gating helper (step 0 = Category is already satisfied by picking the category)
  const stepLocked = (stepIndex: number) => stepIndex > d.openStep

  // QuoteLine for Copy / WhatsApp / Print PDF Quote
  const quoteLine: QuoteLine | null = d.ready && d.unitObj ? {
    item: `Inkjet Printing — ${spec.category}${spec.customerType === 'Agent' ? ' (Agent)' : ''}`,
    spec: [
      `${ms ? 'Saiz' : 'Size'}: ${spec.width} × ${spec.height} ${d.unitObj.label} (${spec.orientation}) · ${d.actualAreaPerPc.toFixed(2)} sqft / pc`,
      `${ms ? 'Cetakan' : 'Print type'}: ${d.effectivePrintType} (${PRINT_TYPE_NOTES[d.effectivePrintType] ?? ''})`,
      `${ms ? 'Bahan' : 'Material'}: ${d.effectiveMaterial}`,
      `${ms ? 'Kemasan' : 'Finishing'}: ${d.effectiveFinishing}${d.finishingTotal > 0 ? ` (${money(d.finishingTotal)})` : ''}`,
      ...(d.laminationNote ? [d.laminationNote] : []),
      ...(d.designFee > 0 ? [`Design: ${spec.design ? DESIGN_BY_CODE[spec.design].label : ''} ${money(d.designFee)}${spec.design === 'CU' && spec.designBrief.trim() ? ` (${spec.designBrief.trim()})` : ''}`] : []),
      ...(d.tripodQty > 0 ? [`Tripod stand: ${d.tripodQty} × ${money(d.tripodCost / d.tripodQty)} = ${money(d.tripodCost)}`] : []),
      ...(d.isLoPo ? [`LO / PO Credit Surcharge (15%): ${money(d.creditSurcharge)}`] : []),
      ...(d.roundingDiscount > 0 ? [`Rounding discount: -${money(d.roundingDiscount)}`] : []),
    ],
    qty: d.qtyNum,
    unitPrice: d.qtyNum > 0 ? d.total / d.qtyNum : 0,
    total: d.total,
  } : null

  const actions = <QuoteActions line={quoteLine} />

  const topBar = (
    <div className="mb-4 flex flex-col gap-2.5 lg:mb-5">
      <button
        type="button"
        onClick={() => go('inkjet')}
        className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        {t.inkjetBackPicker}
      </button>

      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
        {INKJET_CATEGORIES.map((c) => {
          const active = c.slug === categoryDef.slug
          return (
            <button
              key={c.slug}
              type="button"
              disabled={!c.live}
              title={c.live ? c.name : (ms ? 'Akan datang' : 'Coming soon')}
              onClick={() => { if (c.live) go('inkjet', c.slug) }}
              className={cn(
                'h-8 shrink-0 rounded-lg border px-3 text-xs font-semibold transition-colors',
                !c.live && 'cursor-not-allowed border-dashed border-border/60 bg-muted/30 text-muted-foreground/60',
                c.live && !active && 'cursor-pointer border-border/80 bg-card text-muted-foreground hover:border-sky-500/50 hover:text-foreground',
                active && 'cursor-pointer border-sky-600 bg-sky-600 text-white shadow-2xs dark:border-sky-400 dark:bg-sky-500',
              )}
            >
              {c.name}
              {!c.live && <span className="ml-1 text-[9px] uppercase opacity-75">Soon</span>}
            </button>
          )
        })}
      </div>
    </div>
  )

  const specSummaryRows: [string, string][] = [
    [ms ? 'Pelanggan' : 'Customer', spec.customerType],
    ...(spec.customerType === 'Retail'
      ? [[ms ? 'Bayaran' : 'Payment', spec.paymentTerm === 'lo' ? 'LO / PO (Credit Terms)' : 'Cash / Bank Transfer'] as [string, string]]
      : []),
    [ms ? 'Kategori' : 'Category', spec.category],
    [ms ? 'Saiz' : 'Size', d.sizeValid && d.unitObj ? `${spec.width} × ${spec.height} ${d.unitObj.label}` : '—'],
    [ms ? 'Orientasi' : 'Orientation', spec.orientation || '—'],
    [ms ? 'Jenis Cetakan' : 'Print type', d.effectivePrintType || '—'],
    [ms ? 'Bahan' : 'Material', d.effectiveMaterial || '—'],
    [ms ? 'Kemasan' : 'Finishing', d.effectiveFinishing || '—'],
    [t.quantity, d.qtyValid ? String(d.qtyNum) : '—'],
    ['Design', spec.design ? DESIGN_BY_CODE[spec.design].label : '—'],
  ]

  const pkgInputValue = d.rateLocked
    ? (d.packagePrice !== null ? d.packagePrice.toFixed(2) : '')
    : spec.manualPackagePrice || (savedManualPrice !== null ? String(savedManualPrice) : '')

  return (
    <CalcLayout
      route="inkjet"
      title={`${t.catInkjet} — ${categoryDef.name}`}
      subtitle={categoryDef.desc[lang]}
      topBar={topBar}
      total={
        <TotalCard
          total={d.ready ? d.total : null}
          perPiece={d.ready ? d.pricePerPc : null}
          pending={d.ready ? null : d.nextStepPrompt}
          formula={
            d.ready
              ? (d.ratePerSqft !== null
                  ? `${money(d.ratePerSqft)} / sqft (${d.billedTotalArea < 11 ? 'under 11 sqft' : '11+ sqft'} total area)${d.designFee > 0 ? ` + ${money(d.designFee)} design` : ''}`
                  : (ms ? 'Harga pakej khas' : 'Custom package price'))
              : undefined
          }
          notices={[
            spec.customerType === 'Agent' && 'Agent Price',
            d.isLoPo && 'LO/PO +15%',
            d.roundingDiscount > 0 && `Rounding −${money(d.roundingDiscount)}`,
          ].filter(Boolean) as string[]}
          actions={actions}
        />
      }
      actions={actions}
      form={
        <div className="space-y-4">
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
            {/* Step 1: Orientation */}
            <fieldset disabled={stepLocked(1)} className="col-span-2 grid gap-1.5 disabled:opacity-45">
              <Label className="text-xs font-medium text-muted-foreground">
                {t.orientation} <span className="text-rose-600">*</span>
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {spec.category !== 'Bunting' && (
                  <Button
                    type="button"
                    size="sm"
                    variant={spec.orientation === 'Landscape' ? 'default' : 'outline'}
                    onClick={() => setOrientation('Landscape', true)}
                    className={cn('h-9 flex-1 text-xs font-semibold', spec.orientation !== 'Landscape' && 'bg-background')}
                  >
                    Landscape
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant={spec.orientation === 'Portrait' ? 'default' : 'outline'}
                  onClick={() => setOrientation('Portrait', true)}
                  className={cn('h-9 flex-1 text-xs font-semibold', spec.orientation !== 'Portrait' && 'bg-background')}
                >
                  Portrait
                </Button>
              </div>
            </fieldset>

            {/* Step 2: Unit */}
            <fieldset disabled={stepLocked(2)} className="col-span-2 grid gap-1.5 disabled:opacity-45">
              <Label htmlFor="ink-unit" className="text-xs font-medium text-muted-foreground">
                {t.unit} <span className="text-rose-600">*</span>
              </Label>
              <Select value={spec.unit} disabled={stepLocked(2)} onValueChange={(v) => patch({ unit: v })}>
                <SelectTrigger id="ink-unit" className="h-11 w-full bg-card text-sm dark:bg-input/30">
                  <SelectValue placeholder={ms ? 'Pilih unit' : 'Select unit'} />
                </SelectTrigger>
                <SelectContent position="popper">
                  {INKJET_UNITS.map((u) => (
                    <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </fieldset>

            {/* Step 3: Width & Height */}
            <fieldset disabled={stepLocked(3)} className="col-span-2 grid grid-cols-2 gap-3 disabled:opacity-45">
              <div className="grid gap-1.5">
                <Label htmlFor="ink-w" className="text-xs font-medium text-muted-foreground">
                  {t.width} {d.unitObj ? `(${d.unitObj.abbr})` : ''} <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="ink-w"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="any"
                  value={spec.width}
                  placeholder={d.unitObj ? `Min ${d.minDimUnit} ${d.unitObj.abbr}` : ''}
                  onChange={(e) => patch({ width: e.target.value })}
                  onBlur={onDimBlur}
                  className="h-11 bg-card text-base font-semibold tabular-nums dark:bg-input/30"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ink-h" className="text-xs font-medium text-muted-foreground">
                  {t.height} {d.unitObj ? `(${d.unitObj.abbr})` : ''} <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="ink-h"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="any"
                  value={spec.height}
                  placeholder={d.unitObj ? `Min ${d.minDimUnit} ${d.unitObj.abbr}` : ''}
                  onChange={(e) => patch({ height: e.target.value })}
                  onBlur={onDimBlur}
                  className="h-11 bg-card text-base font-semibold tabular-nums dark:bg-input/30"
                />
              </div>
              {d.sizeError && (
                <p className="col-span-2 text-xs font-medium text-rose-600 dark:text-rose-400">{d.sizeError}</p>
              )}
              {d.sizeNote && (
                <p className="col-span-2 rounded-lg border border-brand/40 bg-cream px-3 py-2 text-xs text-cream-foreground">
                  {d.sizeNote}
                </p>
              )}
            </fieldset>

            {/* Step 4: Quantity */}
            <fieldset disabled={stepLocked(4)} className="col-span-2 grid gap-1.5 disabled:opacity-45">
              <Label htmlFor="ink-qty" className="text-xs font-medium text-muted-foreground">
                {t.quantity} <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="ink-qty"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={spec.qty}
                placeholder={ms ? 'Masukkan kuantiti' : 'Enter quantity'}
                onChange={(e) => patch({ qty: e.target.value })}
                className="h-11 bg-card text-base font-semibold tabular-nums dark:bg-input/30"
              />
            </fieldset>

            {/* Step 5: Print Type */}
            <fieldset disabled={stepLocked(5)} className="col-span-2 grid gap-1.5 disabled:opacity-45">
              <Label htmlFor="ink-ptype" className="text-xs font-medium text-muted-foreground">
                {ms ? 'Jenis Cetakan' : 'Print type'} <span className="text-rose-600">*</span>
              </Label>
              <Select
                value={d.effectivePrintType}
                disabled={stepLocked(5)}
                onValueChange={(v) => patch({ printType: v })}
              >
                <SelectTrigger id="ink-ptype" className="h-11 w-full bg-card text-sm dark:bg-input/30">
                  <SelectValue placeholder={ms ? 'Pilih jenis cetakan' : 'Select print type'} />
                </SelectTrigger>
                <SelectContent position="popper">
                  {d.printTypeOptions.map((pt) => (
                    <SelectItem key={pt} value={pt}>{pt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {d.printTypeNote && (
                <p className="rounded-lg border border-brand/35 bg-cream/70 px-3 py-1.5 text-xs text-cream-foreground">
                  {d.printTypeNote}
                </p>
              )}
              {d.laminationNote && (
                <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
                  {d.laminationNote}
                </p>
              )}
            </fieldset>

            {/* Step 6: Material */}
            <fieldset disabled={stepLocked(6)} className="col-span-2 grid gap-1.5 disabled:opacity-45">
              <Label htmlFor="ink-mat" className="text-xs font-medium text-muted-foreground">
                {t.material} <span className="text-rose-600">*</span>
              </Label>
              <Select
                value={d.effectiveMaterial}
                disabled={stepLocked(6)}
                onValueChange={(v) => patch({ material: v })}
              >
                <SelectTrigger id="ink-mat" className="h-11 w-full bg-card text-sm dark:bg-input/30">
                  <SelectValue placeholder={ms ? 'Pilih bahan' : 'Select material'} />
                </SelectTrigger>
                <SelectContent position="popper">
                  {d.materialOptions.map((m) => (
                    <SelectItem key={m.value} value={m.value} disabled={m.disabled}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {d.materialNote && (
                <p className="text-[11px] text-muted-foreground">{d.materialNote}</p>
              )}
            </fieldset>

            {/* Step 7: Finishing + Dynamic Sub-Inputs */}
            <fieldset disabled={stepLocked(7)} className="col-span-2 grid gap-2 disabled:opacity-45">
              <Label htmlFor="ink-fin" className="text-xs font-medium text-muted-foreground">
                {t.finishing} <span className="text-rose-600">*</span>
              </Label>
              <Select
                value={d.effectiveFinishing}
                disabled={stepLocked(7)}
                onValueChange={(v) => patch({ finishing: v })}
              >
                <SelectTrigger id="ink-fin" className="h-11 w-full bg-card text-sm dark:bg-input/30">
                  <SelectValue placeholder={ms ? 'Pilih kemasan' : 'Select finishing'} />
                </SelectTrigger>
                <SelectContent position="popper">
                  {d.finishingOptions.filter((o) => !o.disabled).map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {d.finishingWarning && (
                <p
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs',
                    d.finishingWarning.includes('Error:')
                      ? 'border-destructive/40 bg-destructive/10 font-medium text-destructive'
                      : 'border-brand/35 bg-cream/70 text-cream-foreground',
                  )}
                >
                  {d.finishingWarning}
                </p>
              )}

              {d.activeFinishingFields.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border/80 bg-muted/25 p-3">
                  {(d.activeFinishingFields.includes('wood') || d.activeFinishingFields.includes('pipe')) && (
                    <p className="col-span-2 text-[11px] leading-relaxed text-muted-foreground">
                      Default is 1 nail and 1 wire at top and bottom. Wood is priced by stock length (1.5–4ft). PVC pipe is priced by stock length (1–10ft, 2ft min).
                    </p>
                  )}

                  {d.activeFinishingFields.includes('wood') && (
                    <div className="grid gap-1">
                      <Label htmlFor="ink-nw" className="text-[11px] text-muted-foreground">Wood / pc</Label>
                      <Input id="ink-nw" type="number" min="0" step="1" value={spec.woodCount} onChange={(e) => patch({ woodCount: e.target.value })} className="h-9 bg-card text-sm" />
                    </div>
                  )}
                  {d.activeFinishingFields.includes('pipe') && (
                    <div className="grid gap-1">
                      <Label htmlFor="ink-np" className="text-[11px] text-muted-foreground">PVC pipes / pc</Label>
                      <Input id="ink-np" type="number" min="0" step="1" value={spec.pipeCount} onChange={(e) => patch({ pipeCount: e.target.value })} className="h-9 bg-card text-sm" />
                    </div>
                  )}
                  {d.activeFinishingFields.includes('nail') && (
                    <>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-nnt" className="text-[11px] text-muted-foreground">Nails top / pc</Label>
                        <Input id="ink-nnt" type="number" min="0" step="1" value={spec.nailTop} onChange={(e) => patch({ nailTop: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-nnb" className="text-[11px] text-muted-foreground">Nails bottom / pc</Label>
                        <Input id="ink-nnb" type="number" min="0" step="1" value={spec.nailBottom} onChange={(e) => patch({ nailBottom: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                    </>
                  )}
                  {d.activeFinishingFields.includes('wire') && (
                    <>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-nwt" className="text-[11px] text-muted-foreground">Wires top / pc</Label>
                        <Input id="ink-nwt" type="number" min="0" step="1" value={spec.wireTop} onChange={(e) => patch({ wireTop: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-nwb" className="text-[11px] text-muted-foreground">Wires bottom / pc</Label>
                        <Input id="ink-nwb" type="number" min="0" step="1" value={spec.wireBottom} onChange={(e) => patch({ wireBottom: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                    </>
                  )}

                  {d.activeFinishingFields.includes('ceye') && (
                    <>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-nct" className="text-[11px] text-muted-foreground">Eyelets top</Label>
                        <Input id="ink-nct" type="number" min="0" step="1" value={spec.eyeTop} onChange={(e) => patch({ eyeTop: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-ncb" className="text-[11px] text-muted-foreground">Eyelets bottom</Label>
                        <Input id="ink-ncb" type="number" min="0" step="1" value={spec.eyeBottom} onChange={(e) => patch({ eyeBottom: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-ncl" className="text-[11px] text-muted-foreground">Eyelets left</Label>
                        <Input id="ink-ncl" type="number" min="0" step="1" value={spec.eyeLeft} onChange={(e) => patch({ eyeLeft: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-ncr" className="text-[11px] text-muted-foreground">Eyelets right</Label>
                        <Input id="ink-ncr" type="number" min="0" step="1" value={spec.eyeRight} onChange={(e) => patch({ eyeRight: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                      <p className="col-span-2 text-[11px] text-muted-foreground">
                        1 eyelet is free for every 5 ft (60 in) of perimeter; each extra eyelet is RM 0.40.
                      </p>
                    </>
                  )}

                  {d.activeFinishingFields.includes('stringw') && (
                    <>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-nw2" className="text-[11px] text-muted-foreground">Strings / pc</Label>
                        <Input id="ink-nw2" type="number" min="0" step="1" value={spec.stringFoldCount} onChange={(e) => patch({ stringFoldCount: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-nst" className="text-[11px] text-muted-foreground">Outside length / side (ft)</Label>
                        <Input id="ink-nst" type="number" min="1" step="0.5" value={spec.stringOutsideFt} onChange={(e) => patch({ stringOutsideFt: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                      {d.stringSummaryNote && (
                        <p className="col-span-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {d.stringSummaryNote}
                        </p>
                      )}
                    </>
                  )}

                  {d.activeFinishingFields.includes('string') && (
                    <>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-ns" className="text-[11px] text-muted-foreground">Strings / pc</Label>
                        <Input id="ink-ns" type="number" min="0" step="1" value={spec.stringLooseCount} onChange={(e) => patch({ stringLooseCount: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                      <div className="grid gap-1">
                        <Label htmlFor="ink-nsl" className="text-[11px] text-muted-foreground">Length / string (ft)</Label>
                        <Input id="ink-nsl" type="number" min="3" step="0.5" value={spec.stringLooseLengthFt} onChange={(e) => patch({ stringLooseLengthFt: e.target.value })} className="h-9 bg-card text-sm" />
                      </div>
                      <p className="col-span-2 text-[11px] text-muted-foreground">
                        4mm string charged per length (minimum 3 ft per string).
                      </p>
                    </>
                  )}
                </div>
              )}
            </fieldset>

            {/* Step 8: Design Tiers */}
            <fieldset disabled={stepLocked(8)} className="col-span-2 grid gap-2 disabled:opacity-45">
              <Label className="text-xs font-medium text-muted-foreground">
                Design <span className="text-rose-600">*</span>
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {DESIGN_TIERS.map((dt) => {
                  const active = spec.design === dt.code
                  return (
                    <Button
                      key={dt.code}
                      type="button"
                      size="sm"
                      variant={active ? 'default' : 'outline'}
                      onClick={() => patch({
                        design: dt.code as InkjetDesignCode,
                        ...(dt.code !== 'CU' ? { customDesignFee: '', designBrief: '' } : {}),
                      })}
                      className={cn('h-9 px-3 text-xs font-semibold', !active && 'bg-background')}
                    >
                      {dt.chip}
                    </Button>
                  )
                })}
              </div>
              {spec.design && (
                <p className="text-[11px] italic text-muted-foreground">
                  {DESIGN_BY_CODE[spec.design].note}
                </p>
              )}
              {spec.design === 'CU' && (
                <div className="grid gap-2.5 rounded-xl border border-border/80 bg-muted/25 p-3">
                  <div className="grid gap-1">
                    <Label htmlFor="ink-cu-fee" className="text-xs text-muted-foreground">
                      Custom design price (RM) <span className="text-rose-600">*</span>
                    </Label>
                    <Input
                      id="ink-cu-fee"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={spec.customDesignFee}
                      onChange={(e) => patch({ customDesignFee: e.target.value })}
                      className="h-10 bg-card text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor="ink-cu-brief" className="text-xs text-muted-foreground">
                      Design brief (shown in the quote)
                    </Label>
                    <Input
                      id="ink-cu-brief"
                      type="text"
                      maxLength={120}
                      placeholder="e.g. New company logo and full layout"
                      value={spec.designBrief}
                      onChange={(e) => patch({ designBrief: e.target.value })}
                      className="h-10 bg-card text-sm"
                    />
                  </div>
                </div>
              )}
            </fieldset>

            {/* Step 9 Add-on: Bunting Tripod Stand */}
            {spec.category === 'Bunting' && (
              <fieldset disabled={stepLocked(9)} className="col-span-2 grid gap-1.5 disabled:opacity-45">
                <Label className="text-xs font-medium text-muted-foreground">
                  {ms ? 'Tambahan (Pilihan)' : 'Add-ons (optional)'}
                </Label>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/25 p-3">
                  <div>
                    <div className="text-xs font-bold text-foreground">Tripod stand</div>
                    <div className="text-[11px] text-muted-foreground">
                      {spec.customerType === 'Agent' ? 'RM 25 / pc' : 'RM 35 / pc (RM 30 if > 3)'} · per order
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-9 bg-card"
                      aria-label="Decrease tripod stands"
                      onClick={() => patch({ tripodCount: Math.max(0, spec.tripodCount - 1) })}
                    >
                      <Minus className="size-3.5" />
                    </Button>
                    <span className="w-8 text-center text-sm font-extrabold tabular-nums">{spec.tripodCount}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-9 bg-card"
                      aria-label="Increase tripod stands"
                      onClick={() => patch({ tripodCount: spec.tripodCount + 1 })}
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  </div>
                </div>
                {d.tripodWarning && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{d.tripodWarning}</p>
                )}
              </fieldset>
            )}
          </Section>

          {/* Artwork Safe-Zone Guide (appears automatically once size & finishing are valid) */}
          <InkjetArtworkGuide d={d} lang={lang} />
        </div>
      }
      pricing={
        <Section n="02" title={t.secPricing}>
          <fieldset disabled={stepLocked(9)} className="col-span-2 space-y-4 disabled:opacity-45">
            {/* Customer Type: Retail | Agent */}
            <div className="grid gap-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                {ms ? 'Jenis Pelanggan' : 'Customer type'}
              </Label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['Retail', 'Agent'] as InkjetCustomerType[]).map((ct) => {
                  const active = spec.customerType === ct
                  return (
                    <Button
                      key={ct}
                      type="button"
                      size="sm"
                      variant={active ? 'default' : 'outline'}
                      onClick={() => patch({ customerType: ct })}
                      className={cn('h-9 text-xs font-bold', !active && 'bg-background')}
                    >
                      {ct}
                    </Button>
                  )
                })}
              </div>
            </div>

            {/* Payment Terms (Retail only) */}
            {spec.customerType === 'Retail' && (
              <div className="grid gap-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  {ms ? 'Terma Bayaran' : 'Payment terms'}
                </Label>
                <div className="space-y-1.5">
                  {([
                    { id: 'cash' as InkjetPaymentTerm, title: 'Cash / Bank Transfer', sub: 'Standard price', tag: '0%' },
                    { id: 'lo' as InkjetPaymentTerm, title: 'LO / PO (Credit Terms)', sub: 'Credit surcharge', tag: '+15%' },
                  ]).map((opt) => {
                    const active = spec.paymentTerm === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => patch({ paymentTerm: opt.id })}
                        className={cn(
                          'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors',
                          active
                            ? 'border-brand bg-cream text-cream-foreground'
                            : 'border-border/80 bg-background text-foreground hover:border-brand/50',
                        )}
                      >
                        <div>
                          <div className="text-xs font-bold">{opt.title}</div>
                          <div className="text-[11px] opacity-75">{opt.sub}</div>
                        </div>
                        <span className="text-xs font-extrabold">{opt.tag}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Package price (read-only when auto-priced, editable + Save/Remove when manual) */}
            <div className="grid gap-1.5">
              <Label htmlFor="ink-pkg" className="text-xs font-medium text-muted-foreground">
                {ms ? 'Harga Pakej (RM)' : 'Package price (RM)'} <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="ink-pkg"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0.00"
                readOnly={d.rateLocked}
                value={pkgInputValue}
                onChange={(e) => { if (!d.rateLocked) patch({ manualPackagePrice: e.target.value }) }}
                className={cn(
                  'h-11 bg-card text-right text-base font-bold tabular-nums dark:bg-input/30',
                  d.rateLocked && 'cursor-not-allowed bg-muted/60 text-muted-foreground dark:bg-muted/35',
                )}
              />
              <p className="text-[11px] text-muted-foreground">
                {d.rateLocked
                  ? (ms
                      ? `Kadar standard (${spec.customerType}, ${d.billedTotalArea < 11 ? '< 11 kps' : '≥ 11 kps'}). Tidak boleh diubah.`
                      : `Standard price from ${spec.customerType} rate table (${d.billedTotalArea < 11 ? 'under 11 sqft' : '11+ sqft'}).`)
                  : (ms
                      ? 'Tiada dalam jadual kadar — masukkan harga pakej manual.'
                      : 'No built-in rate for this spec — enter a manual package price.')}
              </p>

              {!d.rateLocked && (
                <div className="flex gap-2 pt-1">
                  <Button type="button" size="sm" disabled={!d.ready} onClick={onSaveManualPrice} className="h-9 flex-1 gap-1.5 text-xs font-bold">
                    <Save className="size-3.5" />
                    {ms ? 'Simpan harga' : 'Save price'}
                  </Button>
                  <Button type="button" size="sm" variant="outline" disabled={savedManualPrice === null} onClick={onRemoveManualPrice} className="h-9 gap-1.5 bg-card text-xs">
                    <Trash2 className="size-3.5" />
                    {ms ? 'Padam' : 'Remove'}
                  </Button>
                </div>
              )}
            </div>

            {/* Pricing breakdown lines */}
            <dl className="divide-y divide-border/60 border-t border-dashed border-border pt-2 text-xs">
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-muted-foreground">{t.areaPc}</dt>
                <dd className="font-semibold tabular-nums">{d.sizeValid ? `${d.actualAreaPerPc.toFixed(2)} sqft` : '—'}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-muted-foreground">{t.totalArea}</dt>
                <dd className="font-semibold tabular-nums">{d.sizeValid && d.qtyValid ? `${d.billedTotalArea.toFixed(2)} sqft` : '—'}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-muted-foreground">{t.rateLabel}</dt>
                <dd className="font-semibold tabular-nums">{d.ratePerSqft !== null ? `${money(d.ratePerSqft)} / sqft` : '—'}</dd>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-muted-foreground">{t.pricePc}</dt>
                <dd className="font-semibold tabular-nums">{d.ready ? money(d.pricePerPc) : '—'}</dd>
              </div>
              {d.hasFinishingCharge && (
                <div className="flex items-start justify-between gap-2 py-1.5">
                  <dt className="shrink-0 text-muted-foreground">{t.finishing}</dt>
                  <dd className="text-right font-semibold tabular-nums">
                    {d.sizeValid && d.qtyValid ? `${money(d.finishingTotal)} (${d.finishingDesc})` : '—'}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-2 py-1.5">
                <dt className="text-muted-foreground">Design fee</dt>
                <dd className="font-semibold tabular-nums">{spec.design ? money(d.designFee) : '—'}</dd>
              </div>
              {d.tripodQty > 0 && (
                <div className="flex justify-between gap-2 py-1.5">
                  <dt className="text-muted-foreground">Tripod stand ({d.tripodQty})</dt>
                  <dd className="font-semibold tabular-nums">{money(d.tripodCost)}</dd>
                </div>
              )}
              {d.isLoPo && (
                <div className="flex justify-between gap-2 py-1.5">
                  <dt className="text-muted-foreground">Credit surcharge (15%)</dt>
                  <dd className="font-semibold text-amber-700 tabular-nums dark:text-amber-300">
                    {d.ready ? money(d.creditSurcharge) : '—'}
                  </dd>
                </div>
              )}
              {d.hasRoundingRule && (
                <div className="flex justify-between gap-2 py-1.5">
                  <dt className="text-muted-foreground">Rounding discount</dt>
                  <dd className="font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
                    {d.ready ? (d.roundingDiscount > 0 ? `− ${money(d.roundingDiscount)}` : 'RM 0.00') : '—'}
                  </dd>
                </div>
              )}
            </dl>
            {d.hasRoundingRule && (
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Retail only: totals ending under RM 0.50 are rounded down to the nearest ringgit. Agent prices are not rounded.
              </p>
            )}
          </fieldset>
        </Section>
      }
      visuals={
        <>
          <Stats
            items={[
              [ms ? 'Saiz' : 'Size', d.sizeValid && d.unitObj ? `${spec.width} × ${spec.height} ${d.unitObj.abbr}` : '—'],
              [t.finishing, d.effectiveFinishing || '—'],
              [t.pricePc, d.ready ? money(d.pricePerPc) : '—'],
              [t.quantity, d.qtyValid ? String(d.qtyNum) : '—'],
            ]}
          />
          <PreviewCard
            title={ms ? 'Pratonton & Ringkasan Tempahan' : 'Preview & Order Summary'}
            large={<InkjetPreviewSvg state={spec} d={d} expanded />}
            footer={
              <div className="mt-4 space-y-3 border-t border-border/70 pt-3">
                <div>
                  <h3 className="mb-1 text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
                    {ms ? 'Spesifikasi' : 'Specification'}
                  </h3>
                  <dl className="divide-y divide-border/60 text-xs">
                    {specSummaryRows.map(([k, v]) => (
                      <div key={k} className="flex items-start justify-between gap-4 py-1.5">
                        <dt className="shrink-0 text-muted-foreground">{k}</dt>
                        <dd className="text-right font-semibold text-foreground">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div>
                  <h3 className="mb-1 text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
                    {ms ? 'Harga' : 'Price'}
                  </h3>
                  <dl className="divide-y divide-border/60 text-xs">
                    <div className="flex justify-between gap-4 py-1.5">
                      <dt className="text-muted-foreground">Print package price</dt>
                      <dd className="font-semibold tabular-nums">{d.packagePrice !== null ? money(d.packagePrice) : '—'}</dd>
                    </div>
                    {d.hasFinishingCharge && (
                      <div className="flex justify-between gap-4 py-1.5">
                        <dt className="text-muted-foreground">Finishing charge</dt>
                        <dd className="font-semibold tabular-nums">{d.sizeValid && d.qtyValid ? money(d.finishingTotal) : '—'}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-4 py-1.5">
                      <dt className="text-muted-foreground">Design fee</dt>
                      <dd className="font-semibold tabular-nums">{spec.design ? money(d.designFee) : '—'}</dd>
                    </div>
                    {d.tripodQty > 0 && (
                      <div className="flex justify-between gap-4 py-1.5">
                        <dt className="text-muted-foreground">Tripod stand ({d.tripodQty})</dt>
                        <dd className="font-semibold tabular-nums">{money(d.tripodCost)}</dd>
                      </div>
                    )}
                    {d.ready && d.isLoPo && (
                      <div className="flex justify-between gap-4 py-1.5">
                        <dt className="text-muted-foreground">Credit surcharge (15%)</dt>
                        <dd className="font-semibold tabular-nums">{money(d.creditSurcharge)}</dd>
                      </div>
                    )}
                    {d.ready && (
                      <div className="flex justify-between gap-4 py-1.5">
                        <dt className="text-muted-foreground">Subtotal</dt>
                        <dd className="font-semibold tabular-nums">{money(d.subtotalGross)}</dd>
                      </div>
                    )}
                    {d.ready && d.hasRoundingRule && (
                      <div className="flex justify-between gap-4 py-1.5">
                        <dt className="text-muted-foreground">Rounding discount</dt>
                        <dd className="font-semibold tabular-nums">
                          {d.roundingDiscount > 0 ? `− ${money(d.roundingDiscount)}` : 'RM 0.00'}
                        </dd>
                      </div>
                    )}
                  </dl>
                  <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-brand/45 bg-cream px-3.5 py-2.5 text-cream-foreground">
                    <span className="text-xs font-extrabold">{ms ? 'Jumlah harga jualan' : 'Total selling price'}</span>
                    <span className="text-lg font-extrabold tabular-nums">{d.ready ? money(d.total) : 'RM —'}</span>
                  </div>
                </div>
              </div>
            }
          >
            <InkjetPreviewSvg state={spec} d={d} />
          </PreviewCard>
        </>
      }
    />
  )
}

export default function InkjetPage() {
  const { sub } = useLocation()
  const cat = getInkjetCategoryBySlug(sub)
  if (!cat || !cat.live) return <InkjetPicker />
  return <InkjetCalculator key={cat.slug} categoryDef={cat} />
}
