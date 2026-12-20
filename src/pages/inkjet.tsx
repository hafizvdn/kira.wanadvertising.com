import {
  ArrowUpRight, Check, Copy, Image as ImageIcon, Minus, Plus, Printer, RotateCcw, Save, Trash2, X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { CalcLayout, Section } from '@/components/calc/calc-layout'
import { CalcNav } from '@/components/calc/calc-nav'
import { NumberField } from '@/components/calc/fields'
import { PreviewCard } from '@/components/calc/preview-card'
import { QuoteActions } from '@/components/calc/quote-actions'
import { Stats, TotalCard } from '@/components/calc/total-card'
import { InkjetArtworkGuide } from '@/components/inkjet/artwork-guide'
import { copyPreviewImage } from '@/components/inkjet/copy-preview'
import { InkjetCategoryIcon, InkjetPreviewSvg } from '@/components/inkjet/inkjet-preview'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useI18n } from '@/lib/i18n-context'
import { usePrices } from '@/lib/price-context'
import {
  clearInkjetDraft, defaultInkjetState, deleteInkjetSavedPrice, deriveInkjet, DESIGN_BY_CODE, DESIGN_TIERS,
  formatStdSheet, getInkjetCategoryBySlug, INKJET_CATEGORIES, INKJET_LABEL_SHEETS, INKJET_UNITS,
  inkjetRateOf, loadInkjetDraft, loadInkjetSavedPrice, POSTER_READY_SIZES, PRINT_TYPE_NOTES, resolveInkjetConfig,
  saveInkjetDraft, saveInkjetSavedPrice, STICKER_LEVEL3_OPTIONS, STICKER_SUB_OPTIONS, STICKER_TYPES,
  UV_PRINT_OPTIONS,
  type InkjetCategoryDef, type InkjetCustomerType, type InkjetDesignCode, type InkjetOrientation,
  type InkjetPaymentTerm, type InkjetSpecState, type MkLaminate, type PosterReadySizeCode, type StickerTypeName,
} from '@/lib/pricing/inkjet'
import { fabricRateKey, FABRIC_ROWS } from '@/lib/pricing/inkjet-price-list'
import type { QuoteLine } from '@/lib/quote'
import { go, useLocation } from '@/lib/router'
import { money } from '@/lib/units'
import { cn } from '@/lib/utils'

function InkjetPicker() {
  const { lang, t } = useI18n()
  const { prices } = usePrices()
  const cfg = useMemo(() => resolveInkjetConfig(prices), [prices])
  const ms = lang === 'ms'
  const hiRate = (ink: string, mat: string) => inkjetRateOf('Retail', ink, mat, 11, prices) ?? Infinity
  const minTarp = hiRate('Solvent Ink 720 Dpi', 'Tarpaulin 340gsm')
  const minPoster = Math.min(
    hiRate('UV Ink 1200 Dpi', 'Synthetic Paper 180micron'),
    hiRate('Epson Ink 1440 Dpi', 'Synthetic Paper 180micron'),
    hiRate('UV Ink 1200 Dpi', 'Canvas 400micron'),
  )
  const minMag = Math.round(cfg.magneticCost * cfg.magneticRetailMult * 20) / 20

  const rateTextFor = (c: InkjetCategoryDef) => {
    const unit = ms ? 'kps' : 'sqft'
    if (c.slug === 'sticker') return c.fromRate[lang]
    if (c.slug === 'fabric') return `${t.fromLabel} ${Math.min(...FABRIC_ROWS.map((f) => cfg.rows[fabricRateKey(f.code, 'cut')])).toFixed(2)} / ${unit}`
    if (c.slug === 'magnetic_sheet') return `${t.fromLabel} ${minMag.toFixed(2)} / ${unit}`
    if (c.slug === 'poster') return `${t.fromLabel} ${minPoster.toFixed(2)} / ${unit}`
    return `${t.fromLabel} ${minTarp.toFixed(2)} / ${unit}`
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pt-4 pb-16 sm:px-6 lg:pt-6 xl:max-w-[1380px] xl:px-8 2xl:max-w-[1760px]">
      <div className="mb-5 flex flex-col gap-3 lg:mb-7 lg:flex-row-reverse lg:items-end lg:justify-between lg:border-b lg:border-border/60 lg:pb-5">
        <CalcNav current="inkjet" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-500/12 text-sky-700 ring-1 ring-sky-500/30 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/30">
              <Printer className="size-5" strokeWidth={1.8} />
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.catInkjet}</h1>
            <Badge variant="outline" className="border-sky-500/35 bg-sky-500/10 text-[11px] font-bold text-sky-700 dark:text-sky-300">
              {ms ? '9 Kategori Aktif' : '9 Live Categories'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{t.inkjetPickerSub}</p>
        </div>
      </div>

      {/* 9 Live Category Cards Grid */}
      <div className="stagger-cards grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {INKJET_CATEGORIES.map((c, idx) => (
          <a
            key={c.slug}
            href={`#/inkjet/${c.slug}`}
            className="group rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
          >
            <Card className="relative flex h-full flex-col justify-between gap-0 overflow-hidden border border-border/80 bg-card p-0 shadow-2xs ring-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-sky-500/70 group-hover:shadow-md dark:group-hover:border-sky-400/60">
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="grid size-12 shrink-0 place-items-center rounded-xl ring-1 ring-black/5 dark:ring-white/10"
                    style={{ backgroundColor: `${c.accentHex}1c`, color: c.accentHex }}
                  >
                    <InkjetCategoryIcon slug={c.slug} className="size-8" />
                  </div>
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
                </div>

                <div className="mt-4">
                  <h2 className="text-base font-extrabold tracking-tight text-foreground">{c.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.desc[lang]}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: `${c.accentHex}14`, color: c.accentHex }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border/60 bg-muted/30 px-5 py-3 text-xs font-semibold">
                <span style={{ color: c.accentHex }}>{rateTextFor(c)}</span>
                <span className="text-muted-foreground transition-colors group-hover:text-foreground">
                  {t.beCalcCta}
                </span>
              </div>
            </Card>
          </a>
        ))}
      </div>
    </main>
  )
}

