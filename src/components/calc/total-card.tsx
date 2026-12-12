import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { useI18n } from '@/lib/i18n-context'
import { money } from '@/lib/units'
import { cn } from '@/lib/utils'

export function TotalCard({ total, perPiece, perPieceLabel, perPieceDp = 2, formula, paymentNote, notices = [], pending, emptyTotalLabel, actions }: {
  total: number | null; perPiece?: number | null; perPieceLabel?: string; perPieceDp?: number; formula?: ReactNode; paymentNote?: string | null; notices?: string[]; pending?: string | null; emptyTotalLabel?: string; actions?: ReactNode
}) {
  const { t } = useI18n()
  const ready = total !== null && !pending
  return (
    <div className="rounded-2xl bg-gradient-to-br from-brand via-brand to-[#f0bc00] p-3.5 text-brand-foreground shadow-sm ring-1 ring-black/10 sm:p-5">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-bold tracking-[0.16em] text-brand-ink sm:text-[11px]">{t.totalSellingPrice}</div>
          <div className={cn(
            'mt-0.5 leading-none font-extrabold tracking-tight tabular-nums',
            ready ? 'text-2xl sm:text-4xl' : emptyTotalLabel ? 'text-xl sm:text-3xl' : 'text-2xl sm:text-4xl',
          )}>
            {ready ? money(total) : (emptyTotalLabel ?? 'RM —')}
          </div>
        </div>
        {ready && perPiece != null && (
          <div className="shrink-0 rounded-xl bg-black/8 px-3 py-1.5 text-right">
            <div className="text-[10px] font-bold tracking-wider text-brand-ink">{perPieceLabel ?? t.perPiece}</div>
            <div className="text-base font-extrabold tabular-nums sm:text-lg">{money(perPiece, perPieceDp)}</div>
          </div>
        )}
      </div>

      {ready && paymentNote && (
        <div className="mt-2.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold leading-snug text-white shadow-2xs sm:text-[13.5px]">
          {paymentNote}
        </div>
      )}

      <div className="mt-2.5 rounded-lg bg-black/6 px-2.5 py-1.5 text-xs font-medium text-brand-ink sm:text-[13px]">
        {pending ?? formula}
      </div>

      {notices.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {notices.map((n) => (
            <Badge key={n} variant="outline" className="border-brand-ink/30 bg-white/65 text-brand-ink dark:border-brand-ink/40 dark:bg-black/12 dark:text-brand-foreground">
              {n}
            </Badge>
          ))}
        </div>
      )}

      {actions && <div className="mt-4 hidden lg:block">{actions}</div>}
    </div>
  )
}

export function Stats({ items }: { items: [string, ReactNode][] }) {
  const cols = items.length === 6 ? 'sm:grid-cols-3' : 'sm:grid-cols-4'
  return (
    <div className={cn('grid grid-cols-2 gap-2.5', cols)}>
      {items.map(([k, v]) => (
        <div key={k} className="rounded-xl border border-border/80 bg-card px-3.5 py-3 shadow-2xs">
          <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">{k}</div>
          <div className="mt-1 text-base font-bold tabular-nums break-words sm:text-[17px]">{v}</div>
        </div>
      ))}
    </div>
  )
}
