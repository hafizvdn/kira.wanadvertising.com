import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CALCULATORS } from '@/lib/calculators'
import { go, type Route } from '@/lib/router'

export function CalcNav({ current }: { current: Route }) {
  return (
    <div className="no-print -mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <Tabs value={current} onValueChange={(v) => go(v as Route)}>
        <TabsList className="h-11 bg-white p-1 shadow-xs ring-1 ring-border">
          {CALCULATORS.map((c) => (
            <TabsTrigger key={c.id} value={c.id} className="h-9 gap-1.5 px-3 text-sm data-[state=active]:bg-brand data-[state=active]:shadow-none">
              <c.icon className="size-4" />{c.name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  )
}
