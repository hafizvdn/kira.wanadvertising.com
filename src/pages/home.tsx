import { ArrowRight } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { CALCULATORS } from '@/lib/calculators'
import { usePrices } from '@/lib/price-context'

export default function Home() {
  const { prices } = usePrices()
  return (
    <main className="mx-auto max-w-3xl px-4 pt-6 pb-12 sm:pt-10">
      <h1 className="text-center text-2xl font-extrabold tracking-tight sm:text-3xl">PRICE CALCULATOR</h1>
      <p className="mt-1 mb-6 text-center text-sm text-muted-foreground">Pick a product to start a quotation</p>
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4">
        {CALCULATORS.map((c) => {
          const from = prices[c.rateKey]
          return (
            <a key={c.id} href={'#/' + c.id} className="group rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
              <Card className="h-full gap-0 overflow-hidden py-0 transition group-hover:-translate-y-0.5 group-hover:shadow-md group-active:translate-y-0">
                <div className="flex flex-1 flex-col items-center px-3 pt-6 pb-4 text-center">
                  <div className="grid size-14 place-items-center rounded-2xl bg-cream text-brand-ink ring-1 ring-brand/40">
                    <c.icon className="size-7" strokeWidth={1.6} />
                  </div>
                  <h2 className="mt-3 text-lg font-bold tracking-wide">{c.name.toUpperCase()}</h2>
                  <p className="text-xs text-muted-foreground">{c.desc}</p>
                  <p className="mt-2 text-xs font-semibold text-brand-ink">{from != null ? `from RM ${from.toFixed(2)}/sqft` : ' '}</p>
                </div>
                <div className="flex h-12 items-center justify-center gap-2 bg-brand text-xs font-bold tracking-wider group-hover:bg-[#f3c200]">
                  OPEN <ArrowRight className="size-4" />
                </div>
              </Card>
            </a>
          )
        })}
      </div>
    </main>
  )
}
