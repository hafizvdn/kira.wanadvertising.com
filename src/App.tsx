import { lazy, Suspense } from 'react'
import { AppHeader } from '@/components/app-header'
import { PricesProvider } from '@/lib/price-context'
import { useRoute } from '@/lib/router'
import Home from '@/pages/home'

const pages = {
  banner: lazy(() => import('@/pages/banner')),
  sticker: lazy(() => import('@/pages/sticker')),
  board: lazy(() => import('@/pages/board')),
  signboard: lazy(() => import('@/pages/signboard')),
  quote: lazy(() => import('@/pages/quote')),
}

export default function App() {
  const route = useRoute()
  const Page = route === 'home' ? Home : pages[route]
  return (
    <PricesProvider>
      <AppHeader back={route !== 'home'} />
      <Suspense fallback={<div className="p-10 text-center text-muted-foreground">Loading…</div>}>
        <Page key={route} />
      </Suspense>
      <footer className="no-print pb-28 text-center text-xs text-muted-foreground lg:pb-8">WAN ADVERTISING © {new Date().getFullYear()}</footer>
    </PricesProvider>
  )
}
