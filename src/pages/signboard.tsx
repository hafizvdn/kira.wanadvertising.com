import { TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CalcLayout, Section } from '@/components/calc/calc-layout'
import { DimensionFields, NumberField, RateField, SelectField, num, type Dims } from '@/components/calc/fields'
import { QuoteActions } from '@/components/calc/quote-actions'
import { Stats, TotalCard } from '@/components/calc/total-card'
import { useRate } from '@/lib/price-context'
import { calcSignboard, LIGHTING, SIGNBOARD_TYPES, type Lighting, type SignboardType } from '@/lib/pricing/signboard'
import type { QuoteLine } from '@/lib/quote'
import { money } from '@/lib/units'

export default function SignboardPage() {
  const [type, setType] = useState<SignboardType>('lightbox')
  const [lighting, setLighting] = useState<Lighting>('led')
  const [dims, setDims] = useState<Dims>({ unit: 'ft', w: '10', h: '3' })
  const [qty, setQty] = useState('1')
  const [install, setInstall] = useState('0')
  const [transport, setTransport] = useState('0')
  const typeRate = useRate('signboard.' + type)
  const lightRate = useRate('signboard.light.' + lighting)
  const minimum = useRate('signboard.minimum')

  const q = num(qty)
  const r = useMemo(() => calcSignboard({
    type, lighting, width: num(dims.w), height: num(dims.h), unit: dims.unit, qty: q,
    typeRate: typeRate.value, lightingRate: lighting === 'none' ? 0 : lightRate.value, minimum: minimum.value ?? 0,
    installation: num(install) || 0, transport: num(transport) || 0,
  }), [type, lighting, dims, q, typeRate.value, lightRate.value, minimum.value, install, transport])

  const pending = !r.valid ? 'Enter valid size and quantity' : r.pendingReason
  const line: QuoteLine | null = r.priced ? {
    item: SIGNBOARD_TYPES[type],
    spec: [`Size: ${dims.w} × ${dims.h} ${dims.unit} (${r.areaEach.toFixed(2)} sqft)`, `Lighting: ${LIGHTING[lighting]}`,
      ...(num(install) > 0 ? [`Installation: ${money(num(install))}`] : []), ...(num(transport) > 0 ? [`Transport: ${money(num(transport))}`] : [])],
    qty: q, unitPrice: r.perPiece, total: r.total,
  } : null
  const actions = <QuoteActions line={line} />

  return (
    <CalcLayout
      route="signboard" title="Signboard" subtitle="Draft calculator — pricing rules to be confirmed."
      total={<TotalCard total={r.priced ? r.total : null} perPiece={q > 1 ? r.perPiece : null} pending={pending}
        formula={`${r.areaTotal.toFixed(2)} sqft × ${money(r.rate)} + install ${money(num(install) || 0)} + transport ${money(num(transport) || 0)}`}
        notices={r.minApplied ? ['Minimum charge applied'] : []} actions={actions} />}
      actions={actions}
      form={<>
        <div className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-500/30">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <p>Draft: Signboard pricing rules are not final. Rates come from the price sheet (<code>signboard.*</code>) or can be entered here.</p>
        </div>
        <Section n="01" title="Specification">
          <SelectField id="type" label="Signboard type" value={type} onChange={setType} options={SIGNBOARD_TYPES} className="col-span-2" />
          <SelectField id="light" label="Lighting" value={lighting} onChange={setLighting} options={LIGHTING} className="col-span-2" />
          <DimensionFields dims={dims} onChange={setDims} />
          <NumberField id="qty" label="Quantity" value={qty} onChange={setQty} integer suffix="pcs" className="col-span-2" />
        </Section>
        <Section n="02" title="Pricing">
          <RateField rate={typeRate} label={SIGNBOARD_TYPES[type] + ' rate'} className="col-span-2" />
          {lighting !== 'none' && <RateField rate={lightRate} label={LIGHTING[lighting] + ' rate'} className="col-span-2" />}
          <RateField rate={minimum} label="Minimum charge" suffix="RM" className="col-span-2" />
          <NumberField id="install" label="Installation" value={install} onChange={setInstall} suffix="RM" />
          <NumberField id="transport" label="Transport" value={transport} onChange={setTransport} suffix="RM" />
        </Section>
      </>}
      visuals={r.valid ? <Stats items={[
        ['Area / pc', r.areaEach.toFixed(2) + ' sqft'],
        ['Total area', r.areaTotal.toFixed(2) + ' sqft'],
        ['Rate', r.priced ? money(r.rate) + '/sqft' : '—'],
        ['Supply', r.priced ? money(r.supply) : '—'],
      ]} /> : null}
    />
  )
}
