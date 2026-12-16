import { useMemo, useState, type ReactNode } from 'react'
import { CalcLayout, Section } from '@/components/calc/calc-layout'
import { ChoiceField, DimensionFields, NumberField, RateField, num, type Dims, type SizePreset } from '@/components/calc/fields'
import { PreviewCard } from '@/components/calc/preview-card'
import { QuoteActions } from '@/components/calc/quote-actions'
import { Stats, TotalCard } from '@/components/calc/total-card'
import { useI18n } from '@/lib/i18n-context'
import { usePrice, useRate } from '@/lib/price-context'
import { calcSticker, STICKER_MATERIALS, type Orientation, type StickerMaterial, type StickerResult } from '@/lib/pricing/sticker'
import {
  calcPlotCut, calcStickerOnly, GRANDE_FINISH, PLAIN_STICKERS, PLOT_CUT_RATES, type GrandeColour, type PlotCutType,
} from '@/lib/pricing/sticker-plain'
import type { QuoteLine } from '@/lib/quote'
import { toInches, money } from '@/lib/units'
import { cn } from '@/lib/utils'

const ORIENT = { auto: 'Auto', normal: 'Normal', rotate: 'Rotate 90°' } as const
const STICKER_PRESETS: readonly SizePreset[] = [
  { label: '2×2″', w: 2, h: 2, unit: 'in' },
  { label: '3×2″', w: 3, h: 2, unit: 'in' },
  { label: '3×3″', w: 3, h: 3, unit: 'in' },
  { label: '4×3″', w: 4, h: 3, unit: 'in' },
  { label: '5×5 cm', w: 5, h: 5, unit: 'cm' },
  { label: 'A5', w: 148, h: 210, unit: 'mm' },
  { label: 'A4', w: 210, h: 297, unit: 'mm' },
]

function RollSvg({ r, qty, expanded }: { r: StickerResult; qty: number; expanded?: boolean }) {
  const b = r.layout
  if (!b) return null
  const s = 10, g = r.gapIn
  const L = Math.min(b.length * s, 650)
  const maxR = Math.min(b.rows, Math.ceil(L / ((b.b + g) * s)), 200), maxC = Math.min(b.cols, 200)
  const used = Math.min(b.cols, qty)
  const offset = (48 - (used * b.a + (used - 1) * g)) / 2
  const rects = []
  for (let row = 0; row < maxR; row++)
    for (let c = 0; c < maxC; c++)
      if (row * b.cols + c < qty && rects.length < 6000)
        rects.push(<rect key={row + '-' + c} x={55 + (offset + c * (b.a + g)) * s + 0.2} y={100 + row * (b.b + g) * s + 0.2}
          width={Math.max(0.1, b.a * s - 0.4)} height={Math.max(0.1, b.b * s - 0.4)} fill="#fde047" stroke="#a16207" strokeWidth=".6" />)
  return (
    <svg viewBox={`0 0 610 ${Math.max(210, L + 160)}`} className={expanded ? 'mx-auto block h-auto max-h-[75vh] w-full' : 'mx-auto block h-auto max-h-[42vh] w-full'} role="img" aria-label="Roll layout">
      <defs>
        <linearGradient id="roll" x2="0" y2="1"><stop stopColor="#9ca3af" /><stop offset=".45" stopColor="white" /><stop offset="1" stopColor="#a1a1aa" /></linearGradient>
        <pattern id="waste" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#eeeeeb" /><path d="M0 0V7" stroke="#d0d0cb" /></pattern>
        <clipPath id="clip"><rect x="55" y="100" width="480" height={L} /></clipPath>
      </defs>
      <g stroke="var(--muted-foreground)" fill="none"><path d="M45 30V18M545 30V18M45 24H545" /><path d="M55 54V42M535 54V42M55 48H535" /></g>
      <text x="295" y="15" textAnchor="middle" fontSize="14" fill="var(--cream-foreground)">50″ ROLL</text>
      <text x="295" y="40" textAnchor="middle" fontSize="12" fill="var(--cream-foreground)">48″ PRINTABLE</text>
      <rect x="45" y="100" width="500" height={L} fill="#a1a1aa" stroke="#71717a" />
      <rect x="55" y="100" width="480" height={L} fill="url(#waste)" />
      <g clipPath="url(#clip)">{rects}</g>
      <path d={`M55 100V${100 + L}M535 100V${100 + L}`} stroke="#71717a" strokeDasharray="4 3" />
      <rect x="45" y="62" width="500" height="38" fill="url(#roll)" stroke="#9ca3af" />
      <ellipse cx="545" cy="81" rx="12" ry="19" fill="#b8bdc3" stroke="#8b9299" /><ellipse cx="545" cy="81" rx="6" ry="11" fill="#53606b" />
      <path d={`M562 100H574M568 100V${100 + L}M562 ${100 + L}H574`} stroke="var(--muted-foreground)" fill="none" />
      <text x="585" y={100 + L / 2} transform={`rotate(-90 585 ${100 + L / 2})`} textAnchor="middle" fontSize="13" fill="var(--cream-foreground)">{b.length.toFixed(2)}″</text>
      <text x="295" y={128 + L} textAnchor="middle" fontSize="12" fill="var(--muted-foreground)">{L < b.length * s ? 'Roll continues…' : 'End of print layout'}</text>
    </svg>
  )
}

