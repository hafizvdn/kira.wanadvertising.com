import { useEffect, useState } from 'react'

export type Route = 'home' | 'banner' | 'sticker' | 'board' | 'signboard' | 'quote' | 'admin'
const ROUTES: Route[] = ['home', 'banner', 'sticker', 'board', 'signboard', 'quote', 'admin']

const read = (): Route => {
  const r = window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] as Route
  return ROUTES.includes(r) ? r : 'home'
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(read)
  useEffect(() => {
    const on = () => { setRoute(read()); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const go = (r: Route) => { window.location.hash = r === 'home' ? '/' : '/' + r }
