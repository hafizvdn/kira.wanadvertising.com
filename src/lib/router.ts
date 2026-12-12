import { startTransition, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

export type Route = 'home' | 'inkjet' | 'sticker' | 'board' | 'signboard' | 'essentials' | 'quote' | 'admin'
const ROUTES: Route[] = ['home', 'inkjet', 'sticker', 'board', 'signboard', 'essentials', 'quote', 'admin']

const CALC_ROUTES: Route[] = ['inkjet', 'sticker', 'board', 'signboard', 'essentials']
/** Switching between these is a tab change: swap content in place, no page slide/fade. */
export const isCalcRoute = (r: Route) => CALC_ROUTES.includes(r)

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
  const current = useRef(loc)
  useEffect(() => {
    const on = () => {
      const next = read()
      const tabSwitch = isCalcRoute(current.current.route) && isCalcRoute(next.route)
      current.current = next
      const doc = document as DocWithViewTransition
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (!reduced && !tabSwitch && typeof doc.startViewTransition === 'function') {
        doc.startViewTransition(() => {
          flushSync(() => setLoc(next))
          window.scrollTo({ top: 0 })
        })
      } else {
        // A transition keeps the current calculator on screen until the next one has loaded (no "Loading…" flash).
        startTransition(() => setLoc(next))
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
