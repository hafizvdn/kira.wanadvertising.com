import { useMemo, useState } from 'react'
import { CalcLayout, Section } from '@/components/calc/calc-layout'
import { ChoiceField, DimensionFields, NumberField, RateField, num, type Dims, type SizePreset } from '@/components/calc/fields'
import { PreviewCard } from '@/components/calc/preview-card'
import { QuoteActions } from '@/components/calc/quote-actions'
import { Stats, TotalCard } from '@/components/calc/total-card'
import { useI18n } from '@/lib/i18n-context'
import { useRate } from '@/lib/price-context'
import { calcBanner } from '@/lib/pricing/banner'
import { priceKey } from '@/lib/prices'
import type { QuoteLine } from '@/lib/quote'
import { money, toInches } from '@/lib/units'

const MATERIALS = { tarpaulin: 'Tarpaulin', bunting: 'Bunting', mesh: 'Mesh Banner' } as const
const FINISHES = { none: 'No Finishing', eyelet: 'Eyelet', rope: 'Rope', pole_pocket: 'Pole Pocket' } as const
const BANNER_PRESETS: readonly SizePreset[] = [
  { label: '2×5 ft', w: 2, h: 5, unit: 'ft' },
  { label: '3×6 ft', w: 3, h: 6, unit: 'ft' },
  { label: '6×2 ft', w: 6, h: 2, unit: 'ft' },
  { label: '8×3 ft', w: 8, h: 3, unit: 'ft' },
  { label: '10×4 ft', w: 10, h: 4, unit: 'ft' },
]
type Material = keyof typeof MATERIALS
type Finish = keyof typeof FINISHES

function BannerSvg({ w, h, finish, label, expanded }: { w: number; h: number; finish: Finish; label: string; expanded?: boolean }) {
  if (!(w > 0 && h > 0)) return null
  const max = 520, s = Math.min(max / w, 300 / h), W = w * s, H = h * s, x = (600 - W) / 2, y = 40
  const eyes = finish === 'eyelet' || finish === 'rope'
  const pocket = finish === 'pole_pocket'
  return (
    <svg viewBox={`0 0 600 ${H + 90}`} className={expanded ? 'mx-auto block h-auto max-h-[70vh] w-full' : 'mx-auto block h-auto max-h-[38vh] w-full'} role="img" aria-label="Banner preview">
      <rect x={x} y={y} width={W} height={H} rx="2" fill="#fff" stroke="#9ca3af" strokeWidth="1.5" />
      {pocket && <><rect x={x} y={y} width={W} height={Math.min(14, H / 6)} fill="#d4d4d8" /><rect x={x} y={y + H - Math.min(14, H / 6)} width={W} height={Math.min(14, H / 6)} fill="#d4d4d8" /></>}
      {eyes && [0.04, 0.96].flatMap((fx) => [0.08, 0.92].map((fy) => (
        <circle key={fx + '' + fy} cx={x + W * fx} cy={y + H * fy} r="5" fill="#fff" stroke="#52525b" strokeWidth="2.5" />
      )))}
      {finish === 'rope' && <path d={`M${x + W * 0.04} ${y + H * 0.08} l-24 -24 M${x + W * 0.96} ${y + H * 0.08} l24 -24`} stroke="#a16207" strokeWidth="2" />}
      <text x="300" y={y + H / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.max(12, Math.min(40, H / 4))} fontWeight="800" fill="#ffcc08" stroke="#574400" strokeWidth=".6">BANNER</text>
      <text x="300" y={y + H + 30} textAnchor="middle" fontSize="14" fill="var(--muted-foreground)">{label}</text>
    </svg>
  )
}

export default function BannerPage() {
  const { t } = useI18n()
  const [material, setMaterial] = useState<Material>('tarpaulin')
  const [finish, setFinish] = useState<Finish>('none')
  const [dims, setDims] = useState<Dims>({ unit: 'ft', w: '6', h: '2' })
  const [qty, setQty] = useState('1')
  const rate = useRate('banner.' + material)
  const minimum = useRate('banner.minimum')
  const finishRate = useRate('banner.finish.' + priceKey(finish))

  const q = num(qty)
  const r = useMemo(() => calcBanner({
    width: num(dims.w), height: num(dims.h), unit: dims.unit, qty: q, rate: rate.value,
    minimum: minimum.value ?? 0, finishing: finish === 'none' ? 0 : finishRate.value ?? 0,
  }), [dims, q, rate.value, minimum.value, finish, finishRate.value])

  const pending = !r.valid ? 'Enter valid size and quantity' : !r.priced ? `Enter the ${MATERIALS[material]} rate` : null
  const line: QuoteLine | null = r.priced ? {
    item: MATERIALS[material] + ' banner',
    spec: [`Size: ${dims.w} × ${dims.h} ${dims.unit} (${r.areaEach.toFixed(2)} sqft)`, `Finishing: ${FINISHES[finish]}`],
    qty: q, unitPrice: r.pricePerPiece, total: r.total,
  } : null
  const actions = <QuoteActions line={line} />

  return (
    <CalcLayout
      route="banner" title={t.catBanner} subtitle={t.bannerSub}
      total={<TotalCard total={r.priced ? r.total : null} perPiece={r.pricePerPiece} pending={pending}
        formula={`${r.areaEach.toFixed(2)} sqft × ${money(rate.value ?? 0)}${finish !== 'none' ? ` + ${money(finishRate.value ?? 0)} ${t.finishing.toLowerCase()}` : ''} × ${q}`}
        notices={r.minApplied ? [t.minChargeApplied] : []} actions={actions} />}
      actions={actions}
      form={
        <Section n="01" title={t.secSpec}>
          <ChoiceField label={t.material} value={material} onChange={setMaterial} options={MATERIALS} className="col-span-2" />
          <DimensionFields dims={dims} onChange={setDims} sizePresets={BANNER_PRESETS} />
          <NumberField id="qty" label={t.quantity} value={qty} onChange={setQty} integer min={1} suffix="pcs" presets={[1, 2, 5, 10, 20]} className="col-span-2" />
          <ChoiceField label={t.finishing} value={finish} onChange={setFinish} options={FINISHES} className="col-span-2" />
        </Section>
      }
      pricing={
        <Section n="02" title={t.secPricing}>
          <RateField rate={rate} label={MATERIALS[material] + ' ' + t.rateLabel.toLowerCase()} className="col-span-2" />
          <RateField rate={minimum} label={t.minChargePc} suffix="RM" className="col-span-2" />
          {finish !== 'none' && <RateField rate={finishRate} label={FINISHES[finish] + ' / pc'} suffix="RM/pc" className="col-span-2" />}
        </Section>
      }
      visuals={r.valid ? <>
        <Stats items={[
          [t.areaPc, r.areaEach.toFixed(2) + ' sqft'],
          [t.totalArea, r.areaTotal.toFixed(2) + ' sqft'],
          [t.pricePc, r.priced ? money(r.pricePerPiece) : '—'],
          [t.quantity, q],
        ]} />
        <PreviewCard
          title={t.bannerPreview}
          large={<BannerSvg expanded w={toInches(num(dims.w), dims.unit)} h={toInches(num(dims.h), dims.unit)} finish={finish}
            label={`${dims.w} × ${dims.h} ${dims.unit} · ${FINISHES[finish]} · schematic`} />}
        >
          <BannerSvg w={toInches(num(dims.w), dims.unit)} h={toInches(num(dims.h), dims.unit)} finish={finish}
            label={`${dims.w} × ${dims.h} ${dims.unit} · ${FINISHES[finish]} · schematic`} />
        </PreviewCard>
      </> : null}
    />
  )
}
