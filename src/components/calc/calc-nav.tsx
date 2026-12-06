import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CALCULATORS } from '@/lib/calculators'
import { useI18n } from '@/lib/i18n-context'
import { go, type Route } from '@/lib/router'
import { cn } from '@/lib/utils'

export function CalcNav({ current }: { current: Route }) {
  const { t } = useI18n()
  return (
    <div className="no-print -mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:shrink-0 lg:overflow-visible lg:px-0">
      <Tabs value={current} onValueChange={(v) => go(v as Route)}>
        <TabsList className="h-11 rounded-xl border border-border/80 bg-card p-1 shadow-2xs">
          {CALCULATORS.map((c) => (
            <TabsTrigger
              key={c.id}
              value={c.id}
              className={cn(
                'h-9 gap-1.5 rounded-lg px-3 text-xs font-medium sm:px-3.5 sm:text-sm data-[state=active]:font-semibold data-[state=active]:shadow-none dark:data-[state=active]:border-transparent',
                c.accent.tabActive,
              )}
            >
              <c.icon className="size-4" />{t[c.nameKey]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  )
}
