import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Route } from '@/lib/router'
import { CalcNav } from './calc-nav'

export function Section({ n, title, children, action }: { n: string; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Card className="gap-4 py-5">
      <CardHeader className="flex flex-row items-center justify-between px-4 sm:px-5">
        <CardTitle className="text-base font-semibold"><span className="mr-2 text-brand-ink/70">{n}</span>{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-x-3 gap-y-4 px-4 sm:px-5">{children}</CardContent>
    </Card>
  )
}

/**
 * Mobile: nav → sticky total → form → preview/stats, actions fixed at bottom.
 * Desktop (lg): form on the left; total + preview on the right.
 */
export function CalcLayout({ route, title, subtitle, form, total, visuals, actions }: {
  route: Route; title: string; subtitle: string; form: ReactNode; total: ReactNode; visuals: ReactNode; actions: ReactNode
}) {
  return (
    <main className="mx-auto max-w-6xl px-4 pt-3 pb-32 lg:pb-12">
      <CalcNav current={route} />
      <div className="mt-4 mb-3 sm:mt-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(340px,5fr)_7fr] lg:gap-6">
        <div className="sticky top-14 z-20 -mx-4 bg-background/95 px-4 pt-1 pb-2 backdrop-blur lg:static lg:col-start-2 lg:row-start-1 lg:m-0 lg:bg-transparent lg:p-0">
          {total}
        </div>
        <div className="grid gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">{form}</div>
        <div className="grid min-w-0 gap-4 lg:col-start-2 lg:row-start-2">{visuals}</div>
      </div>
      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        {actions}
      </div>
    </main>
  )
}
