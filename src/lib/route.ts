import { useEffect, useState } from 'react'

/* Hash routes: #/explore, #/trending, #/channels, #/photos, #/premium, #/library are pages; any other hash is an anchor on the home page. */
export type Route = 'home' | 'explore' | 'trending' | 'channels' | 'photos' | 'premium' | 'library' | 'app'
const PAGES: Route[] = ['explore', 'trending', 'channels', 'photos', 'premium', 'library', 'app']

export function readRoute(): Route {
  const m = location.hash.match(/^#\/(\w+)/)
  return m && (PAGES as string[]).includes(m[1]) ? (m[1] as Route) : 'home'
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(readRoute)
  useEffect(() => {
    const on = () => {
      const next = readRoute()
      setRoute((prev) => {
        if (prev !== next) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
        return next
      })
      // an anchor on home (#worlds, #trending) is scrolled to once home has rendered
      if (next === 'home' && location.hash.length > 1 && !location.hash.startsWith('#/')) {
        const id = location.hash.slice(1)
        requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })))
      }
    }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return route
}
