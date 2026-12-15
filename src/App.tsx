import { useEffect, useState } from 'react'
import Hero from './components/Hero'
import Discovery from './components/Discovery'
import QuickView from './components/QuickView'
import Palette from './components/Palette'
import { MobileTabs, Rail, Toast, TopBar } from './components/Chrome'
import { Footer } from './components/Footer'
import { useStore } from './lib/store'
import { readRoute, useRoute } from './lib/route'
import Channels from './pages/Channels'
import Photos from './pages/Photos'
import Premium from './pages/Premium'
import Explore from './pages/Explore'
import Trending from './pages/Trending'
import Library from './pages/Library'
import GetApp from './pages/GetApp'

function seenIntro() {
  try {
    // the intro plays on every full load of the home page; ?nointro skips it for QA
    return new URLSearchParams(location.search).has('nointro') || readRoute() !== 'home'
  } catch {
    return false
  }
}

export default function App() {
  const { reducedMotion } = useStore()
  const [skip] = useState(() => seenIntro() || reducedMotion)
  const [phase, setPhase] = useState<'intro' | 'live'>(skip ? 'live' : 'intro')
  const route = useRoute()
  // warm the small globe map so Explore draws its planet right away
  useEffect(() => {
    const warm = () => {
      const i = new Image()
      i.src = 'media/globe/day-s.jpg'
    }
    const ric = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback
    const t = setTimeout(() => (ric ? ric(warm) : warm()), 4000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.phase = route === 'home' ? phase : 'live'
    document.documentElement.dataset.route = route
    // pages other than home have no hero to wait for
    if (route !== 'home') (window as unknown as { __boot?: { done: () => void } }).__boot?.done()
  }, [phase, route])

  return (
    <>
      <a className="skip" href="#discovery">
        Skip to videos
      </a>
      <Rail route={route} />
      <TopBar route={route} />
      {route === 'home' ? (
        <main id="top">
          <Hero skipIntro={skip || phase === 'live'} onPhase={setPhase} />
          <Discovery />
          <Footer />
        </main>
      ) : (
        <main id="top" className={`page page--${route}`} key={route}>
          {route === 'explore' && <Explore />}
          {route === 'trending' && <Trending />}
          {route === 'library' && <Library />}
          {route === 'app' && <GetApp />}
          {route === 'channels' && <Channels />}
          {route === 'photos' && <Photos />}
          {route === 'premium' && <Premium />}
          <Footer />
        </main>
      )}
      <MobileTabs route={route} />
      <QuickView />
      <Palette />
      <Toast />
    </>
  )
}
