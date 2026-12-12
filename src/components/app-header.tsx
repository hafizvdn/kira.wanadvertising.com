import { ArrowLeft, Lock, Moon, RefreshCw, StickyNote, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { useI18n } from '@/lib/i18n-context'
import { usePrices } from '@/lib/price-context'
import { go, type Route } from '@/lib/router'
import type { ThemePreference } from '@/lib/theme'
import { useTheme } from '@/lib/theme-context'
import { cn } from '@/lib/utils'

function PriceStatus() {
  const { source, updatedAt, loading, refresh, error } = usePrices()
  const { t } = useI18n()
  const time = updatedAt ? new Date(updatedAt).toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' }) : null
  const label = source === 'sheet'
    ? `${t.pricesLive} ${time}`
    : source === 'cache'
      ? `${t.pricesOffline} · ${time}`
      : t.pricesDefault
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => void refresh()}
        title={error ?? t.refreshPrices}
        aria-label={t.refreshPrices}
        className={cn(
          'inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-black/10 bg-black/5 px-2.5 text-xs font-medium transition-colors hover:bg-black/10 sm:h-10 sm:px-3 dark:border-border dark:bg-muted/70 dark:hover:bg-muted',
          source !== 'sheet' && 'text-brand-ink dark:text-amber-300',
        )}
      >
        <span className={cn('inline-block size-2 shrink-0 rounded-full', source === 'sheet' ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-amber-700 dark:bg-amber-400')} />
        <span className="hidden md:inline">{label}</span>
        <RefreshCw className={cn('size-3.5 opacity-80', loading && 'animate-spin')} />
      </button>
    </div>
  )
}

function LangToggle() {
  const { lang, setLang } = useI18n()
  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex h-9 items-center rounded-full border border-black/15 bg-black/8 p-0.5 text-[11px] font-bold sm:h-10 sm:text-xs dark:border-border dark:bg-muted/70"
    >
      <button
        type="button"
        onClick={() => setLang('ms')}
        aria-pressed={lang === 'ms'}
        className={cn(
          'h-8 cursor-pointer rounded-full px-2 transition-all sm:h-9 sm:px-2.5',
          lang === 'ms'
            ? 'bg-brand-foreground text-brand shadow-2xs dark:bg-brand dark:text-brand-foreground'
            : 'text-black/65 hover:text-black dark:text-muted-foreground dark:hover:text-foreground',
        )}
      >
        BM
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={cn(
          'h-8 cursor-pointer rounded-full px-2 transition-all sm:h-9 sm:px-2.5',
          lang === 'en'
            ? 'bg-brand-foreground text-brand shadow-2xs dark:bg-brand dark:text-brand-foreground'
            : 'text-black/65 hover:text-black dark:text-muted-foreground dark:hover:text-foreground',
        )}
      >
        EN
      </button>
    </div>
  )
}

/** Theme dropdown: Auto follows Malaysia time (dark 7 pm – 7 am), or pick Light / Dark. */
function ThemeToggle() {
  const { preference, theme, setTheme } = useTheme()
  const { lang } = useI18n()
  const isDark = theme === 'dark'
  const options: Record<ThemePreference, string> = lang === 'ms'
    ? { auto: 'Auto (Waktu Malaysia)', light: 'Cerah', dark: 'Gelap', sand: 'Pasir', ivory: 'Gading', midnight: 'Tengah malam', contrast: 'Kontras tinggi' }
    : { auto: 'Auto (Malaysia time)', light: 'Light', dark: 'Dark', sand: 'Warm sand', ivory: 'Ivory & clay', midnight: 'Midnight blue', contrast: 'High contrast' }
  return (
    <Select value={preference} onValueChange={(v) => setTheme(v as ThemePreference)}>
      <SelectTrigger
        aria-label={`Theme: ${options[preference]}`}
        title={`Theme: ${options[preference]}`}
        className="size-9 justify-center rounded-full border-0 bg-transparent p-0 shadow-none hover:bg-black/10 sm:size-10 dark:bg-transparent dark:hover:bg-white/10 [&>svg:last-child]:hidden"
      >
        {isDark ? <Moon className="size-[18px] text-brand" /> : <Sun className="size-[18px]" />}
      </SelectTrigger>
      <SelectContent position="popper" align="end">
        {(Object.keys(options) as ThemePreference[]).map((k) => (
          <SelectItem key={k} value={k} className="py-2.5">{options[k]}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function AppHeader({
  back,
  activeRoute,
  noteOpen,
  noteHasText,
  onToggleNote,
}: {
  back?: boolean
  activeRoute?: Route
  noteOpen?: boolean
  noteHasText?: boolean
  onToggleNote?: () => void
}) {
  const { t } = useI18n()
  return (
    <header className="no-print sticky top-0 z-30 border-b border-black/10 bg-brand text-brand-foreground [view-transition-name:app-header] dark:border-border dark:bg-card/90 dark:text-foreground dark:backdrop-blur-md">
      <div className="mx-auto flex h-15 max-w-6xl items-center gap-2 px-3 sm:px-6 xl:max-w-[1380px] xl:px-8 2xl:max-w-[1760px]">
        {back && (
          <Button
            variant="ghost"
            size="icon"
            className="size-9 rounded-full hover:bg-black/10 sm:size-10 dark:hover:bg-white/10"
            onClick={() => go('home')}
            aria-label={t.backHome}
          >
            <ArrowLeft className="size-5" />
          </Button>
        )}
        <a href="#/" className="flex min-w-0 items-center gap-2.5">
          <img
            src="/favicon.svg"
            alt=""
            className="size-8 shrink-0 rounded-lg ring-1 ring-black/15 dark:ring-white/10"
          />
          <span className="hidden min-w-0 flex-col leading-none sm:flex">
            <span className="truncate text-sm font-extrabold tracking-tight sm:text-lg dark:text-brand">WAN ADVERTISING</span>
            <span className="mt-0.5 text-[10px] font-medium tracking-[0.24em] text-black/60 dark:text-muted-foreground">PRINT &amp; SIGNS</span>
          </span>
        </a>
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          {onToggleNote && (
            <button
              type="button"
              onClick={onToggleNote}
              aria-pressed={noteOpen}
              aria-label={t.noteTitle}
              title={t.noteTitle}
              className={cn(
                'relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-black/12 px-2.5 text-xs font-semibold transition-colors sm:h-10 sm:px-3 dark:border-border',
                noteOpen
                  ? 'bg-brand-foreground text-brand dark:bg-brand dark:text-brand-foreground'
                  : 'bg-black/5 hover:bg-black/10 dark:bg-muted/70 dark:hover:bg-muted',
              )}
            >
              <StickyNote className="size-4" />
              <span className="hidden sm:inline">{t.noteBtn}</span>
              {noteHasText && (
                <span className="size-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
              )}
            </button>
          )}
          <LangToggle />
          <PriceStatus />
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              'size-9 rounded-full hover:bg-black/10 sm:size-10 dark:hover:bg-white/10',
              activeRoute === 'admin' && 'bg-black/10 dark:bg-white/10 dark:text-brand',
            )}
            onClick={() => go('admin')}
            aria-label={t.adminTitle}
            title={t.adminTitle}
          >
            <Lock className="size-[18px]" />
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