type StickerTab = 'roll' | 'only' | 'plot'
const TABS: Record<StickerTab, string> = { roll: 'Printed Roll', only: 'Sticker Only', plot: 'Sticker + Plot Cut' }

export default function StickerPage() {
  const [tab, setTab] = useState<StickerTab>('roll')
  const topBar = (
    <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] lg:mb-5">
      {(Object.keys(TABS) as StickerTab[]).map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => setTab(k)}
          aria-pressed={tab === k}
          className={cn(
            'h-8 shrink-0 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors',
            tab === k
              ? 'border-brand bg-brand text-brand-foreground shadow-2xs'
              : 'border-border/80 bg-card text-muted-foreground hover:border-brand/50 hover:text-foreground',
          )}
        >
          {TABS[k]}
        </button>
      ))}
    </div>
  )
  return tab === 'roll' ? <RollSticker topBar={topBar} /> : <PlainSticker key={tab} plot={tab === 'plot'} topBar={topBar} />
}

const CUSTOMER = { Retail: 'Retail', Agent: 'Agent (Retail less 20%)' } as const
const GRANDE_COLOURS = { White: 'White (Glossy)', Black: 'Black (Matte)' } as const
const PLOT_TYPES = { Small: `Small Plot Cutting (RM ${PLOT_CUT_RATES.Small.toFixed(2)}/sqft)`, Big: `Big Plot Cutting (RM ${PLOT_CUT_RATES.Big.toFixed(2)}/sqft)` } as const

