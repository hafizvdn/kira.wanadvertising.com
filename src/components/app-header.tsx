import { ArrowLeft, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePrices } from '@/lib/price-context'
import { go } from '@/lib/router'
import { cn } from '@/lib/utils'

function PriceStatus() {
  const { source, updatedAt, loading, refresh, error } = usePrices()
  const time = updatedAt ? new Date(updatedAt).toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' }) : null
  const label = source === 'sheet' ? `Prices ${time}` : source === 'cache' ? `Offline · ${time}` : 'Default prices'
  return (
    <div className="flex items-center gap-1">
      <span title={error} className={cn('hidden text-xs font-medium sm:inline', source !== 'sheet' && 'text-brand-ink')}>
        <span className={cn('mr-1.5 inline-block size-2 rounded-full', source === 'sheet' ? 'bg-emerald-600' : 'bg-amber-700')} />
        {label}
      </span>
      <Button variant="ghost" size="icon" className="size-11 hover:bg-black/5" onClick={() => void refresh()} aria-label="Refresh prices" title={error ?? 'Refresh prices'}>
        <RefreshCw className={cn('size-5', loading && 'animate-spin')} />
      </Button>
    </div>
  )
}

export function AppHeader({ back }: { back?: boolean }) {
  return (
    <header className="no-print sticky top-0 z-30 bg-brand shadow-[0_1px_0_#0000001a]">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-2 sm:px-4">
        {back && (
          <Button variant="ghost" size="icon" className="size-11 hover:bg-black/5" onClick={() => go('home')} aria-label="Home">
            <ArrowLeft className="size-5" />
          </Button>
        )}
        <a href="#/" className={cn('flex flex-col leading-none', !back && 'pl-2')}>
          <span className="text-lg font-extrabold tracking-tight sm:text-xl">WAN ADVERTISING</span>
          <span className="text-[10px] font-medium tracking-[0.25em] text-black/60">PRINT &amp; SIGNS</span>
        </a>
        <div className="ml-auto"><PriceStatus /></div>
      </div>
    </header>
  )
}
