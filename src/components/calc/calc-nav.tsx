import { useLayoutEffect, useRef } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CALCULATORS } from '@/lib/calculators'
import { useI18n } from '@/lib/i18n-context'
import { go, type Route } from '@/lib/router'
import { cn } from '@/lib/utils'

// The row remounts with each page; remember where it was so it doesn't snap back to the start.
let lastScroll: number | null = null

export function CalcNav({ current }: { current: Route }) {
  const { t } = useI18n()
  const scroller = useRef<HTMLDivElement>(null)
  // Phone: the tab row scrolls sideways, so glide the current tab to the centre instead of leaving it cut off.
  useLayoutEffect(() => {
    const box = scroller.current
    const tab = box?.querySelector<HTMLElement>('[data-state=active]')
    if (!box || !tab) return
    const left = tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2
    if (lastScroll === null) box.scrollLeft = left
    else {
      box.scrollLeft = lastScroll
      box.scrollTo({ left, behavior: 'smooth' })
    }
    lastScroll = left
  }, [current])
  return (
    <div
      ref={scroller}
      // The edge fade hints that there are more tabs to scroll to; off on laptops where all tabs fit.
      className="no-print -mx-4 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,transparent,#000_12px,#000_calc(100%-28px),transparent)] [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:shrink-0 lg:overflow-visible lg:px-0 lg:[mask-image:none]"
    >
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