/** Sticker Only (12 plain materials) and Sticker + Plot Cut (Grande Sheet), from the Sticker Calculator. */
function PlainSticker({ plot, topBar }: { plot: boolean; topBar: ReactNode }) {
  const { t } = useI18n()
  const [customer, setCustomer] = useState<keyof typeof CUSTOMER>('Retail')
  const [material, setMaterial] = useState('IQ White Sticker Matt 80micron')
  const [colour, setColour] = useState<GrandeColour>('White')
  const [plotType, setPlotType] = useState<PlotCutType>('Small')
  const [heightIn, setHeightIn] = useState('12')
  const [dims, setDims] = useState<Dims>({ unit: 'in', w: '12', h: '12' })
  const [qty, setQty] = useState('1')
  const agent = customer === 'Agent'
  const q = num(qty)
  const mat = plot ? 'Grande Sheet' : material
  const r = plot
    ? calcPlotCut(plotType, toInches(num(dims.w), dims.unit), toInches(num(dims.h), dims.unit), q, agent)
    : calcStickerOnly(material, num(heightIn), q, agent)
  const grande = mat === 'Grande Sheet' ? ` (${colour}, ${GRANDE_FINISH[colour]})` : ''
  const size = plot ? `${dims.w} × ${dims.h} ${dims.unit}` : `${r.widthIn} × ${heightIn} in`
  const line: QuoteLine | null = r.valid ? {
    item: (plot ? 'Sticker + Plot Cut · ' : 'Sticker Only · ') + mat + grande,
    spec: [
      `Size: ${size}`,
      plot ? `${plotType} Plot Cutting · ${(r as ReturnType<typeof calcPlotCut>).roll}` : `Charged ${r.widthIn} × ${r.chargedHIn} in · Roll ${PLAIN_STICKERS[mat].roll}`,
      `${r.billed.toFixed(2)} sqft × ${money(r.rate)}${r.minApplied ? ' (minimum)' : ''}`,
    ],
    qty: q, unitPrice: r.total / q, total: r.total,
  } : null
  const actions = <QuoteActions line={line} />
  const pending = r.valid ? null : r.error ?? (plot ? 'Enter width, height and quantity' : 'Enter height and quantity')

  return (
    <CalcLayout
      route="sticker" title={t.catSticker}
      subtitle={plot
        ? 'Grande Sheet with plot cutting. Rate includes the sticker. Minimum height 1in, minimum charge 1 sqft.'
        : 'Plain sticker, no print. Width is fixed to the roll; enter the height. Heights round up in 6in steps.'}
      topBar={topBar}
      total={<TotalCard total={r.valid ? r.total : null} perPiece={r.valid ? r.total / q : null} pending={pending}
        formula={`${r.billed.toFixed(2)} sqft × ${money(r.rate)}/sqft`}
        notices={r.minApplied ? [t.minChargeApplied] : []} actions={actions} />}
      actions={actions}
      form={
        <Section n="01" title={t.secSpec}>
          <ChoiceField label="Customer" value={customer} onChange={setCustomer} options={CUSTOMER} className="col-span-2" />
          {plot
            ? <ChoiceField label="Plot cutting" value={plotType} onChange={setPlotType} options={PLOT_TYPES} className="col-span-2" />
            : <ChoiceField label={t.material} value={material} onChange={setMaterial} options={Object.keys(PLAIN_STICKERS)} className="col-span-2" />}
          {mat === 'Grande Sheet' && <ChoiceField label="Colour" value={colour} onChange={setColour} options={GRANDE_COLOURS} className="col-span-2" />}
          {plot
            ? <DimensionFields dims={dims} onChange={setDims} units={['in', 'ft', 'cm', 'mm']} />
            : <NumberField id="plain-h" label={`${t.height} (width fixed at ${PLAIN_STICKERS[material].fw}in)`} value={heightIn} onChange={setHeightIn}
                step={6} suffix="in" presets={[12, 18, 24, 36, 48]} className="col-span-2" />}
          <NumberField id="plain-qty" label={t.quantity} value={qty} onChange={setQty} integer min={1} suffix="pcs" presets={[1, 2, 5, 10]} className="col-span-2" />
        </Section>
      }
      visuals={r.valid ? (
        <Stats items={[
          [plot ? 'Sheet size' : 'Charged size', plot ? size : `${r.widthIn} × ${r.chargedHIn} in`],
          ['Charged area', r.billed.toFixed(2) + ' sqft' + (r.minApplied ? ' (min)' : '')],
          [t.rateLabel, money(r.rate) + '/sqft'],
          ['Roll', plot ? (r as ReturnType<typeof calcPlotCut>).roll : PLAIN_STICKERS[mat].roll],
        ]} />
      ) : null}
    />
  )
}

