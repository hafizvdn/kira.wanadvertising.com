import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CalcLayout, Section } from '@/components/calc/calc-layout'
import { ChoiceField, DimensionFields, NumberField, RateField, num, type Dims, type SizePreset } from '@/components/calc/fields'
import { PreviewCard } from '@/components/calc/preview-card'
import { QuoteActions } from '@/components/calc/quote-actions'
import { Stats, TotalCard } from '@/components/calc/total-card'
import { useRate } from '@/lib/price-context'
import {
  BOARD_CUTS, BOARD_FINISHES, BOARD_H, BOARD_THICKNESS, BOARD_W, calcBoard, finishesFor, piecesPerBoard, placements, sheetLayout,
  type BoardCut, type BoardFinish, type BoardResult, type BoardRotation,
} from '@/lib/pricing/board'
import type { QuoteLine } from '@/lib/quote'
import { money } from '@/lib/units'

const MATERIALS = { acrylic: 'Acrylic', high_impact: 'High Impact', pvc: 'PVC Board', acp: 'ACP (Aluminium Composite)' } as const
const MATERIAL_LABELS = { acrylic: 'Acrylic', high_impact: 'High Impact', pvc: 'PVC Board', acp: 'ACP' } as const
type Material = keyof typeof MATERIALS
const ROTATIONS = { auto: 'Auto', normal: 'Normal 0°', rotated: 'Rotated 90°' } as const
const BOARD_PRESETS: readonly SizePreset[] = [
  { label: '12×18″', w: 12, h: 18, unit: 'in' },
  { label: '18×24″', w: 18, h: 24, unit: 'in' },
  { label: '24×36″', w: 24, h: 36, unit: 'in' },
  { label: '48×24″', w: 48, h: 24, unit: 'in' },
  { label: 'A4', w: 210, h: 297, unit: 'mm' },
  { label: 'A3', w: 297, h: 420, unit: 'mm' },
]

function BoardSvg({ r, pieces, gap, finish, cut, uid, expanded }: { r: BoardResult; pieces: number; gap: number; finish: BoardFinish; cut: BoardCut; uid: string; expanded?: boolean }) {
  const used = sheetLayout(r, pieces, gap)
  const items = placements(r, pieces, gap)
  const marked = finish === 'uv' || finish === 'reverse' || cut !== 'none'
  return (
    <svg viewBox="-13 -12 76 112" className={expanded ? 'mx-auto block h-auto max-h-[75vh] w-full' : 'mx-auto block h-auto max-h-[42vh] w-full'} role="img" aria-label="Board cutting layout">
      <defs>
        <pattern id={'u' + uid} width="1.5" height="1.5" patternUnits="userSpaceOnUse">
          <rect width="1.5" height="1.5" fill="#ebebe7" /><path d="M0 1.5L1.5 0" stroke="#d4d4cf" strokeWidth=".16" />
        </pattern>
      </defs>
      <rect width={BOARD_W} height={BOARD_H} fill={`url(#u${uid})`} stroke="#999" strokeWidth=".25" />
      {items.map((p, k) => (
        <g key={k}>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} fill="#ffdf48" stroke="#c59b32" strokeWidth={Math.min(0.15, p.w / 8, p.h / 8)} />
          {marked && Math.min(p.w, p.h) > 3 && (
            <text x={p.x + p.w / 2} y={p.y + p.h / 2} fontSize={Math.min(p.w, p.h) * 0.18} textAnchor="middle" dominantBaseline="middle" fill="#7a5a00">
              {(finish === 'uv' || finish === 'reverse' ? 'UV' : '') + (cut !== 'none' ? (finish === 'uv' || finish === 'reverse' ? ' · ' : '') + '✂' : '')}
            </text>
          )}
        </g>
      ))}
      <g stroke="var(--muted-foreground)" strokeWidth=".22" fill="none">
        <path d={`M0 -4H48 M0 -6V-2 M48 -6V-2 M-4 0V96 M-6 0H-2 M-6 96H-2 M52 0V${used.usedH} M50 0H54 M50 ${used.usedH}H54`} />
      </g>
      <g fill="var(--foreground)" fontSize="2.3" textAnchor="middle">
        <text x="24" y="-7">48″ — BOARD WIDTH</text>
        <text transform="translate(-8 48) rotate(-90)">96″ — BOARD LENGTH</text>
        <text transform={`translate(57 ${used.usedH / 2}) rotate(-90)`}>{used.usedH.toFixed(2)}″ used</text>
      </g>
    </svg>
  )
}

