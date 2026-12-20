import { RotateCcw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { CalcLayout, Section } from '@/components/calc/calc-layout'
import { ChoiceField, Field, NumberField, num } from '@/components/calc/fields'
import { PreviewCard } from '@/components/calc/preview-card'
import { QuoteActions } from '@/components/calc/quote-actions'
import { Stats, TotalCard } from '@/components/calc/total-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useI18n } from '@/lib/i18n-context'
import { usePrice, usePrices } from '@/lib/price-context'
import { DEFAULT_LOPO_PCT } from '@/lib/pricing/order-total'
import {
  CATS, GFIN, LAMS, MATERIALS, PCN, PTNOTE, UNITS, deriveSticker, materialNote, rm,
  type Cat, type PlotType, type StickerInput, type StickerResult,
} from '@/lib/pricing/sticker-client'
import { DEFAULT_MARKUP } from '@/lib/pricing/sticker-cost'
import type { QuoteLine } from '@/lib/quote'
import { cn } from '@/lib/utils'

const EMPTY = {
  cat: '' as Cat | '', mat: '', gcol: '' as StickerInput['gcol'], gfin: '' as StickerInput['gfin'],
  ptype: '', lam: '', opt: '', app: '', fin: '', unit: '', w: '', h: '', q: '', pct: '' as StickerInput['pct'],
  ctype: 'Retail' as StickerInput['ctype'], pay: 'cash' as StickerInput['pay'], design: '' as StickerInput['design'],
  addf: '', dbrief: '', inst: 'No' as StickerInput['inst'], instp: '', instn: '',
}
type Form = typeof EMPTY

// Custom package prices are saved per package in this browser (same key as the client's file)
const store = {
  get: (k: string): string | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } },
  del: (k: string) => { try { localStorage.removeItem(k) } catch { /* private mode */ } },
}

/** Brand chip row, same look as the calculator tab buttons. */
function Chips<T extends string>({ label, value, onChange, options, disabled, hint, className = 'col-span-2' }: {
  label: ReactNode; value: string; onChange: (v: T) => void; options: Record<T, string>; disabled?: (v: T) => boolean; hint?: ReactNode; className?: string
}) {
  return (
    <Field label={label} hint={hint} className={className}>
      <div className="flex flex-wrap gap-1.5" role="group">
        {(Object.keys(options) as T[]).map((k) => (
          <button
            key={k} type="button" aria-pressed={value === k} disabled={disabled?.(k)} onClick={() => onChange(k)}
            className={cn(
              'min-h-9 cursor-pointer rounded-lg border px-3 py-1.5 text-left text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40',
              value === k
                ? 'border-brand bg-brand text-brand-foreground shadow-2xs'
                : 'border-border/80 bg-card text-muted-foreground hover:border-brand/50 hover:text-foreground',
            )}
          >
            {options[k]}
          </button>
        ))}
      </div>
    </Field>
  )
}

const req = (s: string) => <>{s} <span className="text-red-600">*</span></>
const opts = (l: readonly string[]) => Object.fromEntries(l.map((x) => [x, x])) as Record<string, string>

