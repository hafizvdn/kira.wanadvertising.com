import { ArrowLeft, Lock, Moon, RefreshCw, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePrices } from '@/lib/price-context'
import { go, type Route } from '@/lib/router'
import { useTheme } from '@/lib/theme-context'
import { cn } from '@/lib/utils'

function PriceStatus() {
  const { source, updatedAt, loading, refresh, error } = usePrices()
  const time = updatedAt ? new Date(updatedAt).toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' }) : null
  const label = source === 'sheet' ? `Prices ${time}` : source === 'cache' ? `Offline · ${time}` : 'Default prices'
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => void refresh()}
        title={error ?? 'Click to refresh prices'}
        aria-label="Refresh prices"
        className={cn(
          'inline-flex h-10 items-center gap-2 rounded-full border border-black/10 bg-black/5 px-3 text-xs font-medium transition-colors hover:bg-black/10 dark:border-border dark:bg-muted/70 dark:hover:bg-muted',
          source !== 'sheet' && 'text-brand-ink dark:text-amber-300',
        )}
      >
        <span className={cn('inline-block size-2 shrink-0 rounded-full', source === 'sheet' ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-amber-700 dark:bg-amber-400')} />
        <span className="hidden sm:inline">{label}</span>
        <RefreshCw className={cn('size-3.5 opacity-80', loading && 'animate-spin')} />
      </button>
    </div>
  )
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme'
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-10 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
    >
      {isDark ? <Sun className="size-[18px] text-brand" /> : <Moon className="size-[18px]" />}
    </Button>
  )
}

export function AppHeader({ back, activeRoute }: { back?: boolean; activeRoute?: Route }) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-black/10 bg-brand text-brand-foreground dark:border-border dark:bg-card/90 dark:text-foreground dark:backdrop-blur-md">
      <div className="mx-auto flex h-15 max-w-6xl items-center gap-2 px-3 sm:px-6">
        {back && (
          <Button
            variant="ghost"
            size="icon"
            className="size-10 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            onClick={() => go('home')}
            aria-label="Home"
          >
            <ArrowLeft className="size-5" />
          </Button>
        )}
        <a href="#/" className="flex items-center gap-2.5">
          <span className="hidden size-8 place-items-center rounded-lg bg-brand-foreground text-xs font-extrabold tracking-tight text-brand sm:grid dark:bg-brand dark:text-brand-foreground">
            WA
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight sm:text-lg dark:text-brand">WAN ADVERTISING</span>
            <span className="mt-0.5 text-[10px] font-medium tracking-[0.24em] text-black/60 dark:text-muted-foreground">PRINT &amp; SIGNS</span>
          </span>
        </a>
        <div className="ml-auto flex items-center gap-1.5">
          <PriceStatus />
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              'size-10 rounded-full hover:bg-black/10 dark:hover:bg-white/10',
              activeRoute === 'admin' && 'bg-black/10 dark:bg-white/10 dark:text-brand',
            )}
            onClick={() => go('admin')}
            aria-label="Admin price settings"
            title="Admin price settings"
          >
            <Lock className="size-[18px]" />
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
