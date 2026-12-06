import { ArrowLeft, ArrowUpRight, BookOpen, Briefcase, CreditCard, FileArchive, FolderClosed, Mail, ReceiptText } from 'lucide-react'
import { useMemo, useState, type ComponentType } from 'react'
import { CalcLayout, Section } from '@/components/calc/calc-layout'
import { CalcNav } from '@/components/calc/calc-nav'
import { ChoiceField, NumberField, RateField, num } from '@/components/calc/fields'
import { PreviewCard } from '@/components/calc/preview-card'
import { QuoteActions } from '@/components/calc/quote-actions'
import { Stats, TotalCard } from '@/components/calc/total-card'
import { BusinessCardCalculator } from '@/components/essentials/business-card-calc'
import { EssentialProductPreview } from '@/components/essentials/product-preview'
import { Card } from '@/components/ui/card'
import { useI18n } from '@/lib/i18n-context'
import { usePrices, useRate } from '@/lib/price-context'
import {
  calcEssentials, defaultOptionsFor, ESSENTIAL_PRODUCTS, findEssentialProduct, formatEssentialSpecs,
  type EssentialProduct, type EssentialProductId,
} from '@/lib/pricing/essentials'
import type { QuoteLine } from '@/lib/quote'
import { go, useLocation } from '@/lib/router'
import { money } from '@/lib/units'
import { cn } from '@/lib/utils'

const PRODUCT_ICONS: Record<EssentialProductId, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  arch_file: FileArchive,
  bill_book: ReceiptText,
  business_card: CreditCard,
  envelope: Mail,
  folder: FolderClosed,
  hardcover_menu: BookOpen,
}

const ACCENT_STYLES: Record<EssentialProduct['color'], { icon: string; hover: string; rate: string }> = {
  violet: {
    icon: 'bg-violet-500/12 text-violet-700 ring-violet-500/30 dark:bg-violet-400/15 dark:text-violet-300 dark:ring-violet-400/30',
    hover: 'group-hover:border-violet-500/70 dark:group-hover:border-violet-400/60',
    rate: 'text-violet-700 dark:text-violet-300',
  },
  sky: {
    icon: 'bg-sky-500/12 text-sky-700 ring-sky-500/30 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/30',
    hover: 'group-hover:border-sky-500/70 dark:group-hover:border-sky-400/60',
    rate: 'text-sky-700 dark:text-sky-300',
  },
  amber: {
    icon: 'bg-cream text-cream-foreground ring-brand/40 dark:ring-brand/25',
    hover: 'group-hover:border-brand/80',
    rate: 'text-cream-foreground',
  },
  emerald: {
    icon: 'bg-emerald-500/12 text-emerald-700 ring-emerald-500/30 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-400/30',
    hover: 'group-hover:border-emerald-500/70 dark:group-hover:border-emerald-400/60',
    rate: 'text-emerald-700 dark:text-emerald-300',
  },
  indigo: {
    icon: 'bg-indigo-500/12 text-indigo-700 ring-indigo-500/30 dark:bg-indigo-400/15 dark:text-indigo-300 dark:ring-indigo-400/30',
    hover: 'group-hover:border-indigo-500/70 dark:group-hover:border-indigo-400/60',
    rate: 'text-indigo-700 dark:text-indigo-300',
  },
  rose: {
    icon: 'bg-rose-500/12 text-rose-700 ring-rose-500/30 dark:bg-rose-400/15 dark:text-rose-300 dark:ring-rose-400/30',
    hover: 'group-hover:border-rose-500/70 dark:group-hover:border-rose-400/60',
    rate: 'text-rose-700 dark:text-rose-300',
  },
}

function EssentialsPicker() {
  const { lang, t } = useI18n()
  const { prices } = usePrices()

  return (
    <main className="mx-auto max-w-6xl px-4 pt-4 pb-16 sm:px-6 lg:pt-6 xl:max-w-[1380px] xl:px-8 2xl:max-w-[1760px]">
      <div className="mb-5 flex flex-col gap-3 lg:mb-7 lg:flex-row-reverse lg:items-end lg:justify-between lg:border-b lg:border-border/60 lg:pb-5">
        <CalcNav current="essentials" />
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => go('home')}
            className="mb-1.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            {t.beBackHome}
          </button>
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-500/12 text-violet-700 ring-1 ring-violet-500/30 dark:bg-violet-400/15 dark:text-violet-300 dark:ring-violet-400/30">
              <Briefcase className="size-5" strokeWidth={1.8} />
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.catEssentials}</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{t.bePickerSub}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {ESSENTIAL_PRODUCTS.map((product, idx) => {
          const Icon = PRODUCT_ICONS[product.id]
          const accent = ACCENT_STYLES[product.color]
          const from = prices[product.rateKey]
          return (
            <a
              key={product.id}
              href={`#/essentials/${product.id}`}
              className="group rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              <Card
                className={cn(
                  'relative h-full gap-0 overflow-hidden border border-border/80 bg-card p-0 shadow-2xs ring-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md group-active:translate-y-0',
                  accent.hover,
                )}
              >
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className={cn('grid size-12 place-items-center rounded-xl ring-1 transition-transform duration-200 group-hover:scale-105', accent.icon)}>
                      <Icon className="size-6" strokeWidth={1.75} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-bold tabular-nums text-muted-foreground">
                        0{idx + 1}
                      </span>
                      <span className="grid size-8 place-items-center rounded-full border border-border bg-background/70 text-muted-foreground transition-colors group-hover:border-violet-500 group-hover:bg-violet-600 group-hover:text-white">
                        <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>
                  <div className="mt-5">
                    <h2 className="text-lg font-bold tracking-tight">{product.name[lang]}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{product.desc[lang]}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-border/60 bg-muted/35 px-5 py-3 text-xs sm:px-6">
                  <span className={cn('font-semibold', accent.rate)}>
                    {from != null ? `${t.fromLabel} ${from.toFixed(2)} / ${product.unit[lang]}` : t.customRate}
                  </span>
                  <span className="font-semibold text-muted-foreground transition-colors group-hover:text-foreground">
                    {t.beCalcCta}
                  </span>
                </div>
              </Card>
            </a>
          )
        })}
      </div>
    </main>
  )
}