function InkjetCalculator({ categoryDef }: { categoryDef: InkjetCategoryDef }) {
  const { lang, t } = useI18n()
  const { prices } = usePrices()
  const cfg = useMemo(() => resolveInkjetConfig(prices), [prices])
  const ms = lang === 'ms'

  const [spec, setSpec] = useState<InkjetSpecState>(() => loadInkjetDraft(categoryDef.name))
  const [savedTick, setSavedTick] = useState(0)
  const [copyingPng, setCopyingPng] = useState(false)
  const [pngCopied, setPngCopied] = useState(false)
  const [fallbackPngUrl, setFallbackPngUrl] = useState<string | null>(null)
  const previewSvgRef = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    saveInkjetDraft(spec)
  }, [spec])

  useEffect(() => () => {
    if (fallbackPngUrl) URL.revokeObjectURL(fallbackPngUrl)
  }, [fallbackPngUrl])

  const baseDerived = useMemo(() => deriveInkjet(spec, null, prices), [spec, prices])
  const savedManualPrice = useMemo(
    () => (savedTick >= 0 ? loadInkjetSavedPrice(baseDerived.storageKey) : null),
    [baseDerived.storageKey, savedTick],
  )
  const d = useMemo(
    () => (savedManualPrice !== null && !baseDerived.rateLocked ? deriveInkjet(spec, savedManualPrice, prices) : baseDerived),
    [spec, savedManualPrice, baseDerived, prices],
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

  const onSelectReadySize = (code: Exclude<PosterReadySizeCode, ''>) => {
    const r = POSTER_READY_SIZES.find((x) => x.code === code)
    if (!r) return
    const ori = spec.orientation || 'Portrait'
    const a = Math.min(r.wMm, r.hMm)
    const b = Math.max(r.wMm, r.hMm)
    patch({
      readySize: code,
      unit: '0.03937007874',
      orientation: ori,
      width: String(ori === 'Portrait' ? a : b),
      height: String(ori === 'Portrait' ? b : a),
    })
  }

  const onUnitChange = (nextUnit: string) => {
    const r = POSTER_READY_SIZES.find((x) => x.code === spec.readySize)
    const uObj = INKJET_UNITS.find((x) => x.value === nextUnit)
    if (r && uObj && spec.width && spec.height) {
      const conv = (mm: number) => String(+(mm / 25.4 / uObj.inchesPerUnit).toFixed(2))
      const a = conv(r.wMm)
      const b = conv(r.hMm)
      const wide = Number(spec.width) >= Number(spec.height)
      patch({ unit: nextUnit, width: wide ? b : a, height: wide ? a : b })
      return
    }
    patch({ unit: nextUnit })
  }

  const onDimBlur = () => {
    if (d.hideOrientation) return
    const w = Number(spec.width)
    const h = Number(spec.height)
    if (!spec.width || !spec.height || !Number.isFinite(w) || !Number.isFinite(h) || w === h) return
    if (spec.category === 'Bunting') setOrientation('Portrait', true)
    else setOrientation(w > h ? 'Landscape' : 'Portrait', false)
  }

  const onStickerTypeChange = (v: StickerTypeName) => {
    patch({
      stickerType: v,
      stickerOption: '',
      stickerSubOption: '',
      printType: '',
      material: '',
      finishing: '',
      stdSheetSize: '',
      uvPrintOption: '',
      inkPrintOption: '',
      inkApplication: '',
      lamination: '',
      plotCutW: '',
      plotCutH: '',
    })
  }

  const onStickerOptionChange = (v: string) => {
    const dropFeet = ['Standard Mirrorkote', 'Digital UV Label Sticker', 'Inkjet Label Sticker'].includes(v)
    patch({
      stickerOption: v,
      stickerSubOption: '',
      unit: dropFeet && spec.unit === '12' ? '' : spec.unit,
      printType: v === 'Digital UV Label Sticker' ? 'Digital UV Ink 2880dpi' : '',
      material: '',
      finishing: v === 'Inkjet Label Sticker' ? 'Die-Cut Pages' : '',
      stdSheetSize: '',
      uvPrintOption: '',
      inkPrintOption: '',
      inkApplication: '',
      lamination: '',
      plotCutW: '',
      plotCutH: '',
    })
  }

  const onStickerSubOptionChange = (v: string) => {
    patch({
      stickerSubOption: v,
      qty: v === 'Mixed Shape Labels' ? '50' : '',
      printType: spec.stickerType === 'Vehicle Sticker' ? '' : spec.printType,
      material: spec.stickerType === 'Vehicle Sticker' ? '' : spec.material,
      finishing: v === 'Mixed Shape Labels' ? 'Sheet Form (Mixed Shapes)' : '',
      stdSheetSize: '',
      lamination: '',
    })
  }

  const onSheetsInput = (raw: string) => {
    const n = Number(raw)
    if (d.sticker.isMixedShape) {
      patch({ qty: raw })
      return
    }
    if (d.sheetCapacity.cap > 0 && Number.isInteger(n) && n >= 1) {
      patch({ qty: String(n * d.sheetCapacity.cap) })
    } else if (raw === '') {
      patch({ qty: '' })
    }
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

  const onCopyPreviewPng = async () => {
    if (!previewSvgRef.current || !d.sizeValid) {
      toast.error(ms ? 'Isi saiz dahulu untuk salin pratonton.' : 'Fill in the size first.')
      return
    }
    setCopyingPng(true)
    try {
      const res = await copyPreviewImage(previewSvgRef.current, spec, d)
      if (res.copied) {
        setPngCopied(true)
        toast.success(ms ? 'Pratonton PNG disalin ke papan keratan.' : 'Preview PNG copied to clipboard.')
        setTimeout(() => setPngCopied(false), 2500)
      } else if (res.fallbackUrl) {
        if (fallbackPngUrl) URL.revokeObjectURL(fallbackPngUrl)
        setFallbackPngUrl(res.fallbackUrl)
        toast.info(ms ? 'Klik kanan pada imej untuk salin atau simpan.' : 'Clipboard blocked — preview opened below to copy or save.')
      }
    } catch {
      toast.error(ms ? 'Gagal menjana imej pratonton.' : 'Could not create the preview image.')
    } finally {
      setCopyingPng(false)
    }
  }

  // Step gating helper (reordered for Inkjet Label where Print Type=2, Material=3, Unit=4, Size=5)
  const stepLocked = (stepIndex: number) => stepIndex > d.openStep
  const unitStepIdx = d.sticker.isInkjetLabel ? 4 : 2
  const sizeStepIdx = d.sticker.isInkjetLabel ? 5 : 3
  const ptStepIdx = d.sticker.isInkjetLabel ? 2 : 4
  const matStepIdx = d.sticker.isInkjetLabel ? 3 : 5

  // Material detail string for summary & quote
  const matDetailSuffix = [
    d.effectiveUvPrintOption,
    d.effectiveInkPrintOption
      ? `${d.effectiveInkPrintOption}${d.effectiveInkApplication ? ` · ${d.effectiveInkApplication}` : ''}${d.plotCutValid && d.unitObj ? ` · plot cut ${d.plotCutWNum} × ${d.plotCutHNum} ${d.unitObj.abbr}` : ''}`
      : '',
    d.effectiveLamination,
  ].filter(Boolean).join(' · ')
  const fullMaterialLabel = d.hideMaterial
    ? 'Standard Mirrorkote'
    : `${d.effectiveMaterial || '—'}${matDetailSuffix ? ` (${matDetailSuffix})` : ''}`

  // QuoteLine for Copy / WhatsApp / Print PDF Quote
  const uAbbr = d.unitObj?.abbr ?? ''
  const uInches = d.unitObj?.inchesPerUnit ?? 1
  const quoteLine: QuoteLine | null = d.ready && d.unitObj ? {
    item: `Inkjet Printing — ${spec.category === 'Sticker' && d.sticker.type ? `Sticker (${d.sticker.labelPath})` : spec.category}${spec.customerType === 'Agent' ? ' (Agent)' : ''}`,
    spec: [
      `${ms ? 'Saiz' : 'Size'}: ${
        d.sticker.isMixedShape
          ? 'A4 sheet (mixed shapes)'
          : `${d.widthNum} × ${d.heightNum} ${d.unitObj.label}${d.hideOrientation ? '' : ` (${spec.orientation})`} · ${d.actualAreaPerPc.toFixed(2)} sqft / pc`
      }${d.sticker.isFstd && d.effectiveStdSheet ? ` · Sheet ${d.effectiveStdSheet} (${d.sheetsNeeded} sheet${d.sheetsNeeded > 1 ? 's' : ''})` : ''}${
        d.panelSplit ? ` · ${d.panelSplit.count} panels (${+(d.panelSplit.panelWIn / uInches).toFixed(2)} × ${+(d.panelSplit.panelHIn / uInches).toFixed(2)} ${uAbbr} joined)` : ''
      }`,
      ...(!d.hidePrintType && d.effectivePrintType
        ? [`${ms ? 'Cetakan' : 'Print type'}: ${d.effectivePrintType}${PRINT_TYPE_NOTES[d.effectivePrintType] ? ` (${PRINT_TYPE_NOTES[d.effectivePrintType]})` : ''}`]
        : []),
      `${ms ? 'Bahan' : 'Material'}: ${fullMaterialLabel}`,
      ...(d.hideFinishing
        ? (d.mkAddOnLabel ? [`Add-on finishing: ${d.mkAddOnLabel}`] : [])
        : [`${ms ? 'Kemasan' : 'Finishing'}: ${d.effectiveFinishing}${d.finishingTotal > 0 ? ` (${money(d.finishingTotal)})` : ''}`]),
      ...(d.sticker.isSheetMode && d.sheetCapacity.cap > 0 && !d.sticker.isMixedShape
        ? [`Sheet capacity: ${d.sheetCapacity.cap} pcs, sheets needed: ${d.sheetsNeeded}`]
        : []),
      ...(d.laminationNote ? [d.laminationNote] : []),
      ...(d.designFee > 0 ? [`Design: ${spec.design ? DESIGN_BY_CODE[spec.design].label : ''} ${money(d.designFee)}${spec.design === 'CU' && spec.designBrief.trim() ? ` (${spec.designBrief.trim()})` : ''}`] : []),
      ...(d.tripodQty > 0 ? [`Tripod stand: ${d.tripodQty} × ${money(d.tripodCost / d.tripodQty)} = ${money(d.tripodCost)}`] : []),
      ...(d.installationCost > 0 ? [`Installation: ${money(d.installationCost)}${spec.installationNote.trim() ? ` (${spec.installationNote.trim()})` : ''}`] : []),
      ...(d.isLoPo ? [`LO / PO Credit Surcharge (${cfg.lopoPct}%): ${money(d.creditSurcharge)}`] : []),
      ...(d.roundingDiscount > 0 ? [`Rounding discount: -${money(d.roundingDiscount)}`] : []),
      ...(d.leadTimeText ? [`Lead time: ${d.leadTimeText}`] : []),
    ],
    qty: d.qtyNum,
    unitPrice: d.qtyNum > 0 ? d.total / d.qtyNum : 0,
    total: d.total,
    paymentNote: d.paymentNote || undefined,
  } : null

  const actions = <QuoteActions line={quoteLine} />

  const topBar = (
    <div className="mb-4 lg:mb-5">
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
        {INKJET_CATEGORIES.map((c) => {
          const active = c.slug === categoryDef.slug
          return (
            <button
              key={c.slug}
              type="button"
              onClick={() => go('inkjet', c.slug)}
              className={cn(
                'h-8 shrink-0 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors',
                !active && 'border-border/80 bg-card text-muted-foreground hover:border-sky-500/50 hover:text-foreground',
                active && 'border-sky-600 bg-sky-600 text-white shadow-2xs dark:border-sky-400 dark:bg-sky-500',
              )}
            >
              {c.name}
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
    [ms ? 'Kategori' : 'Category', spec.category === 'Sticker' && d.sticker.type ? `Sticker · ${d.sticker.labelPath}` : spec.category],
    [ms ? 'Saiz' : 'Size', d.sizeValid && d.unitObj ? (d.sticker.isMixedShape ? 'A4 sheet (mixed shapes)' : `${d.widthNum} × ${d.heightNum} ${d.unitObj.label}`) : '—'],
    ...(d.sticker.isFstd && d.effectiveStdSheet
      ? [
          ['Sheet size', d.effectiveStdSheet] as [string, string],
          ['Sheets needed', d.sheetsNeeded > 0 ? String(d.sheetsNeeded) : '—'] as [string, string],
        ]
      : []),
    ...(d.panelSplit && d.unitObj
      ? [['Panels', `${d.panelSplit.count} × ${+(d.panelSplit.panelWIn / uInches).toFixed(2)} × ${+(d.panelSplit.panelHIn / uInches).toFixed(2)} ${uAbbr} (joined)`] as [string, string]]
      : []),
    ...(!d.hideOrientation ? [[ms ? 'Orientasi' : 'Orientation', spec.orientation || '—'] as [string, string]] : []),
    ...(!d.hidePrintType ? [[ms ? 'Jenis Cetakan' : 'Print type', d.effectivePrintType || '—'] as [string, string]] : []),
    [ms ? 'Bahan' : 'Material', fullMaterialLabel],
    ...(d.hideFinishing
      ? [['Add-on finishing', d.mkAddOnLabel || '—'] as [string, string]]
      : [[ms ? 'Kemasan' : 'Finishing', d.effectiveFinishing || '—'] as [string, string]]),
    [t.quantity, d.qtyValid ? `${d.qtyNum}${d.sticker.isMixedShape ? ' sheets (A4)' : ''}` : '—'],
    ['Design', spec.design && d.allowedDesignCodes.includes(spec.design) ? DESIGN_BY_CODE[spec.design].label : '—'],
  ]

  const pkgInputValue = d.rateLocked
    ? (d.packagePrice !== null ? d.packagePrice.toFixed(2) : '')
    : spec.manualPackagePrice || (savedManualPrice !== null ? String(savedManualPrice) : '')

  // --- Modular Form Step Blocks (so Inkjet Label & FSTD can cleanly reorder) ---
  const unitBlock = !d.sticker.isMixedShape && (
    <fieldset key="unit" disabled={stepLocked(unitStepIdx)} className="col-span-2 grid gap-1.5 disabled:opacity-45">
      <Label htmlFor="ink-unit" className="text-xs font-medium text-muted-foreground">
        {t.unit} <span className="text-rose-600">*</span>
      </Label>
      <Select value={d.unitObj?.value ?? ''} disabled={stepLocked(unitStepIdx)} onValueChange={onUnitChange}>
        <SelectTrigger id="ink-unit" className="h-11 w-full bg-card text-sm dark:bg-input/30">
          <SelectValue placeholder={ms ? 'Pilih unit' : 'Select unit'} />
        </SelectTrigger>
        <SelectContent position="popper">
          {INKJET_UNITS.filter((u) => !(d.hideFeetUnit && u.value === '12')).map((u) => (
            <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {d.sheetNote && <p className="text-[11px] text-muted-foreground">{d.sheetNote}</p>}
    </fieldset>
  )

  const sizeBlock = !d.sticker.isMixedShape && (
    <fieldset key="size" disabled={stepLocked(sizeStepIdx)} className="col-span-2 grid grid-cols-2 gap-3 disabled:opacity-45">
      <NumberField
        id="ink-w"
        label={<>{t.width} <span className="text-muted-foreground">→</span> <span className="text-rose-600">*</span></>}
        suffix={d.unitObj?.abbr}
        value={spec.width}
        min={0.01}
        step={d.unitObj?.abbr === 'mm' ? 10 : 1}
        disabled={stepLocked(sizeStepIdx)}
        placeholder={d.unitObj ? `Min ${d.minDimUnit}` : ''}
        onChange={(v) => patch({ width: v, readySize: '' })}
        onBlur={onDimBlur}
      />
      <NumberField
        id="ink-h"
        label={<>{t.height} <span className="text-muted-foreground">↑</span> <span className="text-rose-600">*</span></>}
        suffix={d.unitObj?.abbr}
        value={spec.height}
        min={0.01}
        step={d.unitObj?.abbr === 'mm' ? 10 : 1}
        disabled={stepLocked(sizeStepIdx)}
        placeholder={d.unitObj ? `Min ${d.minDimUnit}` : ''}
        onChange={(v) => patch({ height: v, readySize: '' })}
        onBlur={onDimBlur}
      />
      {d.stickerSub.showInkSheet && (
        <div className="col-span-2 grid gap-1.5">
          <Label htmlFor="ink-shs" className="text-xs font-medium text-muted-foreground">
            Sheet size (H × W)
          </Label>
          <Select value={spec.inkSheetSize} disabled={stepLocked(sizeStepIdx)} onValueChange={(v) => patch({ inkSheetSize: v })}>
            <SelectTrigger id="ink-shs" className="h-10 w-full bg-card text-sm dark:bg-input/30">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {INKJET_LABEL_SHEETS.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {d.sizeError && (
        <p className="col-span-2 text-xs font-medium text-rose-600 dark:text-rose-400">{d.sizeError}</p>
      )}
      {d.sizeNote && (
        <p className="col-span-2 rounded-lg border border-brand/40 bg-cream px-3 py-2 text-xs text-cream-foreground">
          {d.sizeNote}
        </p>
      )}
    </fieldset>
  )

  const mkFinishBlock = d.stickerSub.showMkFinish && d.sizeValid && (
    <fieldset key="mkfin" className="col-span-2 grid gap-2">
      <Label className="text-xs font-medium text-muted-foreground">Add-on Finishing</Label>
      <div className="flex flex-wrap gap-1.5">
        {([
          { id: 'none' as MkLaminate, label: 'No Laminate' },
          { id: 'gloss' as MkLaminate, label: 'Gloss Laminate' },
          { id: 'matte' as MkLaminate, label: 'Matte Laminate' },
        ]).map((opt) => (
          <Button
            key={opt.id}
            type="button"
            size="sm"
            variant={spec.mkLaminate === opt.id ? 'default' : 'outline'}
            onClick={() => patch({ mkLaminate: opt.id })}
            className={cn('h-9 text-xs font-semibold', spec.mkLaminate !== opt.id && 'bg-background')}
          >
            {opt.label}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant={spec.mkDieCut ? 'default' : 'outline'}
          onClick={() => patch({ mkDieCut: !spec.mkDieCut })}
          className={cn('h-9 text-xs font-semibold', !spec.mkDieCut && 'bg-background')}
        >
          Die Cut
        </Button>
      </div>
    </fieldset>
  )

  const printTypeBlock = !d.hidePrintType && (
    <fieldset key="ptype" disabled={stepLocked(ptStepIdx)} className="col-span-2 grid gap-1.5 disabled:opacity-45">
      <Label htmlFor="ink-ptype" className="text-xs font-medium text-muted-foreground">
        {ms ? 'Jenis Cetakan' : 'Print type'} <span className="text-rose-600">*</span>
      </Label>
      <Select
        value={d.effectivePrintType}
        disabled={stepLocked(ptStepIdx)}
        onValueChange={(v) => patch({ printType: v, inkPrintOption: '', lamination: '' })}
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
      {d.stickerSub.showWhiteInkWarn && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          (Please choose UV Ink 1200 Dpi if you wish to print with white ink.)
        </p>
      )}
    </fieldset>
  )

  const stdSheetAndLamControls = (lockStep: number) => (
    <>
      {d.stickerSub.showStdSheet && (
        <div className="grid gap-1.5">
          <Label htmlFor="ink-fls" className="text-xs font-medium text-muted-foreground">
            Sheet size (H × W)
          </Label>
          <Select
            value={spec.stdSheetSize || '__auto__'}
            disabled={stepLocked(lockStep)}
            onValueChange={(v) => patch({ stdSheetSize: v === '__auto__' ? '' : v })}
          >
            <SelectTrigger id="ink-fls" className="h-10 w-full bg-card text-sm dark:bg-input/30">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="__auto__">Auto (best fit sheet)</SelectItem>
              {d.availableStdSheets.map(([sh, sw]) => {
                const lbl = formatStdSheet(sh, sw)
                return <SelectItem key={lbl} value={lbl}>{lbl}</SelectItem>
              })}
            </SelectContent>
          </Select>
          {!spec.stdSheetSize && (
            <p className="text-[11px] text-muted-foreground">
              {d.qtyValid
                ? `Chosen for you: ${d.autoStdSheet} (least material for your size and quantity).`
                : 'The best sheet size will be chosen for you once you enter the quantity.'}
            </p>
          )}
        </div>
      )}

      {d.stickerSub.showILam && (
        <div className="grid gap-1.5">
          <Label htmlFor="ink-ilam" className="text-xs font-medium text-muted-foreground">
            Lamination <span className="text-rose-600">*</span>
          </Label>
          <Select value={d.effectiveLamination} disabled={stepLocked(lockStep)} onValueChange={(v) => patch({ lamination: v })}>
            <SelectTrigger id="ink-ilam" className="h-10 w-full bg-card text-sm dark:bg-input/30">
              <SelectValue placeholder="Select lamination" />
            </SelectTrigger>
            <SelectContent position="popper">
              {d.stickerSub.iLamOptions.map((opt) => (
                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  )

  const materialBlock = !d.hideMaterial && (
    <fieldset key="mat" disabled={stepLocked(matStepIdx)} className="col-span-2 grid gap-2 disabled:opacity-45">
      <div className="grid gap-1.5">
        <Label htmlFor="ink-mat" className="text-xs font-medium text-muted-foreground">
          {t.material} <span className="text-rose-600">*</span>
        </Label>
        <Select value={d.effectiveMaterial} disabled={stepLocked(matStepIdx)} onValueChange={(v) => patch({ material: v })}>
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
        {d.materialNote && <p className="text-[11px] leading-relaxed text-muted-foreground">{d.materialNote}</p>}
      </div>

      {/* Digital UV PET Transparent print option */}
      {d.stickerSub.showUvOpt && (
        <div className="grid gap-1.5">
          <Label htmlFor="ink-uvopt" className="text-xs font-medium text-muted-foreground">
            Print option <span className="text-rose-600">*</span>
          </Label>
          <Select value={d.effectiveUvPrintOption} disabled={stepLocked(matStepIdx)} onValueChange={(v) => patch({ uvPrintOption: v })}>
            <SelectTrigger id="ink-uvopt" className="h-10 w-full bg-card text-sm dark:bg-input/30">
              <SelectValue placeholder="Select print option" />
            </SelectTrigger>
            <SelectContent position="popper">
              {UV_PRINT_OPTIONS.map((opt) => (
                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Clear / Frosted / Roadtax Print option + Application + Plot Cut */}
      {d.stickerSub.showIOpt && (
        <div className="grid gap-2 rounded-xl border border-border/80 bg-muted/25 p-3">
          <div className="grid gap-1.5">
            <Label htmlFor="ink-iopt" className="text-xs font-medium text-muted-foreground">
              Print option <span className="text-rose-600">*</span>
            </Label>
            <Select
              value={d.effectiveInkPrintOption}
              disabled={stepLocked(matStepIdx)}
              onValueChange={(v) => patch({
                inkPrintOption: v,
                ...(v === 'With White Sticker Lamination' ? { inkApplication: 'Stick from Inside (Reverse)' } : {}),
                ...(v !== 'With Plot Cutting' ? { plotCutW: '', plotCutH: '' } : {}),
              })}
            >
              <SelectTrigger id="ink-iopt" className="h-10 w-full bg-card text-sm dark:bg-input/30">
                <SelectValue placeholder="Select print option" />
              </SelectTrigger>
              <SelectContent position="popper">
                {d.stickerSub.iOptOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {d.plotCutActive && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2 text-xs font-medium text-muted-foreground">
                Plot cut area, width × height ({d.unitObj?.abbr || 'same unit'}) <span className="text-rose-600">*</span>
              </div>
              <NumberField
                id="ink-pcw"
                label="Plot W"
                suffix={d.unitObj?.abbr}
                min={0.01}
                step={0.5}
                value={spec.plotCutW}
                disabled={stepLocked(matStepIdx)}
                onChange={(v) => patch({ plotCutW: v })}
              />
              <NumberField
                id="ink-pch"
                label="Plot H"
                suffix={d.unitObj?.abbr}
                min={0.01}
                step={0.5}
                value={spec.plotCutH}
                disabled={stepLocked(matStepIdx)}
                onChange={(v) => patch({ plotCutH: v })}
              />
              {d.plotCutNote && (
                <p className={cn('col-span-2 text-[11px]', d.plotCutWNum > 0 && d.plotCutHNum > 0 && !d.plotCutValid ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-muted-foreground')}>
                  {d.plotCutNote}
                </p>
              )}
            </div>
          )}

          {d.stickerSub.showIApp && (
            <div className="grid gap-1.5">
              <Label htmlFor="ink-iapp" className="text-xs font-medium text-muted-foreground">
                Application <span className="text-rose-600">*</span>
              </Label>
              <Select
                value={d.effectiveInkApplication}
                disabled={stepLocked(matStepIdx) || Boolean(d.stickerSub.iAppForced)}
                onValueChange={(v) => patch({ inkApplication: v })}
              >
                <SelectTrigger id="ink-iapp" className="h-10 w-full bg-card text-sm dark:bg-input/30">
                  <SelectValue placeholder="Select application" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {d.stickerSub.iAppOptions.map((opt) => (
                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {d.stickerSub.iAppNote && <p className="text-[11px] text-muted-foreground">{d.stickerSub.iAppNote}</p>}
            </div>
          )}
        </div>
      )}

      {/* Non-FSTD Lamination sits inside Material step */}
      {!d.sticker.isFstd && stdSheetAndLamControls(matStepIdx)}
    </fieldset>
  )

  const finishingBlock = !d.hideFinishing && (
    <fieldset key="fin" disabled={stepLocked(6)} className="col-span-2 grid gap-2 disabled:opacity-45">
      <Label htmlFor="ink-fin" className="text-xs font-medium text-muted-foreground">
        {t.finishing} <span className="text-rose-600">*</span>
      </Label>
      <Select value={d.effectiveFinishing} disabled={stepLocked(6)} onValueChange={(v) => patch({ finishing: v })}>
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
            <NumberField id="ink-nw" label="Wood / pc" value={spec.woodCount} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ woodCount: v })} />
          )}
          {d.activeFinishingFields.includes('pipe') && (
            <NumberField id="ink-np" label="PVC pipes / pc" value={spec.pipeCount} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ pipeCount: v })} />
          )}
          {d.activeFinishingFields.includes('nail') && (
            <>
              <NumberField id="ink-nnt" label="Nails top / pc" value={spec.nailTop} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ nailTop: v })} />
              <NumberField id="ink-nnb" label="Nails bottom / pc" value={spec.nailBottom} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ nailBottom: v })} />
            </>
          )}
          {d.activeFinishingFields.includes('wire') && (
            <>
              <NumberField id="ink-nwt" label="Wires top / pc" value={spec.wireTop} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ wireTop: v })} />
              <NumberField id="ink-nwb" label="Wires bottom / pc" value={spec.wireBottom} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ wireBottom: v })} />
            </>
          )}
          {d.activeFinishingFields.includes('ceye') && (
            <>
              <NumberField id="ink-nct" label="Eyelets top" value={spec.eyeTop} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ eyeTop: v })} />
              <NumberField id="ink-ncb" label="Eyelets bottom" value={spec.eyeBottom} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ eyeBottom: v })} />
              <NumberField id="ink-ncl" label="Eyelets left" value={spec.eyeLeft} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ eyeLeft: v })} />
              <NumberField id="ink-ncr" label="Eyelets right" value={spec.eyeRight} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ eyeRight: v })} />
              <p className="col-span-2 text-[11px] text-muted-foreground">
                1 eyelet is free for every 5 ft (60 in) of perimeter; each extra eyelet is {money(cfg.eyelet)}.
              </p>
            </>
          )}
          {d.activeFinishingFields.includes('stringw') && (
            <>
              <NumberField id="ink-nw2" label="Strings / pc" value={spec.stringFoldCount} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ stringFoldCount: v })} />
              <NumberField id="ink-nst" label="Outside / side" suffix="ft" value={spec.stringOutsideFt} min={1} step={0.5} disabled={stepLocked(6)} onChange={(v) => patch({ stringOutsideFt: v })} />
              {d.stringSummaryNote && (
                <p className="col-span-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {d.stringSummaryNote}
                </p>
              )}
            </>
          )}
          {d.activeFinishingFields.includes('string') && (
            <>
              <NumberField id="ink-ns" label="Strings / pc" value={spec.stringLooseCount} integer min={0} disabled={stepLocked(6)} onChange={(v) => patch({ stringLooseCount: v })} />
              <NumberField id="ink-nsl" label="Length / string" suffix="ft" value={spec.stringLooseLengthFt} min={3} step={0.5} disabled={stepLocked(6)} onChange={(v) => patch({ stringLooseLengthFt: v })} />
              <p className="col-span-2 text-[11px] text-muted-foreground">
                4mm string charged per length (minimum 3 ft per string).
              </p>
            </>
          )}
        </div>
      )}
    </fieldset>
  )

  const qtyBlock = (
    <fieldset key="qty" disabled={stepLocked(7)} className="col-span-2 grid gap-2 disabled:opacity-45">
      <div className={cn('grid gap-3', d.sticker.isSlMode && !d.sticker.isMixedShape ? 'grid-cols-2' : 'grid-cols-1')}>
        {!d.sticker.isMixedShape && (
          <NumberField
            id="ink-qty"
            label={<>{d.sticker.isSlMode ? 'Sticker Quantity' : t.quantity} <span className="text-rose-600">*</span></>}
            value={spec.qty}
            integer
            min={1}
            suffix="pcs"
            disabled={stepLocked(7)}
            placeholder={ms ? 'Kuantiti' : 'Enter qty'}
            presets={d.sticker.isSheetMode ? undefined : [1, 2, 5, 10, 20]}
            onChange={(v) => patch({ qty: v })}
          />
        )}
        {d.sticker.isSlMode && (
          <NumberField
            id="ink-sheets"
            label={<>Sheets <span className="text-rose-600">*</span></>}
            value={d.sticker.isMixedShape ? spec.qty : (d.sheetsNeeded > 0 ? String(d.sheetsNeeded) : '')}
            integer
            min={d.moqSheets}
            suffix="sht"
            disabled={stepLocked(7) || !(d.sheetCapacity.cap > 0)}
            placeholder={String(d.moqSheets)}
            onChange={onSheetsInput}
          />
        )}
      </div>

      {d.sticker.isSlMode && (
        <p className="text-[11px] text-muted-foreground">
          {d.sticker.isDigitalUv ? 'Minimum order 50 sheets (A4).' : `Minimum order 1 sheet${d.stickerSub.showInkSheet || d.sticker.isFstd ? '.' : ' (A4).'}`}
        </p>
      )}
      {d.qtyError && (
        <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{d.qtyError}</p>
      )}

      {/* FSTD sheet selector & lamination sit right below Quantity */}
      {d.sticker.isFstd && stdSheetAndLamControls(7)}

      {/* Yellow dashed sheet capacity summary box */}
      {d.sticker.isSheetMode && !d.sticker.isMixedShape && d.sizeValid && d.sheetCapacity.cap > 0 && d.unitObj && (
        <div className="rounded-xl border-2 border-dashed border-brand bg-cream/85 px-3.5 py-2.5 text-center text-xs text-cream-foreground">
          {d.sheetNote && d.sticker.isSlMode && (
            <div className="mb-1 text-[11px] opacity-80">{d.sheetNote}</div>
          )}
          <div>
            Capacity per sheet ({+(d.sheetGeom.sheetWMm / 25.4 / uInches).toFixed(2)} {uAbbr} × {+(d.sheetGeom.sheetHMm / 25.4 / uInches).toFixed(2)} {uAbbr}):{' '}
            <b>{d.sheetCapacity.cap} pcs</b>
          </div>
          {d.qtyValid && (
            <>
              <div className="mt-0.5">
                Required: <b>{d.sheetsNeeded} sheet{d.sheetsNeeded > 1 ? 's' : ''}</b> for <b>{d.qtyNum} pcs</b>
              </div>
              <div className="mt-0.5 text-[11px] opacity-80">
                Estimated yield: {d.sheetsNeeded * d.sheetCapacity.cap} pcs ({d.sheetsNeeded * d.sheetCapacity.cap - d.qtyNum} extra).
              </div>
            </>
          )}
        </div>
      )}
    </fieldset>
  )

  return (
    <>
      <CalcLayout
        route="inkjet"
        title={`${t.catInkjet} — ${categoryDef.name}`}
        subtitle={categoryDef.desc[lang]}
        topBar={topBar}
        total={
          <TotalCard
            total={d.ready ? d.total : null}
            perPiece={d.ready ? d.pricePerPc : null}
            perPieceLabel={d.sticker.isMixedShape ? (ms ? 'SEHELAI' : 'PER SHEET') : undefined}
            pending={d.ready ? null : d.nextStepPrompt}
            paymentNote={d.paymentNote}
            formula={
              d.ready
                ? (d.ratePerSqft !== null
                    ? (d.sticker.isSheetMode
                        ? `${ms ? 'Harga mengikut helaian diperlukan' : 'Price from sheets needed'}${d.designFee > 0 ? ` + ${money(d.designFee)} design` : ''}`
                        : `${money(d.ratePerSqft)} / sqft${spec.category === 'Fabric' || spec.category === 'Magnetic Sheet' ? '' : ` (${d.billedTotalArea < 11 ? 'under 11 sqft' : '11+ sqft'} total area)`}${d.designFee > 0 ? ` + ${money(d.designFee)} design` : ''}`)
                    : (ms ? 'Harga pakej khas' : 'Custom package price'))
                : undefined
            }
            notices={[
              spec.customerType === 'Agent' && 'Agent Price',
              d.isLoPo && `LO/PO +${cfg.lopoPct}%`,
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
              {/* Sticker Type / Option / Level 3 Cascade */}
              {spec.category === 'Sticker' && (
                <div className="col-span-2 grid gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                  <div className="grid gap-1.5">
                    <Label htmlFor="ink-st" className="text-xs font-medium text-muted-foreground">
                      Sticker type <span className="text-rose-600">*</span>
                    </Label>
                    <Select value={spec.stickerType} onValueChange={(v) => onStickerTypeChange(v as StickerTypeName)}>
                      <SelectTrigger id="ink-st" className="h-11 w-full bg-card text-sm dark:bg-input/30">
                        <SelectValue placeholder="Please select sticker type" />
                      </SelectTrigger>
                      <SelectContent position="popper">
                        {STICKER_TYPES.map((st) => (
                          <SelectItem key={st} value={st}>{st}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {spec.stickerType && STICKER_SUB_OPTIONS[spec.stickerType] && (
                    <div className="grid gap-1.5">
                      <Label htmlFor="ink-ss" className="text-xs font-medium text-muted-foreground">
                        {spec.stickerType === 'Vehicle Sticker' ? 'Vehicle type' : 'Sticker option'} <span className="text-rose-600">*</span>
                      </Label>
                      <Select value={spec.stickerOption} onValueChange={onStickerOptionChange}>
                        <SelectTrigger id="ink-ss" className="h-10 w-full bg-card text-sm dark:bg-input/30">
                          <SelectValue placeholder="Please select" />
                        </SelectTrigger>
                        <SelectContent position="popper">
                          {STICKER_SUB_OPTIONS[spec.stickerType].map((opt) => (
                            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {d.stickerSubDesc && <p className="text-[11px] font-medium text-muted-foreground">{d.stickerSubDesc}</p>}
                      {d.stickerArtworkNote && (
                        <p className="rounded-lg border border-border/70 bg-card/80 px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground">
                          {d.stickerArtworkNote}{' '}
                          <span className="font-semibold text-rose-600 dark:text-rose-400">Please send the file in Ai CS 6</span>
                        </p>
                      )}
                    </div>
                  )}

                  {spec.stickerOption && STICKER_LEVEL3_OPTIONS[spec.stickerOption] && (
                    <div className="grid gap-1.5">
                      <Label htmlFor="ink-s3" className="text-xs font-medium text-muted-foreground">
                        {spec.stickerType === 'Vehicle Sticker' ? 'Sticker option' : 'Label shape'} <span className="text-rose-600">*</span>
                      </Label>
                      <Select value={spec.stickerSubOption} onValueChange={onStickerSubOptionChange}>
                        <SelectTrigger id="ink-s3" className="h-10 w-full bg-card text-sm dark:bg-input/30">
                          <SelectValue placeholder="Please select" />
                        </SelectTrigger>
                        <SelectContent position="popper">
                          {STICKER_LEVEL3_OPTIONS[spec.stickerOption].map((opt) => (
                            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {d.sticker.isMixedShape && (
                        <p className="text-[11px] text-muted-foreground">
                          A4 sheet 213 mm × 297 mm, safe zone 193 mm × 277 mm, Gap 2 mm (Die Cut).
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Step 1: Orientation + Poster Ready Sizes */}
              {!d.hideOrientation && (
                <fieldset disabled={stepLocked(1)} className="col-span-2 grid gap-2 disabled:opacity-45">
                  <div className="grid gap-1.5">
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
                  </div>

                  {spec.category === 'Poster' && (
                    <div className="grid gap-1.5 pt-1">
                      <Label className="text-xs font-medium text-muted-foreground">Ready size</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {POSTER_READY_SIZES.map((r) => {
                          const lu = d.unitObj ? d.unitObj.inchesPerUnit : 0.03937007874
                          const ln = d.unitObj ? d.unitObj.abbr : 'mm'
                          const conv = (mm: number) => +(mm / 25.4 / lu).toFixed(2)
                          const wMm = d.unitObj ? d.widthNum * d.unitObj.inchesPerUnit * 25.4 : 0
                          const hMm = d.unitObj ? d.heightNum * d.unitObj.inchesPerUnit * 25.4 : 0
                          const active = Boolean(d.unitObj)
                            && Math.abs(Math.min(wMm, hMm) - r.wMm) < 0.6
                            && Math.abs(Math.max(wMm, hMm) - r.hMm) < 0.6
                          return (
                            <Button
                              key={r.code}
                              type="button"
                              size="sm"
                              variant={active ? 'default' : 'outline'}
                              onClick={() => onSelectReadySize(r.code)}
                              className={cn('h-8 px-2.5 text-[11px] font-semibold', !active && 'bg-background')}
                            >
                              {r.code} ({conv(r.wMm)} × {conv(r.hMm)} {ln})
                            </Button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </fieldset>
              )}

              {/* Steps 2–7: Dynamic order for Inkjet Label vs FSTD vs Standard */}
              {d.sticker.isInkjetLabel ? (
                <>
                  {printTypeBlock}
                  {materialBlock}
                  {unitBlock}
                  {sizeBlock}
                  {finishingBlock}
                  {qtyBlock}
                </>
              ) : d.sticker.isFstd ? (
                <>
                  {unitBlock}
                  {sizeBlock}
                  {printTypeBlock}
                  {materialBlock}
                  {qtyBlock}
                  {finishingBlock}
                </>
              ) : (
                <>
                  {unitBlock}
                  {sizeBlock}
                  {mkFinishBlock}
                  {printTypeBlock}
                  {materialBlock}
                  {finishingBlock}
                  {qtyBlock}
                </>
              )}

              {/* Step 8: Design Tiers */}
              <fieldset disabled={stepLocked(8)} className="col-span-2 grid gap-2 disabled:opacity-45">
                <Label className="text-xs font-medium text-muted-foreground">
                  Design <span className="text-rose-600">*</span>
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {DESIGN_TIERS.filter((dt) => d.allowedDesignCodes.includes(dt.code)).map((dt) => {
                    const active = spec.design === dt.code
                    const chipLabel = dt.code === 'No' || dt.code === 'CU' ? dt.chip : `RM ${cfg.design[dt.code]}`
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
                        {chipLabel}
                      </Button>
                    )
                  })}
                </div>
                {spec.design && d.allowedDesignCodes.includes(spec.design) && (
                  <p className="text-[11px] italic text-muted-foreground">
                    {DESIGN_BY_CODE[spec.design].note}
                  </p>
                )}
                {spec.design === 'CU' && (
                  <div className="grid gap-2.5 rounded-xl border border-border/80 bg-muted/25 p-3">
                    <NumberField
                      id="ink-cu-fee"
                      label={<>Custom design price <span className="text-rose-600">*</span></>}
                      suffix="RM"
                      min={0}
                      step={5}
                      disabled={stepLocked(8)}
                      placeholder="0.00"
                      value={spec.customDesignFee}
                      onChange={(v) => patch({ customDesignFee: v })}
                    />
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
                        {spec.customerType === 'Agent'
                          ? `${money(cfg.tripodAgent)} / pc`
                          : `${money(cfg.tripodRetail)} / pc (${money(cfg.tripodRetailBulk)} if > 3)`} · per order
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

            {/* Artwork Safe-Zone Guide */}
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
                      { id: 'lo' as InkjetPaymentTerm, title: 'LO / PO (Credit Terms)', sub: 'Credit surcharge', tag: `+${cfg.lopoPct}%` },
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

              {/* Package price */}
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
                        ? `Kadar standard (${spec.customerType}). Tidak boleh diubah.`
                        : `Standard price from ${spec.customerType} rate table.`)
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

              {/* Installation (Pemasangan) — hidden for Label & Roadtax Sticker */}
              {!d.hideInstallation && (
                <div className="grid gap-2">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Installation (Pemasangan)
                  </Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['No', 'Yes'] as const).map((opt) => (
                      <Button
                        key={opt}
                        type="button"
                        size="sm"
                        variant={spec.installation === opt ? 'default' : 'outline'}
                        onClick={() => patch({
                          installation: opt,
                          ...(opt === 'No' ? { installationPrice: '', installationNote: '' } : {}),
                        })}
                        className={cn('h-9 text-xs font-bold', spec.installation !== opt && 'bg-background')}
                      >
                        {opt}
                      </Button>
                    ))}
                  </div>
                  {spec.installation === 'Yes' && (
                    <div className="grid gap-2.5 rounded-xl border border-border/80 bg-muted/25 p-3">
                      <NumberField
                        id="ink-instp"
                        label={<>Installation price <span className="text-rose-600">*</span></>}
                        suffix="RM"
                        min={0}
                        step={10}
                        placeholder="0.00"
                        value={spec.installationPrice}
                        onChange={(v) => patch({ installationPrice: v })}
                      />
                      <div className="grid gap-1">
                        <Label htmlFor="ink-instn" className="text-xs text-muted-foreground">Installation note</Label>
                        <Input
                          id="ink-instn"
                          type="text"
                          maxLength={120}
                          placeholder="e.g. Install at shop front, 2nd floor"
                          value={spec.installationNote}
                          onChange={(e) => patch({ installationNote: e.target.value })}
                          className="h-10 bg-card text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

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
                  <dd className="font-semibold tabular-nums">
                    {d.ratePerSqft !== null && !d.sticker.isSheetMode ? `${money(d.ratePerSqft)} / sqft` : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-1.5">
                  <dt className="text-muted-foreground">{d.sticker.isMixedShape ? 'Price / sheet' : t.pricePc}</dt>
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
                {d.installationCost > 0 && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <dt className="text-muted-foreground">Installation</dt>
                    <dd className="font-semibold tabular-nums">{money(d.installationCost)}</dd>
                  </div>
                )}
                {d.tripodQty > 0 && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <dt className="text-muted-foreground">Tripod stand ({d.tripodQty})</dt>
                    <dd className="font-semibold tabular-nums">{money(d.tripodCost)}</dd>
                  </div>
                )}
                {d.isLoPo && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <dt className="text-muted-foreground">Credit surcharge ({cfg.lopoPct}%)</dt>
                    <dd className="font-semibold text-amber-700 tabular-nums dark:text-amber-300">
                      {d.ready ? money(d.creditSurcharge) : '—'}
                    </dd>
                  </div>
                )}
                {(d.hasRoundingRule || d.roundingDiscount > 0) && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <dt className="text-muted-foreground">Rounding discount</dt>
                    <dd className="font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
                      {d.ready ? (d.roundingDiscount > 0 ? `− ${money(d.roundingDiscount)}` : 'RM 0.00') : '—'}
                    </dd>
                  </div>
                )}
              </dl>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                All customers: totals round down to the nearest 10 sen. Retail cash (non-Banner): totals ending under RM 0.50 round down to the ringgit.
              </p>
            </fieldset>
          </Section>
        }
        visuals={
          <>
            <Stats
              items={[
                [ms ? 'Saiz' : 'Size', d.sizeValid && d.unitObj ? (d.sticker.isMixedShape ? 'A4 (mixed)' : `${d.widthNum} × ${d.heightNum} ${d.unitObj.abbr}`) : '—'],
                [t.finishing, d.hideFinishing ? (d.mkAddOnLabel || '—') : (d.effectiveFinishing || '—')],
                [d.sticker.isMixedShape ? 'Price / sheet' : t.pricePc, d.ready ? money(d.pricePerPc) : '—'],
                [t.quantity, d.qtyValid ? String(d.qtyNum) : '—'],
              ]}
            />
            <PreviewCard
              title={ms ? 'Pratonton & Ringkasan Tempahan' : 'Preview & Order Summary'}
              large={<InkjetPreviewSvg state={spec} d={d} expanded />}
              footer={
                <div className="mt-3 space-y-3">
                  {/* Copy Preview PNG button */}
                  <div className="flex justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!d.sizeValid || copyingPng}
                      onClick={() => void onCopyPreviewPng()}
                      className="h-8 gap-1.5 bg-card px-3 text-xs font-semibold"
                    >
                      {pngCopied ? <Check className="size-3.5 text-emerald-600" /> : <ImageIcon className="size-3.5" />}
                      {copyingPng
                        ? (ms ? 'Menyediakan...' : 'Preparing...')
                        : pngCopied
                          ? (ms ? 'Disalin!' : 'Preview Copied!')
                          : (ms ? 'Salin Pratonton PNG' : 'Copy Preview PNG')}
                    </Button>
                  </div>

                  <div className="space-y-3 border-t border-border/70 pt-3">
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
                        {d.installationCost > 0 && (
                          <div className="flex justify-between gap-4 py-1.5">
                            <dt className="text-muted-foreground">Installation</dt>
                            <dd className="font-semibold tabular-nums">{money(d.installationCost)}</dd>
                          </div>
                        )}
                        {d.ready && d.isLoPo && (
                          <div className="flex justify-between gap-4 py-1.5">
                            <dt className="text-muted-foreground">Credit surcharge ({cfg.lopoPct}%)</dt>
                            <dd className="font-semibold tabular-nums">{money(d.creditSurcharge)}</dd>
                          </div>
                        )}
                        {d.ready && (
                          <div className="flex justify-between gap-4 py-1.5">
                            <dt className="text-muted-foreground">Subtotal</dt>
                            <dd className="font-semibold tabular-nums">{money(d.subtotalGross)}</dd>
                          </div>
                        )}
                        {d.ready && (d.hasRoundingRule || d.roundingDiscount > 0) && (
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
                      {d.leadTimeText && (
                        <p className="mt-2 text-[11px] font-medium text-muted-foreground">
                          Lead time: {d.leadTimeText}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              }
            >
              <InkjetPreviewSvg state={spec} d={d} svgRef={previewSvgRef} />
            </PreviewCard>
          </>
        }
      />

      {/* Fallback Preview PNG Modal (if browser blocks clipboard image write) */}
      {fallbackPngUrl && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
          onClick={() => setFallbackPngUrl(null)}
        >
          <div
            className="max-h-[92vh] max-w-4xl overflow-auto rounded-2xl bg-card p-4 text-center shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-muted-foreground">
                {ms
                  ? 'Klik kanan (atau tekan lama) pada imej untuk Salin atau Simpan.'
                  : 'Right-click (or long-press) the image to Copy image or Save image.'}
              </p>
              <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => setFallbackPngUrl(null)}>
                <X className="size-4" />
              </Button>
            </div>
            <img src={fallbackPngUrl} alt="A4 Preview" className="mx-auto max-w-full rounded-lg border border-border" />
            <div className="mt-3 flex justify-center gap-2">
              <Button asChild size="sm" variant="default" className="gap-1.5 text-xs font-bold">
                <a href={fallbackPngUrl} download={`WAN-Preview-${spec.category}.png`}>
                  <Copy className="size-3.5" /> {ms ? 'Muat Turun PNG' : 'Download PNG'}
                </a>
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setFallbackPngUrl(null)} className="text-xs">
                {ms ? 'Tutup' : 'Close'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default function InkjetPage() {
  const { sub } = useLocation()
  const cat = getInkjetCategoryBySlug(sub)
  if (!cat || !cat.live) return <InkjetPicker />
  return <InkjetCalculator key={cat.slug} categoryDef={cat} />
}
