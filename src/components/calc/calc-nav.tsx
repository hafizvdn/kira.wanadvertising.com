import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CALCULATORS } from '@/lib/calculators'
import { go, type Route } from '@/lib/router'

export function CalcNav({ current }: { current: Route }) {
  return (
    <div className="no-print -mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:shrink-0 lg:overflow-visible lg:px-0">
      <Tabs value={current} onValueChange={(v) => go(v as Route)}>
        <TabsList className="h-11 rounded-xl border border-border/80 bg-card p-1 shadow-2xs">
          {CALCULATORS.map((c) => (
            <TabsTrigger
              key={c.id}
              value={c.id}
              className="h-9 gap-1.5 rounded-lg px-3.5 text-sm font-medium data-[state=active]:bg-brand data-[state=active]:font-semibold data-[state=active]:text-brand-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-brand dark:data-[state=active]:text-brand-foreground"
            >
              <c.icon className="size-4" />{c.name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  )
}
