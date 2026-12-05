import { lazy, Suspense, useCallback, useState } from 'react'
import { AppHeader } from '@/components/app-header'
import { PricesProvider } from '@/lib/price-context'
import { useRoute } from '@/lib/router'
import { clearStaff, loadStaffCred, loadStaffName, saveStaffCred, type StaffCred } from '@/lib/staff'
import Home from '@/pages/home'
import StaffLogin from '@/pages/staff-login'

const pages = {
  banner: lazy(() => import('@/pages/banner')),
  sticker: lazy(() => import('@/pages/sticker')),
  board: lazy(() => import('@/pages/board')),
  signboard: lazy(() => import('@/pages/signboard')),
  quote: lazy(() => import('@/pages/quote')),
  admin: lazy(() => import('@/pages/admin')),
}

export default function App() {
  const route = useRoute()
  const [cred, setCred] = useState<StaffCred | null>(loadStaffCred)
  const [loginMessage, setLoginMessage] = useState<string | null>(null)
  const logout = useCallback((message: string | null = null) => {
    clearStaff()
    setLoginMessage(message)
    setCred(null)
  }, [])
  const onAuthFailed = useCallback((message: string) => logout(message), [logout])

  if (!cred) {
    return (
      <StaffLogin
        message={loginMessage}
        onSuccess={(c, name, expires) => { saveStaffCred(c, name, expires); setLoginMessage(null); setCred(c) }}
      />
    )
  }

  const Page = route === 'home' ? Home : pages[route]
  return (
    <PricesProvider cred={cred} onAuthFailed={onAuthFailed}>
      <div className="flex min-h-dvh flex-col">
        <AppHeader back={route !== 'home'} activeRoute={route} />
        <div className="flex-1">
          <Suspense fallback={<div className="p-10 text-center text-muted-foreground">Loading…</div>}>
            <Page key={route} />
          </Suspense>
        </div>
        <footer className="no-print border-t border-border/60 py-5 pb-28 text-center text-xs text-muted-foreground lg:pb-6">
          <span>WAN ADVERTISING © {new Date().getFullYear()} · Internal Quotation Tool · </span>
          <a href="#/admin" className="underline-offset-4 hover:text-foreground hover:underline">Admin</a>
          <span> · {loadStaffName() ? `Logged in as ${loadStaffName()} · ` : ''}</span>
          <button type="button" onClick={() => logout()} className="underline-offset-4 hover:text-foreground hover:underline">Log out</button>
        </footer>
      </div>
    </PricesProvider>
  )
}