function RollSticker({ topBar }: { topBar: ReactNode }) {
  const { t } = useI18n()
  const [material, setMaterial] = useState<StickerMaterial>('white')
  const [dims, setDims] = useState<Dims>({ unit: 'in', w: '3', h: '2' })
  const [qty, setQty] = useState('100')
  const [gap, setGap] = useState('0')
  const [margin, setMargin] = useState('0')
  const [orientation, setOrientation] = useState<Orientation>('auto')
  const minimum = useRate('sticker.minimum')
  const white = useRate('sticker.white'), whiteShort = useRate('sticker.white_short')
  const transparent = useRate('sticker.transparent'), mirror = useRate('sticker.mirror'), vinyl = useRate('sticker.vinyl')
  const shortRunMax = usePrice('sticker.short_run_max_in', 12)

  const q = num(qty)
  const r = useMemo(() => calcSticker(
    { material, width: num(dims.w), height: num(dims.h), unit: dims.unit, qty: q, gapMm: num(gap), marginMm: num(margin), orientation, minimum: minimum.value ?? 0 },
    { white: white.value, whiteShort: whiteShort.value, shortRunMax, transparent: transparent.value, mirror: mirror.value, vinyl: vinyl.value },
  ), [material, dims, q, gap, margin, orientation, minimum.value, white.value, whiteShort.value, shortRunMax, transparent.value, mirror.value, vinyl.value])

  const rateField = material === 'white'
    ? <><RateField rate={white} label="White rate" className="col-span-2" /><RateField rate={whiteShort} label={`White short run (≤ ${shortRunMax}″ roll)`} className="col-span-2" /></>
    : <RateField rate={{ transparent, mirror, vinyl }[material]} label={STICKER_MATERIALS[material] + ' rate'} className="col-span-2" />

  const priced = r.valid && r.rate !== null
  const pending = !r.valid ? 'Check the values — sticker may be wider than the 48″ print width' : r.rate === null ? `${STICKER_MATERIALS[material]} price not set yet` : null
  const line: QuoteLine | null = priced ? {
    item: STICKER_MATERIALS[material],
    spec: [`Size: ${dims.w} × ${dims.h} ${dims.unit}`, `Print: 48″ × ${r.layout!.length.toFixed(2)}″ (${r.area.toFixed(2)} sqft)`],
    qty: q, unitPrice: r.perPiece, total: r.total,
  } : null
  const actions = <QuoteActions line={line} />
  const fmtLen = (l: number) => (Number.isFinite(l) ? l.toFixed(2) + '″' : "Doesn't fit")

  return (
    <CalcLayout
      route="sticker" title={t.catSticker} subtitle={t.stickerSub} topBar={topBar}
      total={<TotalCard total={priced ? r.total : null} perPiece={r.perPiece} perPieceDp={3} pending={pending}
        formula={`48″ × ${r.layout?.length.toFixed(2)}″ = ${r.area.toFixed(2)} sqft × ${money(r.rate ?? 0)}`}
        notices={[r.minApplied && t.minChargeApplied, r.rotatedUsed && 'Rotated 90°'].filter(Boolean) as string[]} actions={actions} />}
      actions={actions}
      form={
        <Section n="01" title={t.secSpec}>
          <ChoiceField label={t.material} value={material} onChange={setMaterial} options={STICKER_MATERIALS} className="col-span-2" />
          <DimensionFields dims={dims} onChange={setDims} units={['in', 'cm', 'mm']} sizePresets={STICKER_PRESETS} />
          <NumberField id="qty" label={t.quantity} value={qty} onChange={setQty} integer min={1} step={10} suffix="pcs" presets={[50, 100, 200, 500, 1000]} className="col-span-2" />
          <NumberField id="gap" label={t.gap} value={gap} onChange={setGap} suffix="mm" presets={[0, 2, 3, 5]} />
          <NumberField id="margin" label={t.extraMargin} value={margin} onChange={setMargin} step={5} suffix="mm" presets={[0, 5, 10]} />
          <ChoiceField label={t.orientation} value={orientation} onChange={setOrientation} options={ORIENT} className="col-span-2" />
        </Section>
      }
      pricing={
        <Section n="02" title={t.secPricing}>
          {rateField}
          <RateField rate={minimum} label={t.minCharge} suffix="RM" className="col-span-2" />
        </Section>
      }
      visuals={r.valid ? <>
        <Stats items={[
          [t.pcsRow, r.layout!.cols],
          [t.rows, r.layout!.rows],
          [t.rollLength, r.layout!.length.toFixed(2) + '″'],
          [t.printArea, r.area.toFixed(2) + ' sqft'],
          [t.utilization, r.utilization.toFixed(1) + '%'],
          [t.rateLabel, r.rate !== null ? money(r.rate) + '/sqft' : '—'],
        ]} />
        <PreviewCard
          title={t.stickerPreview}
          large={<RollSvg r={r} qty={q} expanded />}
          footer={<p className="mt-2.5 text-center text-xs text-muted-foreground">Normal: {fmtLen(r.normal.length)} · Rotated: {fmtLen(r.rotated.length)}</p>}
        >
          <RollSvg r={r} qty={q} />
        </PreviewCard>
      </> : null}
    />
  )
}
