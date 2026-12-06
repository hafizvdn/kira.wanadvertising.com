import { ChevronDown, Maximize2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { useI18n } from '@/lib/i18n-context'
import { cn } from '@/lib/utils'

/** Preview card: collapsible on mobile, tap-to-enlarge in a bottom drawer. */
export function PreviewCard({ title, children, large, footer }: { title: string; children: ReactNode; large?: ReactNode; footer?: ReactNode }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(true)
  const [big, setBig] = useState(false)
  return (
    <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 px-4 py-3 sm:px-5">
        <CardTitle className="flex items-center gap-2.5 text-[15px] font-semibold">
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-cream px-1.5 text-xs font-bold tabular-nums text-cream-foreground">
            03
          </span>
          <span>{title}</span>
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" className="h-9 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground" onClick={() => setBig(true)} aria-label={t.enlarge}>
            <Maximize2 className="size-3.5" />
            <span className="hidden sm:inline">{t.enlarge}</span>
          </Button>
          <Button variant="ghost" size="icon" className="size-9 lg:hidden" onClick={() => setOpen(!open)} aria-label={open ? 'Hide preview' : 'Show preview'}>
            <ChevronDown className={cn('size-5 transition-transform', !open && '-rotate-90')} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className={cn('p-3.5 sm:p-4', !open && 'hidden lg:block')}>
        <button
          type="button"
          className="group relative block w-full cursor-zoom-in rounded-xl border border-border/60 bg-muted/30 p-3 transition-colors hover:border-brand/50 sm:p-4"
          onClick={() => setBig(true)}
          aria-label="Enlarge preview"
        >
          {children}
        </button>
        {footer}
      </CardContent>
      <Drawer open={big} onOpenChange={setBig}>
        <DrawerContent className="max-h-[92vh]">
          <DrawerHeader><DrawerTitle>{title}</DrawerTitle></DrawerHeader>
          <div className="overflow-auto px-4 pb-8">{large ?? children}</div>
        </DrawerContent>
      </Drawer>
    </Card>
  )
}
