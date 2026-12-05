import { ChevronDown, Maximize2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'

/** Preview card: collapsible on mobile, tap-to-enlarge in a bottom drawer. */
export function PreviewCard({ title, children, large, footer }: { title: string; children: ReactNode; large?: ReactNode; footer?: ReactNode }) {
  const [open, setOpen] = useState(true)
  const [big, setBig] = useState(false)
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="flex flex-row items-center justify-between px-4 sm:px-5">
        <CardTitle className="text-base font-semibold"><span className="mr-2 text-brand-ink/70">03</span>{title}</CardTitle>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="size-10" onClick={() => setBig(true)} aria-label="Enlarge preview"><Maximize2 className="size-4" /></Button>
          <Button variant="ghost" size="icon" className="size-10 lg:hidden" onClick={() => setOpen(!open)} aria-label={open ? 'Hide preview' : 'Show preview'}>
            <ChevronDown className={cn('size-5 transition-transform', !open && '-rotate-90')} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className={cn('px-3 sm:px-5', !open && 'hidden lg:block')}>
        <button type="button" className="block w-full cursor-zoom-in" onClick={() => setBig(true)} aria-label="Enlarge preview">{children}</button>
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