export default function StickerPage() {
  const { t } = useI18n()
  const [f, setF] = useState<Form>(EMPTY)
  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => setF((p) => ({ ...p, [k]: v }))
  const [custom, setCustom] = useState<{ key: string; v: string; msg: string }>({ key: '', v: '', msg: '' })

  const markup = usePrice('inkjet.sticker.sheet_retail_mult', DEFAULT_MARKUP)
  const lp = usePrices().prices['inkjet.lopo_pct'] // 0 is a valid LO/PO %, so not usePrice
  const lopoPct = typeof lp === 'number' && lp >= 0 ? lp : DEFAULT_LOPO_PCT
  const input = (pkg: number): StickerInput => ({
    ...f, markup, lopoPct, w: num(f.w), h: num(f.h), q: num(f.q), addf: num(f.addf) || 0, instp: num(f.instp) || 0, custom: pkg,
  })
  // Package key first, so a saved custom price for that exact package can be loaded
  const key = deriveSticker(input(NaN)).storageKey
  const saved = store.get(key)
  const pkgText = custom.key === key ? custom.v : saved ?? ''
  const r = deriveSticker(input(num(pkgText)))
  const svNote = r.auto != null ? 'Standard price from the rate table. It cannot be edited.'
    : custom.key === key ? custom.msg : saved != null ? 'Saved custom price loaded for this package.' : ''

  const pickCat = (cat: Cat) => setF((p) => ({ ...p, cat, mat: '', ptype: '', lam: '', opt: '', app: '', fin: '', gcol: '', gfin: '', pct: '' }))
  const pickColour = (c: 'Black' | 'White') => setF((p) => ({ ...p, gcol: c, gfin: GFIN[c] }))
  const pickFinish = (g: 'Matte' | 'Glossy') => setF((p) => ({ ...p, gfin: g, gcol: p.gcol || (g === 'Glossy' ? 'White' : 'Black') }))
  const reset = () => { setF((p) => ({ ...EMPTY, ctype: p.ctype })); setCustom({ key: '', v: '', msg: '' }) }

  const agent = f.ctype === 'Agent'
  const line: QuoteLine | null = r.ready ? {
    item: `Sticker · ${f.cat}${agent ? ' (Agent price)' : ''}`,
    spec: r.quoteSpec.slice(1),
    qty: Math.floor(num(f.q)), unitPrice: r.tot / Math.floor(num(f.q)), total: r.tot,
    paymentNote: r.tot < 30 ? 'Payment: full payment required' : `Payment: 50% deposit ${rm(r.tot / 2)}, balance ${rm(r.tot - r.tot / 2)}`,
  } : null
  const actions = <QuoteActions line={line} />
  const c = f.cat ? CATS[f.cat] : null

  return (
    <CalcLayout
      route="sticker" title={t.catSticker} subtitle="Sticker only, plot cut or printed and cut. Pick each step in order."
      total={<TotalCard total={r.ready ? r.tot : null} perPiece={r.ready ? r.each : null} pending={r.ready ? null : r.note}
        formula={r.note} paymentNote={r.payNote} notices={agent ? ['Agent price'] : []} actions={actions} />}
      actions={actions}
      form={<>
        <Section n="01" title={t.secSpec} action={
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-muted-foreground" onClick={reset}><RotateCcw className="size-3.5" /> Reset</Button>
        }>
          <Chips label={req('Category')} value={f.cat} onChange={pickCat} options={opts(Object.keys(CATS))} hint={c?.desc} />
          {c && <ChoiceField label={req('Material')} value={f.mat} onChange={set('mat')} options={MATERIALS[f.cat as Cat]} placeholder="Select material"
            hint={materialNote(f.cat, f.mat)} className="col-span-2" />}
          {r.isGS && <>
            <Chips label={req('Colour')} value={r.gcol} onChange={pickColour} options={{ Black: 'Black', White: 'White' }} className="" />
            <Chips label={req('Finish')} value={r.gfin} onChange={pickFinish} options={{ Matte: 'Matte', Glossy: 'Glossy' }}
              disabled={(g) => !!r.gcol && GFIN[r.gcol] !== g} className="" />
          </>}
          {r.printed && f.mat && <>
            <ChoiceField label={req('Print type')} value={r.ptype} onChange={set('ptype')} options={r.ptypes} placeholder="Select print type"
              hint={PTNOTE[r.ptype]} className="col-span-2" />
            {r.needLam && <ChoiceField label={req('Lamination')} value={f.lam} onChange={set('lam')} options={LAMS} placeholder="Select lamination" className="col-span-2" />}
            {r.isClr && <>
              <ChoiceField label={req('Print option')} value={r.opt} onChange={set('opt')} options={r.opts} placeholder="Select print option" className="col-span-2" />
              <ChoiceField label={req('Application')} value={r.app} onChange={set('app')} options={r.apps} placeholder="Select application"
                hint={r.appNote} className="col-span-2" />
            </>}
            <ChoiceField label={req('Finishing')} value={r.fin} onChange={set('fin')} options={r.fins} placeholder="Select finishing" className="col-span-2" />
          </>}
          <ChoiceField label={req('Unit')} value={f.unit} onChange={set('unit')} options={UNITS} placeholder="Select unit" className="col-span-2" />
          <NumberField id="stk-w" label={req('Width →')} value={r.so ? (Number.isFinite(r.w) ? String(r.w) : '') : f.w} onChange={set('w')}
            disabled={r.so} suffix={r.unitAb} hint={r.so ? 'Fixed to the roll width' : undefined} />
          <NumberField id="stk-h" label={req('Height ↑')} value={f.h} onChange={set('h')} suffix={r.unitAb} />
          {r.error && <p className="col-span-2 -mt-2 text-xs font-medium text-red-600">{r.error}</p>}
          {r.plot && <Chips label={req('Plot cut type')} value={r.pct} onChange={(v: PlotType) => set('pct')(v)} options={PCN} />}
          <NumberField id="stk-q" label={req('Quantity')} value={f.q} onChange={set('q')} integer min={1} suffix="pcs" presets={[1, 5, 10, 50, 100]} className="col-span-2" />
          {c && !r.so && <>
            <Chips label={req('Design')} value={r.design} onChange={(v: 'No' | 'CU') => set('design')(v)} options={{ No: 'No', CU: 'Yes' }}
              hint={r.design === 'No' ? 'Customer sends a print-ready file. No design charge.' : r.design === 'CU' ? 'Design required. Enter the agreed design price and a short brief.' : undefined} />
            {r.design === 'CU' && <>
              <NumberField id="stk-addf" label={req('Custom design price')} value={f.addf} onChange={set('addf')} step={5} suffix="RM" className="col-span-2" />
              <Field label="Design brief (shown in the quote)" htmlFor="stk-brief" className="col-span-2">
                <Input id="stk-brief" maxLength={120} value={f.dbrief} onChange={(e) => set('dbrief')(e.target.value)}
                  placeholder="e.g. New company logo and full signboard layout" className="h-11" />
              </Field>
            </>}
          </>}
        </Section>
        {r.printed && r.fin && r.valid && <ArtworkGuide r={r} unit={f.unit} />}
      </>}
      pricing={
        <Section n="02" title={t.secPricing}>
          <Chips label="Customer type" value={f.ctype} onChange={set('ctype')} options={{ Retail: 'Retail', Agent: 'Agent' }} />
          {f.ctype === 'Retail' && (
            <Field label="Payment terms" className="col-span-2">
              <div className="grid gap-1.5">
                {([['cash', 'Cash / Bank Transfer', 'Standard price', '0%'], ['lo', 'LO / PO (Credit Terms)', 'Credit surcharge', `+${lopoPct}%`]] as const).map(([k, a, b, pc]) => (
                  <button key={k} type="button" aria-pressed={f.pay === k} onClick={() => set('pay')(k)}
                    className={cn('flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors',
                      f.pay === k ? 'border-brand bg-cream text-cream-foreground' : 'border-border/80 bg-card hover:border-brand/50')}>
                    <span className={cn('size-4 shrink-0 rounded-full border-2', f.pay === k ? 'border-brand bg-brand' : 'border-muted-foreground/40')} />
                    <span className="flex-1"><b className="block text-sm">{a}</b><small className="text-xs text-muted-foreground">{b}</small></span>
                    <strong className="text-sm tabular-nums">{pc}</strong>
                  </button>
                ))}
              </div>
            </Field>
          )}
          <NumberField id="stk-pkg" label={req('Package price')} suffix="RM" step={1}
            value={r.auto != null ? r.auto.toFixed(2) : pkgText} disabled={r.auto != null || !r.specDone}
            onChange={(v) => setCustom({ key, v, msg: v !== '' ? 'Custom price (not saved yet).' : '' })}
            hint={svNote || undefined} className="col-span-2" />
          {r.auto == null && (
            <div className="col-span-2 -mt-2 flex gap-2">
              <Button size="sm" disabled={!r.specDone || !r.pkOk}
                onClick={() => { if (store.set(key, pkgText)) setCustom({ key, v: pkgText, msg: 'Custom price saved for this package in this browser.' }) }}>
                Save price
              </Button>
              <Button size="sm" variant="outline" disabled={saved == null}
                onClick={() => { store.del(key); setCustom({ key, v: '', msg: 'Saved price removed.' }) }}>
                Remove
              </Button>
            </div>
          )}
          <Chips label="Installation (Pemasangan)" value={f.inst} onChange={set('inst')} options={{ No: 'No', Yes: 'Yes' }} />
          {f.inst === 'Yes' && <>
            <NumberField id="stk-instp" label={req('Installation price')} value={f.instp} onChange={set('instp')} step={10} suffix="RM" className="col-span-2" />
            <Field label="Installation note" htmlFor="stk-instn" className="col-span-2">
              <Input id="stk-instn" maxLength={120} value={f.instn} onChange={(e) => set('instn')(e.target.value)}
                placeholder="e.g. Install at shop front, 2nd floor" className="h-11" />
            </Field>
          </>}
          <Rows className="col-span-2" rows={[
            ['Area / pc', r.valid ? r.area.toFixed(2) + ' sqft' : '—'],
            ['Charged area', r.ca ? `${+r.ca.toFixed(2)} sqft${r.minApplied ? ` (min ${r.minA})` : ''}` : '—'],
            ['Rate', r.rateTxt],
            ['Price / pc', r.specDone && r.pkOk ? rm(r.each) : '—'],
            ['Design fee', r.design === 'CU' ? rm(r.df) : r.design === 'No' ? 'RM 0.00' : '—'],
            ...(f.inst === 'Yes' ? [['Installation', rm(r.ip)] as [string, string]] : []),
            ...(r.lo ? [[`Credit surcharge (${r.lopoPct}%)`, r.ready ? rm(r.sur) : '—'] as [string, string]] : []),
            ...(r.lo && !r.disc ? [] : [['Rounding discount', r.ready ? (r.disc ? '− ' + rm(r.disc) : 'RM 0.00') : '—'] as [string, string]]),
          ]} />
          <p className="col-span-2 text-xs text-muted-foreground">
            All customers: totals are rounded down to the nearest 10 sen (for example RM11.95 or RM11.98 becomes RM11.90). Retail only: totals ending under RM0.50 are rounded down to the nearest ringgit. RM0.50 and above are kept.
          </p>
        </Section>
      }
      visuals={<>
        <Stats items={[
          ['Size', r.sizeTxt || '—'],
          ['Finishing', r.fin || (c && !c.print ? 'Cut To Size' : '—')],
          ['Price / pc', r.specDone && r.pkOk ? rm(r.each) : '—'],
          ['Quantity', num(f.q) >= 1 ? Math.floor(num(f.q)) : '—'],
        ]} />
        <PreviewCard title="Preview & Order Summary" large={<StickerPreview r={r} f={f} big />}
          footer={<div className="mt-3 grid gap-3">
            <p className="text-center text-xs text-muted-foreground">
              {[f.cat, r.matTxt, r.ptype, ...(r.isClr ? [r.opt, r.app] : r.needLam ? [f.lam] : []), r.fin].filter(Boolean).join(' · ')}
            </p>
            <div>
              <h3 className="mb-1 text-[10px] font-bold tracking-wider text-muted-foreground">SPECIFICATION</h3>
              <Rows rows={r.spec} />
              <h3 className="mt-3 mb-1 text-[10px] font-bold tracking-wider text-muted-foreground">PRICE</h3>
              <Rows rows={r.prices} />
              <div className="mt-2 flex justify-between rounded-lg bg-brand px-3 py-2 text-sm font-bold text-brand-foreground">
                <span>Total selling price</span><span className="tabular-nums">{r.ready ? rm(r.tot) : 'RM —'}</span>
              </div>
            </div>
          </div>}>
          <StickerPreview r={r} f={f} />
        </PreviewCard>
      </>}
    />
  )
}