export default function BoardPage() {
  const [material, setMaterial] = useState<Material>('acrylic')
  const [thickness, setThickness] = useState('3')
  const [finish, setFinish] = useState<BoardFinish>('plain')
  const [cut, setCut] = useState<BoardCut>('none')
  const [dims, setDims] = useState<Dims>({ unit: 'in', w: '12', h: '18' })
  const [qty, setQty] = useState('10')
  const [gap, setGap] = useState('0')
  const [rotation, setRotation] = useState<BoardRotation>('auto')
  const [page, setPage] = useState(0)
  const boardRate = useRate(`board.${material}.${thickness}`)
  const uvRate = useRate('board.uv')

  const finishes = finishesFor(MATERIALS[material] as never)
  const fin = finishes.includes(finish) ? finish : 'plain'
  const g = num(gap)
  const r = useMemo(() => calcBoard({
    width: num(dims.w), height: num(dims.h), unit: dims.unit, qty: num(qty), gapIn: g, rotation, finish: fin, cut,
    boardRate: boardRate.value, uvRate: uvRate.value,
  }), [dims, qty, g, rotation, fin, cut, boardRate.value, uvRate.value])

  const perBoard = piecesPerBoard(r, num(qty))
  const pg = Math.min(page, Math.max(0, perBoard.length - 1))
  const notices = [r.minApplied && 'Minimum 1 sqft applied', r.fits && r.boards > 1 && `${r.boards} boards`].filter(Boolean) as string[]
  const pending = !r.valid ? 'Enter valid size and a whole-number quantity' : !r.fits ? 'Piece is bigger than the 48 × 96″ board' : r.pendingReason

  const line: QuoteLine | null = r.priced ? {
    item: `${MATERIALS[material]} ${thickness}mm board`,
    spec: [`Size: ${dims.w} × ${dims.h} ${dims.unit}`, `Finishing: ${BOARD_FINISHES[fin]}`, `Cutting: ${BOARD_CUTS[cut]}`, `Area: ${r.billable.toFixed(2)} sqft`],
    qty: num(qty), unitPrice: r.perPiece, total: r.total,
  } : null
  const actions = <QuoteActions line={line} />
  const svg = (k: number, uid: string, expanded = false) => <BoardSvg r={r} pieces={perBoard[k] ?? 0} gap={g} finish={fin} cut={cut} uid={uid} expanded={expanded} />

  return (
    <CalcLayout
      route="board" title="Mounting Board" subtitle="Standard board 48 × 96″ (32 sqft). Price is based on piece area, minimum 1 sqft."
      total={<TotalCard total={r.priced ? r.total : null} perPiece={r.perPiece} pending={pending}
        formula={`${r.billable.toFixed(2)} sqft × ${money(r.rate ?? 0)}/sqft`} notices={notices} actions={actions} />}
      actions={actions}
      form={
        <Section n="01" title="Specification">
          <ChoiceField label="Material" value={material} onChange={(m) => { setMaterial(m); setPage(0) }} options={MATERIAL_LABELS} cols={2} className="col-span-2" />
          <ChoiceField label="Thickness" value={thickness} onChange={setThickness} options={Object.fromEntries(BOARD_THICKNESS.map((t) => [String(t), `${t} mm`]))} cols="auto" className="col-span-2" />
          <ChoiceField label="Finishing" value={fin} onChange={setFinish} options={Object.fromEntries(finishes.map((f) => [f, BOARD_FINISHES[f]]))} cols={2} className="col-span-2" />
          <ChoiceField label="Cutting" value={cut} onChange={setCut} options={BOARD_CUTS} cols={3} className="col-span-2" />
          <DimensionFields dims={dims} onChange={(d) => { setDims(d); setPage(0) }} sizePresets={BOARD_PRESETS} />
          <NumberField id="qty" label="Quantity" value={qty} onChange={(v) => { setQty(v); setPage(0) }} integer min={1} suffix="pcs" presets={[1, 2, 5, 10, 20, 50]} className="col-span-2" />
          <NumberField id="gap" label="Cutting gap" value={gap} onChange={setGap} step={0.25} suffix="in" presets={[0, 0.25, 0.5]} className="col-span-2" />
          <ChoiceField label="Orientation" value={rotation} onChange={setRotation} options={ROTATIONS} cols={3} className="col-span-2" />
        </Section>
      }
      pricing={
        <Section n="02" title="Pricing">
          <RateField rate={boardRate} label={`${MATERIALS[material]} ${thickness}mm rate`} className="col-span-2" />
          {fin === 'uv' && <RateField rate={uvRate} label="UV printed sticker rate" className="col-span-2" />}
        </Section>
      }
      visuals={r.fits ? <>
        <Stats items={[
          ['Pieces / board', r.perBoard],
          ['Boards needed', r.boards],
          ['Material usage', r.usage.toFixed(1) + '%'],
          ['Unused', (100 - r.usage).toFixed(1) + '%'],
          ['Area / piece', r.areaEach.toFixed(2) + ' sqft'],
          ['Total area', r.areaTotal.toFixed(2) + ' sqft'],
          ['Orientation', r.mode === 'rotated' ? 'Rotated 90°' : 'Normal'],
          ['Piece size', `${r.pieceW.toFixed(2)} × ${r.pieceH.toFixed(2)}″`],
        ]} />
        <PreviewCard
          title="Board layout"
          large={<div className="grid gap-6 sm:grid-cols-2">{perBoard.slice(0, 20).map((_, k) => <div key={k}><p className="mb-1 text-center text-sm font-semibold">Board {k + 1} / {r.boards}</p>{svg(k, 'L' + k, true)}</div>)}</div>}
          footer={perBoard.length > 1 && (
            <div className="mt-3 flex items-center justify-between">
              <Button variant="outline" size="icon" className="size-10" disabled={pg === 0} onClick={() => setPage(pg - 1)} aria-label="Previous board"><ChevronLeft /></Button>
              <span className="text-sm font-medium">Board {pg + 1} / {r.boards} · {perBoard[pg]} pcs</span>
              <Button variant="outline" size="icon" className="size-10" disabled={pg >= perBoard.length - 1} onClick={() => setPage(pg + 1)} aria-label="Next board"><ChevronRight /></Button>
            </div>
          )}
        >
          {svg(pg, 'p')}
        </PreviewCard>
      </> : null}
    />
  )
}
