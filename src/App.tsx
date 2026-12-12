import { lazy, Suspense, useCallback, useState } from 'react'
import { AppBreadcrumb } from '@/components/app-breadcrumb'
import { AppHeader } from '@/components/app-header'
import { StickyNote } from '@/components/sticky-note'
import { useI18n } from '@/lib/i18n-context'
import { PricesProvider } from '@/lib/price-context'
import { useLocation } from '@/lib/router'
import { clearStaff, loadStaffCred, loadStaffName, saveStaffCred, type StaffCred } from '@/lib/staff'
import { loadStickyNote, type StickyNoteState } from '@/lib/sticky-note'
import Home from '@/pages/home'
import StaffLogin from '@/pages/staff-login'

// shortcut: staff login temporarily bypassed so anyone can open the calculators; set true to re-enable
const REQUIRE_STAFF_AUTH = false

const pages = {
  inkjet: lazy(() => import('@/pages/inkjet')),
  sticker: lazy(() => import('@/pages/sticker')),
  board: lazy(() => import('@/pages/board')),
  signboard: lazy(() => import('@/pages/signboard')),
  essentials: lazy(() => import('@/pages/essentials')),
  quote: lazy(() => import('@/pages/quote')),
  admin: lazy(() => import('@/pages/admin')),
}

export default function App() {
  const { route, sub } = useLocation()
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
          <Suspense fallback={<div className="p-10 text-center text-muted-foreground">{t.loading}</div>}>
            <div key={`${route}/${sub ?? ''}`} className="page-enter">
              <Page />
            </div>
          </Suspense>
        </div>
        <footer className="no-print border-t border-border/60 py-5 pb-28 text-center text-xs text-muted-foreground lg:pb-6">
          <span>WAN ADVERTISING © {new Date().getFullYear()} · {t.footerTag} · {__APP_VERSION__} · </span>
          <a href="#/admin" className="underline-offset-4 hover:text-foreground hover:underline">{t.adminLink}</a>
          {cred && (
            <>
              <span> · {staffName ? (lang === 'ms' ? `Log masuk sebagai ${staffName} · ` : `Logged in as ${staffName} · `) : ''}</span>
              <button type="button" onClick={() => logout()} className="cursor-pointer underline-offset-4 hover:text-foreground hover:underline">
                {lang === 'ms' ? 'Log keluar' : 'Log out'}
              </button>
            </>
          )}
        </footer>
        <StickyNote note={note} onChange={setNote} cred={cred} />
      </div>
    </PricesProvider>
  )
}
