import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

export type Route = 'home' | 'inkjet' | 'sticker' | 'board' | 'signboard' | 'essentials' | 'quote' | 'admin'
const ROUTES: Route[] = ['home', 'inkjet', 'sticker', 'board', 'signboard', 'essentials', 'quote', 'admin']

export interface LocationState {
  route: Route
  sub: string | null
}

export function parseHash(hash: string): LocationState {
  const clean = hash.replace(/^#\/?/, '').split('?')[0] ?? ''
  const parts = clean.split('/').filter(Boolean)
  const rawFirst = parts[0]
  const normalized = rawFirst === 'banner' ? 'inkjet' : rawFirst
  const first = normalized as Route | undefined
  const route: Route = first && ROUTES.includes(first) ? first : 'home'
  return { route, sub: parts[1] ?? null }
}

const read = (): LocationState => parseHash(window.location.hash)

type DocWithViewTransition = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void> }
}

export function useLocation(): LocationState {
  const [loc, setLoc] = useState<LocationState>(read)
  useEffect(() => {
    const on = () => {
      const next = read()
      const doc = document as DocWithViewTransition
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (!reduced && typeof doc.startViewTransition === 'function') {
        doc.startViewTransition(() => {
          flushSync(() => setLoc(next))
          window.scrollTo({ top: 0 })
        })
      } else {
        setLoc(next)
        window.scrollTo({ top: 0 })
      }
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return loc
}

export function useRoute(): Route {
  return useLocation().route
}

export const go = (r: Route, sub?: string | null) => {
  if (r === 'home') window.location.hash = '/'
  else window.location.hash = sub ? `/${r}/${sub}` : `/${r}`
}