function EssentialCalculator({ product }: { product: EssentialProduct }) {
  const { lang, t } = useI18n()
  const [opts, setOpts] = useState<Record<string, string>>(() => defaultOptionsFor(product))
  const [qty, setQty] = useState(() => String(product.defaultQty))
  const [addon, setAddon] = useState('0')

  const unitRate = useRate(product.rateKey)
  const minimum = useRate('essentials.minimum')

  const q = num(qty)
  const addonVal = num(addon) || 0

  const r = useMemo(
    () => calcEssentials({
      qty: q,
      unitRate: unitRate.value,
      addon: addonVal,
      minimum: minimum.value ?? 0,
    }),
    [q, unitRate.value, addonVal, minimum.value],
  )

  const pending = !r.valid
    ? t.beInvalidQty
    : !r.priced
      ? t.beEnterRate
      : null

  const specLines = formatEssentialSpecs(product, opts, lang)
  const unitLabel = product.unit[lang]
  const line: QuoteLine | null = r.priced ? {
    item: product.name[lang],
    spec: specLines,
    qty: q,
    unitPrice: r.pricePerUnit,
    total: r.total,
  } : null

  const actions = <QuoteActions line={line} />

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
          const active = p.id === product.id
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

  const primarySpec = product.fields[0]
  const primarySpecVal = primarySpec
    ? (primarySpec.options.find((o) => o.id === (opts[primarySpec.key] ?? primarySpec.defaultValue)) ?? primarySpec.options[0]).label[lang]
    : '—'

  return (
    <CalcLayout
      route="essentials"
      title={product.name[lang]}
      subtitle={product.desc[lang]}
      topBar={topBar}
      total={
        <TotalCard
          total={r.priced ? r.total : null}
          perPiece={r.priced ? r.pricePerUnit : null}
          pending={pending}
          formula={`${q} ${unitLabel} × ${money(unitRate.value ?? 0)}${addonVal > 0 ? ` + ${money(addonVal)}` : ''}`}
          notices={r.minApplied ? [t.minChargeApplied] : []}
          actions={actions}
        />
      }
      actions={actions}
      form={
        <Section n="01" title={t.secSpec}>
          {product.fields.map((field) => (
            <ChoiceField
              key={field.key}
              label={field.label[lang]}
              value={opts[field.key] ?? field.defaultValue}
              onChange={(val) => setOpts((prev) => ({ ...prev, [field.key]: val }))}
              options={Object.fromEntries(field.options.map((o) => [o.id, o.label[lang]]))}
              className="col-span-2"
            />
          ))}
          <NumberField
            id="qty"
            label={t.quantity}
            value={qty}
            onChange={setQty}
            integer
            min={1}
            step={product.qtyStep}
            suffix={unitLabel}
            presets={product.qtyPresets}
            className="col-span-2"
          />
        </Section>
      }
      pricing={
        <Section n="02" title={t.secPricing}>
          <RateField
            rate={unitRate}
            label={`${product.shortName[lang]} — ${t.beUnitRate}`}
            suffix={`RM/${unitLabel}`}
            step={product.rateStep}
            className="col-span-2"
          />
          <NumberField
            id="addon"
            label={t.beAddon}
            value={addon}
            onChange={setAddon}
            step={10}
            suffix="RM"
            presets={[0, 20, 50, 100]}
            className="col-span-2"
          />
          <RateField
            rate={minimum}
            label={t.beMinCharge}
            suffix="RM"
            className="col-span-2"
          />
        </Section>
      }
      visuals={
        <>
          <Stats
            items={[
              [t.beStatQty, `${Number.isFinite(q) && q > 0 ? q : 0} ${unitLabel}`],
              [t.beStatUnit, r.priced ? money(r.pricePerUnit) : '—'],
              [t.beStatAddon, money(addonVal)],
              [t.beStatSpec, primarySpecVal],
            ]}
          />
          <PreviewCard
            title={t.beProductPreview}
            large={<EssentialProductPreview product={product} opts={opts} qty={Number.isFinite(q) && q > 0 ? q : 0} lang={lang} expanded />}
          >
            <EssentialProductPreview product={product} opts={opts} qty={Number.isFinite(q) && q > 0 ? q : 0} lang={lang} />
          </PreviewCard>
        </>
      }
    />
  )
}

export default function EssentialsPage() {
  const { sub } = useLocation()
  const product = findEssentialProduct(sub)
  if (!product) return <EssentialsPicker />
  if (product.id === 'business_card') return <BusinessCardCalculator />
  return <EssentialCalculator key={product.id} product={product} />
}
