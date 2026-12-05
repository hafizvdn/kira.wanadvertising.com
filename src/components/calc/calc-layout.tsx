import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Route } from '@/lib/router'
import { cn } from '@/lib/utils'
import { CalcNav } from './calc-nav'

export function Section({ n, title, children, action }: { n: string; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 px-4 py-3.5 sm:px-5">
        <CardTitle className="flex items-center gap-2.5 text-[15px] font-semibold">
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-cream px-1.5 text-xs font-bold tabular-nums text-cream-foreground">
            {n}
          </span>
          <span>{title}</span>
        </CardTitle>
        {action}
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-x-3.5 gap-y-4 p-4 sm:p-5">{children}</CardContent>
    </Card>
  )
}

/**
 * Mobile: nav → title → sticky compact total → form → stats/preview, actions fixed at bottom.
 * Desktop (lg): title + nav bar on top; form on left, sticky summary + stats + preview rail on right.
 */
export function CalcLayout({ route, title, subtitle, form, total, visuals, actions, stickyRight = true }: {
  route: Route; title: string; subtitle: string; form: ReactNode; total: ReactNode; visuals: ReactNode; actions: ReactNode; stickyRight?: boolean
}) {
  return (
    <main className="mx-auto max-w-6xl px-4 pt-4 pb-32 sm:px-6 lg:pt-6 lg:pb-12">
      <div className="mb-4 flex flex-col gap-3 lg:mb-6 lg:flex-row-reverse lg:items-end lg:justify-between lg:border-b lg:border-border/60 lg:pb-5">
        <CalcNav current={route} />
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>
        </div>
      </div>

      <div className="sticky top-15 z-20 -mx-4 mb-4 bg-background/95 px-4 pt-1 pb-2.5 backdrop-blur-md sm:-mx-6 sm:px-6 lg:hidden">
        {total}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(370px,5fr)_7fr] lg:gap-7">
        <div className="grid gap-4">{form}</div>
        <div className={cn('grid min-w-0 gap-4', stickyRight && 'lg:sticky lg:top-20')}>
          <div className="hidden lg:block">{total}</div>
          {visuals}
        </div>
      </div>

      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-card/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md lg:hidden">
        {actions}
      </div>
    </main>
  )
}
