import { ArrowUpRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { CALCULATORS } from '@/lib/calculators'
import { usePrices } from '@/lib/price-context'
import { cn } from '@/lib/utils'

export default function Home() {
  const { prices } = usePrices()
  return (
    <main className="mx-auto max-w-4xl px-4 pt-8 pb-16 sm:px-6 sm:pt-14">
      <div className="mb-8 text-center sm:mb-10">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase shadow-2xs">
          <span className="size-1.5 rounded-full bg-brand" />
          Quick Quotation Workspace
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Price Calculator</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
          Choose a product category to calculate sizing, nesting layout, and customer-ready quotations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
        {CALCULATORS.map((c) => {
          const from = prices[c.rateKey]
          const isDraft = c.id === 'signboard'
          return (
            <a
              key={c.id}
              href={'#/' + c.id}
              className="group rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              <Card className={cn(
                'relative h-full gap-0 overflow-hidden border border-border/80 bg-card p-0 shadow-2xs ring-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md group-active:translate-y-0',
                c.accent.cardHover,
              )}>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className={cn(
                      'grid size-12 place-items-center rounded-xl ring-1 transition-transform duration-200 group-hover:scale-105',
                      c.accent.icon,
                    )}>
                      <c.icon className="size-6" strokeWidth={1.75} />
                    </div>
                    <div className="flex items-center gap-2">
                      {isDraft && (
                        <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-[10px] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-300">
                          Draft
                        </Badge>
                      )}
                      <span className={cn(
                        'grid size-9 place-items-center rounded-full border border-border bg-background/70 text-muted-foreground transition-colors',
                        c.accent.arrowHover,
                      )}>
                        <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>

                  <div className="mt-5">
                    <h2 className="text-lg font-bold tracking-tight sm:text-xl">{c.name}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{c.desc}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border/60 bg-muted/35 px-5 py-3 text-xs sm:px-6">
                  <span className={cn('font-semibold', c.accent.rate)}>
                    {from != null ? `From RM ${from.toFixed(2)} / sqft` : 'Custom rate'}
                  </span>
                  <span className="font-semibold text-muted-foreground transition-colors group-hover:text-foreground">
                    Open →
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
