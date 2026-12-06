import { useMemo, useState } from 'react'
import { CalcLayout, Section } from '@/components/calc/calc-layout'
import { ChoiceField, DimensionFields, NumberField, RateField, num, type Dims, type SizePreset } from '@/components/calc/fields'
import { QuoteActions } from '@/components/calc/quote-actions'
import { Stats, TotalCard } from '@/components/calc/total-card'
import { DesignEditor } from '@/components/signboard/design-editor'
import { useSignboardDesign } from '@/components/signboard/use-signboard-design'
import { useI18n } from '@/lib/i18n-context'
import { useRate } from '@/lib/price-context'
import {
  ALL_BOARD_FINISHES, ALL_SIGNBOARD_BASES, calcSignboard, CONTENT_TYPES, DEFAULT_LIGHTBOX_UV_RATE,
  SIGNBOARD_TYPES, signboardOptions, STEEL_FRAME_SIZES,
  type BoardFinish, type ContentType, type LightboardFinish, type SignboardBase, type SignboardType,
  type StandardBase, type StandardFinish, type SteelFrameSize,
} from '@/lib/pricing/signboard'
import type { QuoteLine } from '@/lib/quote'
import { money } from '@/lib/units'
import { cn } from '@/lib/utils'

const SIGNBOARD_PRESETS: readonly SizePreset[] = [
  { label: '8×2 ft', w: 8, h: 2, unit: 'ft' },
  { label: '10×3 ft', w: 10, h: 3, unit: 'ft' },
  { label: '12×3 ft', w: 12, h: 3, unit: 'ft' },
  { label: '15×4 ft', w: 15, h: 4, unit: 'ft' },
  { label: '20×4 ft', w: 20, h: 4, unit: 'ft' },
]

const BASE_LABELS: Record<StandardBase, string> = {
  direct: 'Direct Wall',
  acp: 'ACP Board',
  metal: 'Metal Sheet',
  acrylic: 'Acrylic',
  pvc: 'PVC Foam',
  tarpaulin: 'Tarpaulin',
  polycarbonate: 'Polycarbonate',
}

