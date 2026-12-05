import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { money } from '@/lib/units'

export function TotalCard({ total, perPiece, perPieceDp = 2, formula, notices = [], pending, actions }: {
  total: number | null; perPiece?: number | null; perPieceDp?: number; formula?: ReactNode; notices?: string[]; pending?: string | null; actions?: ReactNode
}) {
  const ready = total !== null && !pending
  return (
    <div className="rounded-2xl bg-brand p-4 text-foreground shadow-sm ring-1 ring-black/5 sm:p-5">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold tracking-[0.15em] text-brand-ink">TOTAL SELLING PRICE</div>
          <div className="text-3xl leading-tight font-extrabold tracking-tight tabular-nums sm:text-4xl">{ready ? money(total) : 'RM —'}</div>
        </div>
        {ready && perPiece != null && (
          <div className="shrink-0 text-right">
            <div className="text-[11px] font-semibold tracking-wider text-brand-ink">PER PIECE</div>
            <div className="text-lg font-bold tabular-nums">{money(perPiece, perPieceDp)}</div>
          </div>
        )}
      </div>
      <div className="mt-1 text-xs text-brand-ink sm:text-sm">{pending ?? formula}</div>
      {notices.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {notices.map((n) => <Badge key={n} variant="outline" className="border-brand-ink/30 bg-white/60 text-brand-ink">{n}</Badge>)}
        </div>
      )}
      {actions && <div className="mt-4 hidden lg:block">{actions}</div>}
    </div>
  )
}

export function Stats({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map(([k, v]) => (
        <div key={k} className="rounded-xl bg-white p-3 ring-1 ring-border">
          <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">{k}</div>
          <div className="mt-1 text-base font-bold tabular-nums break-words sm:text-lg">{v}</div>
        </div>
      ))}
    </div>
  )
}