function Rows({ rows, className }: { rows: [string, string][]; className?: string }) {
  return (
    <div className={cn('divide-y divide-border/60 rounded-lg border border-border/60 text-[13px]', className)}>
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3 px-3 py-1.5">
          <span className="text-muted-foreground">{k}</span><strong className="text-right font-semibold tabular-nums">{v || '—'}</strong>
        </div>
      ))}
    </div>
  )
}

const MM = 25.4
/** Artwork guide: cut line, 5mm bleed and 5mm safe zone, in the chosen unit. */
function ArtworkGuide({ r, unit }: { r: StickerResult; unit: string }) {
  const u = +unit, b = 5 / MM
  const fmt = (v: number) => `${+(v / u).toFixed(u >= 1 ? 2 : u > 0.1 ? 1 : 0)} ${r.unitAb}`
  const size = (w: number, h: number) => `${fmt(w)} × ${fmt(h)}`
  const cut = r.fin === 'Cut To Size', rev = r.isClr && r.app.startsWith('Stick from Inside')
  const ratio = r.wi / r.hi, BH = ratio > 1.4 ? 100 / ratio : 100, BW = Math.min(140, BH * ratio)
  return (
    <Section n="i" title="Artwork guide">
      <div className="col-span-2 grid gap-3 text-[13px]">
        <p className="text-muted-foreground">
          {cut ? 'Stickers are trimmed straight along the red line after printing. ' : r.fin === 'Kiss-Cut Singles' ? 'Each sticker is kiss-cut along the red dashed line (the backing paper stays whole). ' : 'Each sticker is die-cut along the red dashed line and supplied with transfer tape on top. '}
          Extend the background 5mm past the cut line (bleed) so no white edge shows, and keep text and logos 5mm inside the cut line (safe zone).
          {rev && ' This sticker is stuck from inside the glass: send the artwork already reversed (mirrored).'}
        </p>
        <svg viewBox="0 0 200 140" className="mx-auto h-36 w-auto" role="img" aria-label="Bleed, cut line and safe zone">
          <rect x={100 - BW / 2 - 10} y={70 - BH / 2 - 10} width={BW + 20} height={BH + 20} fill="#fde68a" />
          <rect x={100 - BW / 2} y={70 - BH / 2} width={BW} height={BH} fill="#fef3c7" stroke="#dc2626" strokeWidth="1.5" strokeDasharray={cut ? undefined : '4 3'} rx={cut ? 0 : 8} />
          <rect x={100 - BW / 2 + 10} y={70 - BH / 2 + 10} width={Math.max(0, BW - 20)} height={Math.max(0, BH - 20)} fill="none" stroke="#16a34a" strokeDasharray="3 2" />
        </svg>
        <div className="flex flex-wrap justify-center gap-3 text-[11px] text-muted-foreground">
          <span><i className="mr-1 inline-block size-2.5 bg-amber-300" />Bleed</span>
          <span><i className="mr-1 inline-block size-2.5 border-2 border-red-600" />Cut line</span>
          <span><i className="mr-1 inline-block size-2.5 border-2 border-dashed border-green-600" />Safe zone</span>
        </div>
        <Rows rows={[
          ['Actual size (cut line)', size(r.wi, r.hi)],
          ['Artwork size with bleed', size(r.wi + 2 * b, r.hi + 2 * b)],
          ['Safe zone', size(Math.max(0, r.wi - 2 * b), Math.max(0, r.hi - 2 * b))],
        ]} />
        <p className="text-xs text-muted-foreground">
          Cutting can shift by about 1–2mm. If the artwork has no bleed or puts text outside the safe zone, we print it as supplied and are not responsible for white edges or text that is cut off.
        </p>
      </div>
    </Section>
  )
}