export default function SignboardPage() {
  const { t } = useI18n()
  const [panelTab, setPanelTab] = useState<'spec' | 'pricing'>('spec')
  const [type, setType] = useState<SignboardType>('standard')
  const [stdBase, setStdBase] = useState<StandardBase>('direct')
  const [stdFinish, setStdFinish] = useState<StandardFinish>('plain')
  const [lightFinish, setLightFinish] = useState<LightboardFinish>('uv1200')
  const [steelFrame, setSteelFrame] = useState<SteelFrameSize>('1')
  const [content, setContent] = useState<ContentType>('pvc2d')
  const [dims, setDims] = useState<Dims>({ unit: 'ft', w: '10', h: '3' })
  const [qty, setQty] = useState('1')
  const [frameCost, setFrameCost] = useState('0')
  const [finishCost, setFinishCost] = useState('0')
  const [lightCost, setLightCost] = useState('0')
  const [install, setInstall] = useState('0')

  const design = useSignboardDesign()

  const base: SignboardBase = type === 'lightboard' ? 'poly_lightbox' : stdBase
  const finish: BoardFinish = type === 'lightboard' ? lightFinish : stdFinish
  const opts = signboardOptions(type, base)
  const effectiveContent: ContentType = opts.forcePvc2d ? 'pvc2d' : content

  const baseRate = useRate('signboard.base.' + base)
  const pkgRate = useRate('signboard.lightbox_uv_package')
  const minimum = useRate('signboard.minimum')

  const q = num(qty)
  const wVal = num(dims.w)
  const hVal = num(dims.h)
  const frameVal = num(frameCost) || 0
  const finishVal = num(finishCost) || 0
  const lightVal = num(lightCost) || 0
  const installVal = num(install) || 0

  const r = useMemo(
    () => calcSignboard({
      type,
      base,
      finish,
      width: wVal,
      height: hVal,
      unit: dims.unit,
      qty: q,
      materialRate: baseRate.value,
      packageRate: pkgRate.value ?? DEFAULT_LIGHTBOX_UV_RATE,
      frame: frameVal,
      finishing: finishVal,
      lighting: lightVal,
      installation: installVal,
      minimum: minimum.value ?? 0,
    }),
    [type, base, finish, wVal, hVal, dims.unit, q, baseRate.value, pkgRate.value, frameVal, finishVal, lightVal, installVal, minimum.value],
  )

  const pending = !r.valid
    ? (r.direct ? 'Enter valid installation dimensions and costs' : 'Enter valid dimensions and quantity')
    : r.pendingReason

  const activePkgRate = pkgRate.value ?? DEFAULT_LIGHTBOX_UV_RATE
  const formula = r.packageUV
    ? `${r.areaEach.toFixed(2)} sqft × ${money(activePkgRate)} (frame & lighting incl.)${finishVal > 0 ? ` + ${money(finishVal)}` : ''}${q > 1 ? ` × ${q}` : ''}${installVal > 0 ? ` + install ${money(installVal)}` : ''}`
    : r.direct
      ? `Direct Wall (base RM 0) + finish ${money(finishVal)} + light ${money(lightVal)}${q > 1 ? ` × ${q}` : ''}${installVal > 0 ? ` + install ${money(installVal)}` : ''}`
      : `${r.areaEach.toFixed(2)} sqft × ${money(baseRate.value ?? 0)} + frame ${money(frameVal)} + finish ${money(finishVal)} + light ${money(lightVal)}${q > 1 ? ` × ${q}` : ''}${installVal > 0 ? ` + install ${money(installVal)}` : ''}`

  const notices = [
    r.packageUV && `RM ${activePkgRate}/sqft package`,
    r.direct && 'Direct Wall Mount',
    r.minApplied && 'Minimum charge applied',
  ].filter(Boolean) as string[]

  const line: QuoteLine | null = r.priced ? {
    item: SIGNBOARD_TYPES[type],
    spec: [
      `Base: ${ALL_SIGNBOARD_BASES[base]}`,
      ...(opts.showFinish ? [`Finishing: ${ALL_BOARD_FINISHES[finish]}`] : []),
      ...(opts.showContent ? [`Content: ${CONTENT_TYPES[effectiveContent]}`] : []),
      ...(r.hasSteelFrame ? [`Steel frame: ${steelFrame} in`] : []),
      ...(opts.isLightboard ? [`Lightbox depth: ${design.boxDepth} in`] : []),
      `Size: ${dims.w} × ${dims.h} ${dims.unit} (${r.areaEach.toFixed(2)} sqft)`,
      ...(installVal > 0 ? [`Installation: ${money(installVal)}`] : []),
    ],
    qty: q,
    unitPrice: r.unitPrice,
    total: r.total,
  } : null

  const actions = <QuoteActions line={line} />

  const depthStat = opts.isLightboard
    ? `${design.boxDepth}″ box`
    : r.hasSteelFrame
      ? `${steelFrame}″ steel`
      : r.direct
        ? 'Wall mount'
        : 'Flat board'

  const needsRate = r.valid && !r.priced

  return (
    <CalcLayout
      route="signboard"
      title={t.catSignboard}
      subtitle={t.signboardSub}
      total={
        <TotalCard
          total={r.priced ? r.total : null}
          perPiece={r.priced ? r.unitPrice : null}
          pending={pending}
          formula={formula}
          notices={notices}
          actions={actions}
        />
      }
      actions={actions}
      form={
        <>
          <div
            role="tablist"
            aria-label="Signboard settings"
            className="grid grid-cols-2 rounded-2xl border border-border/80 bg-card p-1.5 shadow-2xs 2xl:hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'spec'}
              onClick={() => setPanelTab('spec')}
              className={cn(
                'flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all',
                panelTab === 'spec'
                  ? 'bg-muted text-foreground shadow-2xs ring-1 ring-border'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-cream px-1 text-[10px] font-bold text-cream-foreground">01</span>
              <span>{t.secSpec}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'pricing'}
              onClick={() => setPanelTab('pricing')}
              className={cn(
                'flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all',
                panelTab === 'pricing'
                  ? 'bg-muted text-foreground shadow-2xs ring-1 ring-border'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-cream px-1 text-[10px] font-bold text-cream-foreground">02</span>
              <span>{t.secPricing}</span>
              {needsRate && <span className="size-2 rounded-full bg-amber-500" title={t.rateNeeded} />}
            </button>
          </div>

          <Section
            n="01"
            title={t.secSpec}
            className={cn(panelTab !== 'spec' && 'hidden 2xl:flex')}
          >
            <ChoiceField
              label={t.signboardType}
              value={type}
              onChange={setType}
              options={SIGNBOARD_TYPES}
              className="col-span-2"
            />
            {opts.isLightboard ? (
              <ChoiceField
                label={t.signboardBase}
                value="poly_lightbox"
                onChange={() => {}}
                options={opts.bases}
                className="col-span-2"
              />
            ) : (
              <ChoiceField
                label={t.signboardBase}
                value={stdBase}
                onChange={(b) => setStdBase(b as StandardBase)}
                options={BASE_LABELS}
                className="col-span-2"
              />
            )}

            {opts.showFinish && (
              <ChoiceField
                label={t.boardFinishing}
                value={finish}
                onChange={(f) => {
                  if (opts.isLightboard) setLightFinish(f as LightboardFinish)
                  else setStdFinish(f as StandardFinish)
                }}
                options={opts.finishes}
                className="col-span-2"
              />
            )}

            {opts.showSteelFrame && (
              <ChoiceField
                label={t.steelFrameSize}
                value={steelFrame}
                onChange={(s) => setSteelFrame(s as SteelFrameSize)}
                options={Object.fromEntries(STEEL_FRAME_SIZES.map((s) => [s, `${s} inch`]))}
                className="col-span-2"
              />
            )}

            {opts.showContent && (
              <ChoiceField
                label={t.contentType}
                value={effectiveContent}
                onChange={(c) => { if (!opts.forcePvc2d) setContent(c as ContentType) }}
                options={opts.forcePvc2d ? { pvc2d: CONTENT_TYPES.pvc2d } : CONTENT_TYPES}
                hint={opts.forcePvc2d ? 'Direct Wall Mount uses 2D PVC Board objects.' : undefined}
                className="col-span-2"
              />
            )}

            <DimensionFields
              dims={dims}
              onChange={setDims}
              sizePresets={SIGNBOARD_PRESETS}
              widthLabel={r.direct ? t.installWidth : t.width}
              heightLabel={r.direct ? t.installHeight : t.height}
            />
            <NumberField id="qty" label={t.quantity} value={qty} onChange={setQty} integer min={1} suffix="pcs" presets={[1, 2, 3, 5]} className="col-span-2" />
          </Section>
        </>
      }
      pricing={
        <Section
          n="02"
          title={t.secPricing}
          action={needsRate ? <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/12 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300"><span className="size-1.5 rounded-full bg-amber-500" />{t.rateNeeded}</span> : undefined}
          className={cn(panelTab !== 'pricing' && 'hidden 2xl:flex')}
        >
          {r.packageUV ? (
            <RateField
              rate={pkgRate}
              label="Package rate (frame & lighting incl.)"
              suffix="RM/sqft"
              className="col-span-2"
            />
          ) : r.direct ? (
            <div className="col-span-2 rounded-xl border border-border/70 bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">Direct Wall Mount:</span> base material and frame costs are excluded (RM 0).
            </div>
          ) : (
            <RateField
              rate={baseRate}
              label={`${ALL_SIGNBOARD_BASES[base]} ${t.rateLabel.toLowerCase()}`}
              suffix="RM/sqft"
              className="col-span-2"
            />
          )}

          {!r.packageUV && !r.direct && (
            <NumberField
              id="frame"
              label={t.frameUnit}
              value={frameCost}
              onChange={setFrameCost}
              step={25}
              suffix="RM"
              presets={[0, 50, 100]}
              className="col-span-2"
            />
          )}

          {!r.packageUV && (
            <NumberField
              id="light-cost"
              label={t.lightingUnit}
              value={lightCost}
              onChange={setLightCost}
              step={25}
              suffix="RM"
              presets={[0, 100, 200]}
              className="col-span-2"
            />
          )}

          <NumberField
            id="finish-cost"
            label={r.packageUV ? t.extraObjUnit : t.contentFinishUnit}
            value={finishCost}
            onChange={setFinishCost}
            step={25}
            suffix="RM"
            presets={[0, 50, 100, 200]}
            className="col-span-2"
          />

          <NumberField
            id="install"
            label={t.installationTotal}
            value={install}
            onChange={setInstall}
            step={50}
            suffix="RM"
            presets={[0, 150, 300, 500]}
            className="col-span-2"
          />

          <RateField
            rate={minimum}
            label={t.minChargeUnit}
            suffix="RM"
            className="col-span-2"
          />
        </Section>
      }
      visuals={
        <>
          {r.valid && (
            <Stats
              items={[
                [t.areaUnit, `${r.areaEach.toFixed(2)} sqft`],
                [t.totalArea, `${r.areaTotal.toFixed(2)} sqft`],
                [t.unitPrice, r.priced ? money(r.unitPrice) : '—'],
                [t.depthFrame, depthStat],
              ]}
            />
          )}
          <DesignEditor
            design={design}
            width={r.valid ? wVal : 10}
            height={r.valid ? hVal : 3}
            unit={dims.unit}
            type={type}
            base={base}
            steelFrameIn={Number(steelFrame)}
            content={effectiveContent}
            hasSteelFrame={r.hasSteelFrame}
          />
        </>
      }
    />
  )
}
