import { cn } from '@/lib/utils'

const bar = 'rounded-lg bg-muted motion-safe:animate-pulse'

/** Grey placeholder block; pass size classes. */
export function Skel({ className }: { className?: string }) {
  return <div className={cn(bar, className)} />
}

/** Shown while a page's code loads (first visit or reload): same shape as a calculator page. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <main
      role="status"
      aria-busy="true"
      className="mx-auto max-w-6xl px-4 pt-4 pb-16 sm:px-6 lg:pt-6 xl:max-w-[1380px] xl:px-8 2xl:max-w-[1760px]"
    >
      <span className="sr-only">{label}</span>
      {/* tab row */}
      <div className="mb-4 flex gap-2 overflow-hidden">
        {['w-32', 'w-24', 'w-20', 'w-28', 'w-40'].map((w) => <Skel key={w} className={cn('h-11 shrink-0 rounded-xl', w)} />)}
      </div>
      {/* title */}
      <Skel className="h-8 w-48" />
      <Skel className="mt-2 h-4 w-72 max-w-full" />
      {/* total card */}
      <Skel className="mt-5 h-28 w-full rounded-2xl" />
      {/* form card */}
      <div className="mt-5 space-y-4 rounded-2xl border border-border/60 p-4">
        <Skel className="h-5 w-40" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <Skel className="h-3 w-24" />
            <Skel className="h-11 w-full" />
          </div>
        ))}
      </div>
    </main>
  )
}