/** Sticker drawn to scale: material look, cut style, plot cut roll seams, peel corner. */
function StickerPreview({ r, f, big }: { r: StickerResult; f: Form; big?: boolean }) {
  const W = 320, H = 220, pad = 40
  if (!r.valid) return <div className="grid h-44 place-items-center text-sm text-muted-foreground">Enter the unit, width and height</div>
  const sc = Math.min((W - 2 * pad) / r.wi, (H - 2 * pad) / r.hi)
  const bw = Math.max(8, r.wi * sc), bh = Math.max(8, r.hi * sc), x = (W - bw) / 2, y = (H - bh) / 2
  const m = f.mat, gk = r.isGS && r.gcol === 'Black'
  const fill = r.isGS ? (gk ? '#111' : '#fff') : m.startsWith('Coarse') ? 'url(#foil)' : /Clear/i.test(m) ? '#e8f1f8' : /Frosted/i.test(m) ? '#e4e8eb' : /Grey Back/i.test(m) ? '#f3f3f0' : '#fff'
  const fs = Math.max(8, Math.min(22, Math.min(bw, bh) * 0.16))
  const dimText = (v: number) => `${+(v / +f.unit).toFixed(2)} ${r.unitAb}`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn('mx-auto block h-auto w-full', big ? 'max-h-[70vh]' : 'max-h-64')} role="img" aria-label="Sticker preview">
      <defs>
        <linearGradient id="foil" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c4c9ce" /><stop offset=".25" stopColor="#f4f6f7" /><stop offset=".5" stopColor="#a9afb5" /><stop offset=".75" stopColor="#eef0f2" /><stop offset="1" stopColor="#b4bac0" />
        </linearGradient>
        <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stopColor="#fff" stopOpacity="0" /><stop offset=".45" stopColor="#fff" stopOpacity=".35" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <path d={`M${x} ${y}H${x + bw}V${y + bh - fs}L${x + bw - fs} ${y + bh}H${x}Z`} fill={fill}
        stroke={r.fin === 'Cut To Size' || !r.fin ? '#444' : '#bbb'} strokeDasharray={r.fin === 'Cut To Size' || !r.fin ? '4 3' : undefined} />
      {r.isGS && r.gfin === 'Glossy' && <rect x={x} y={y} width={bw} height={bh} fill="url(#gloss)" />}
      <path d={`M${x + bw - fs} ${y + bh}L${x + bw} ${y + bh - fs}L${x + bw - fs} ${y + bh - fs}Z`} fill={/Grey Back/i.test(m) ? '#8a908a' : '#dcdcd6'} stroke="#0002" />
      {(r.fin === 'Kiss-Cut Singles' || r.fin === 'Die-Cut with Transfer Tape') && (
        <rect x={x + bw * 0.11} y={y + bh * 0.15} width={bw * 0.78} height={bh * 0.7} rx={Math.min(bw, bh) * 0.17} fill="none"
          stroke={r.fin[0] === 'K' ? '#16a34a' : '#db2777'} strokeWidth="1.5" strokeDasharray="4 3" />
      )}
      {r.rl && <>
        {Array.from({ length: r.rl.n - 1 }, (_, i) => (
          <line key={i} x1={x + (i + 1) * r.rl!.pw * sc} y1={y} x2={x + (i + 1) * r.rl!.pw * sc} y2={y + bh} stroke="#2563eb" strokeWidth="1.5" strokeDasharray="4 3" />
        ))}
        <text x={x + 4} y={y + bh - 4} fontSize="9" fontWeight="600" fill="#2563eb">{r.rl.t}{r.rl.n > 1 ? ' x' + r.rl.n : ''}</text>
      </>}
      <text x={x + bw / 2} y={y + bh / 2} textAnchor="middle" dominantBaseline="middle" fontWeight="700" fontSize={Math.max(6, Math.min(16, bh * 0.2))} fill={gk ? '#f5f5f5' : '#555'}>STICKER</text>
      <text x={x + bw / 2} y={y - 10} textAnchor="middle" fontSize="11" fill="currentColor">{dimText(r.wi)}</text>
      <text x={x - 8} y={y + bh / 2} textAnchor="end" dominantBaseline="middle" fontSize="11" fill="currentColor">{dimText(r.hi)}</text>
    </svg>
  )
}
