import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { AppBreadcrumb } from '@/components/app-breadcrumb'
import { AppHeader } from '@/components/app-header'
import { PageSkeleton } from '@/components/page-skeleton'
import { StickyNote } from '@/components/sticky-note'
import { useI18n } from '@/lib/i18n-context'
import { PricesProvider } from '@/lib/price-context'
import { isCalcRoute, useLocation, type Route } from '@/lib/router'
import { clearStaff, loadStaffCred, loadStaffName, saveStaffCred, type StaffCred } from '@/lib/staff'
import { loadStickyNote, type StickyNoteState } from '@/lib/sticky-note'
import Home from '@/pages/home'
import StaffLogin from '@/pages/staff-login'

// shortcut: staff login off so anyone can open the calculators; without a token they get built-in prices, not the Sheet's. Set true to re-enable
const REQUIRE_STAFF_AUTH = false

const calcLoaders = {
  inkjet: () => import('@/pages/inkjet'),
  sticker: () => import('@/pages/sticker'),
  board: () => import('@/pages/board'),
  signboard: () => import('@/pages/signboard'),
  essentials: () => import('@/pages/essentials'),
}

const pages = {
  inkjet: lazy(calcLoaders.inkjet),
  sticker: lazy(calcLoaders.sticker),
  board: lazy(calcLoaders.board),
  signboard: lazy(calcLoaders.signboard),
  essentials: lazy(calcLoaders.essentials),
  quote: lazy(() => import('@/pages/quote')),
  admin: lazy(() => import('@/pages/admin')),
}

export default function App() {
  const { route, sub } = useLocation()
  // Tab switches between calculators swap in place; every other navigation slides in.
  const [shown, setShown] = useState<{ route: Route; slide: boolean }>({ route, slide: true })
  if (shown.route !== route) setShown({ route, slide: !(isCalcRoute(shown.route) && isCalcRoute(route)) })
  // Fetch the other calculators once idle, so a tab switch never flashes "Loading…".
  useEffect(() => {
    const id = setTimeout(() => Object.values(calcLoaders).forEach((load) => void load()), 1500)
    return () => clearTimeout(id)
  }, [])
  const { lang, t } = useI18n()
  const [cred, setCred] = useState<StaffCred | null>(loadStaffCred)
  const [loginMessage, setLoginMessage] = useState<string | null>(null)
  const [note, setNote] = useState<StickyNoteState>(loadStickyNote)
  const logout = useCallback((message: string | null = null) => {
    clearStaff()
    setLoginMessage(message)
    setCred(null)
  }, [])
  const onAuthFailed = useCallback((message: string) => logout(message), [logout])

  const toggleNote = () => {
    setNote((prev) => ({
      ...prev,
      hidden: !prev.hidden,
      minimized: prev.hidden ? false : prev.minimized,
    }))
  }

  if (REQUIRE_STAFF_AUTH && !cred) {
    return (
      <StaffLogin
        message={loginMessage}
        onSuccess={(c, name, expires) => { saveStaffCred(c, name, expires); setLoginMessage(null); setCred(c) }}
      />
    )
  }

  const Page = route === 'home' ? Home : pages[route]
  const staffName = cred ? loadStaffName() : ''
  return (
    <PricesProvider cred={cred} onAuthFailed={onAuthFailed}>
      <div className="flex min-h-dvh flex-col">
        <AppHeader
          back={route !== 'home'}
          activeRoute={route}
          noteOpen={!note.hidden}
          noteHasText={Boolean(note.text.trim())}
          onToggleNote={toggleNote}
        />
        <div className="flex-1">
          <AppBreadcrumb route={route} sub={sub} />
          <Suspense fallback={<PageSkeleton label={t.loading} />}>
            <div key={`${route}/${sub ?? ''}`} className={shown.slide ? 'page-enter' : undefined}>
              <Page />
            </div>
          </Suspense>
        </div>
        <footer className="no-print border-t border-border/60 py-5 pb-28 text-center text-xs text-muted-foreground lg:pb-6">
          <span className="whitespace-nowrap">WAN ADVERTISING © {new Date().getFullYear()} · {t.footerTag}</span>
          {/* Phone: version + Admin drop to their own line instead of wrapping mid-phrase. */}
          <br className="sm:hidden" />
          <span className="hidden sm:inline"> · </span>
          <span className="whitespace-nowrap">{__APP_VERSION__} · <a href="#/admin" className="underline-offset-4 hover:text-foreground hover:underline">{t.adminLink}</a></span>
          {cred && (
            <>
              <span> · {staffName ? (lang === 'ms' ? `Log masuk sebagai ${staffName} · ` : `Logged in as ${staffName} · `) : ''}</span>
              <button type="button" onClick={() => logout()} className="cursor-pointer underline-offset-4 hover:text-foreground hover:underline">
                {lang === 'ms' ? 'Log keluar' : 'Log out'}
              </button>
            </>
          )}
          <div className="mt-1.5 text-[11px]">
            {lang === 'ms' ? 'Dibuat oleh' : 'Made by'}{' '}
            <a href="https://hafizvdn.dev" target="_blank" rel="noopener noreferrer" className="font-semibold underline-offset-4 hover:text-foreground hover:underline">hafizvdn.dev</a>
          </div>
        </footer>
        <StickyNote note={note} onChange={setNote} cred={cred} />
      </div>
    </PricesProvider>
  )
}
