import { ArrowUpRight } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { CALCULATORS } from '@/lib/calculators'
import { useI18n } from '@/lib/i18n-context'
import { usePrices } from '@/lib/price-context'
import { ESSENTIAL_PRODUCTS } from '@/lib/pricing/essentials'
import { LIVE_INKJET_CATEGORIES, resolveInkjetConfig } from '@/lib/pricing/inkjet'
import { cn } from '@/lib/utils'

export default function Home() {
  const { prices } = usePrices()
  const { lang, t } = useI18n()
  const inkjetFrom = resolveInkjetConfig(prices).base['Solvent Ink 720 Dpi'][1]

  return (
    <main className="mx-auto max-w-5xl px-4 pt-8 pb-16 sm:px-6 sm:pt-14 2xl:max-w-[1520px] 2xl:px-8">
      <div className="mb-8 text-center sm:mb-10">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase shadow-2xs">
          <span className="size-1.5 rounded-full bg-brand" />
          {t.workspaceBadge}
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.homeTitle}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
          {t.homeSub}
        </p>
      </div>

      <div className="stagger-cards grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-6">
        {CALCULATORS.map((c) => {
          const from = prices[c.rateKey]
          const isInkjet = c.id === 'inkjet'
          const isEssentials = c.id === 'essentials'
          return (
            <a
              key={c.id}
              href={'#/' + c.id}
              className={cn(
                'group rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
                isInkjet && 'sm:col-span-2 lg:col-span-3 lg:order-1',
                isEssentials && 'lg:col-span-3 lg:order-2',
                !isInkjet && !isEssentials && 'lg:col-span-2 lg:order-3',
              )}
            >
              <Card className={cn(
                'relative h-full gap-0 overflow-hidden border border-border/80 bg-card p-0 shadow-2xs ring-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md group-active:translate-y-0',
                isInkjet && 'border-sky-500/40 dark:border-sky-400/35',
                isEssentials && 'border-violet-500/40 dark:border-violet-400/35',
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
                      {isInkjet && (
                        <span className="rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">
                          {t.tenCategoriesBadge}
                        </span>
                      )}
                      {isEssentials && (
                        <span className="rounded-full bg-violet-500/12 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-violet-400/15 dark:text-violet-300">
                          {t.sixProductsBadge}
                        </span>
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
                    <h2 className="text-lg font-bold tracking-tight sm:text-xl">{t[c.nameKey]}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{t[c.descKey]}</p>
                    {isInkjet && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {LIVE_INKJET_CATEGORIES.map((cat) => (
                          <span
                            key={cat.slug}
                            className="rounded-md bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-400/15 dark:text-sky-300"
                          >
                            {cat.name}
                          </span>
                        ))}
                        <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          +4 {lang === 'ms' ? 'akan datang' : 'soon'}
                        </span>
                      </div>
                    )}
                    {isEssentials && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {ESSENTIAL_PRODUCTS.map((p) => (
                          <span
                            key={p.id}
                            className="rounded-md bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-400/15 dark:text-violet-300"
                          >
                            {p.shortName[lang]}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border/60 bg-muted/35 px-5 py-3 text-xs sm:px-6">
                  <span className={cn('font-semibold', c.accent.rate)}>
                    {isInkjet
                      ? `${t.fromLabel} ${inkjetFrom.toFixed(2)} / ${lang === 'ms' ? 'kps' : 'sqft'}`
                      : isEssentials
                        ? t.sixProductsBadge
                        : from != null
                          ? `${t.fromLabel} ${from.toFixed(2)} / ${lang === 'ms' ? 'kps' : 'sqft'}`
                          : t.customRate}
                  </span>
                  <span className="font-semibold text-muted-foreground transition-colors group-hover:text-foreground">
                    {isInkjet ? t.chooseCategoryCta : isEssentials ? t.chooseProductCta : t.openCta}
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
