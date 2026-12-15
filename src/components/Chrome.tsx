import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { IconMoon, IconSun, IconPhotos, IconChannels, IconExplore, IconHeadset, IconHome, IconLibrary, IconPremium, IconSearch, IconTrending, IconUpload, Wordmark } from './Icons'

const items = [
  { label: 'Home', icon: IconHome, href: '#top' },
  { label: 'Explore', icon: IconExplore, href: '#worlds' },
  { label: 'Trending', icon: IconTrending, href: '#trending' },
  { label: 'Channels', icon: IconChannels, href: 'https://deovr.com/channel' },
  { label: 'Photos', icon: IconPhotos, href: 'https://deovr.com/photos' },
  { label: 'Premium', icon: IconPremium, href: 'https://deovr.com/videos/premium/trending?period=weekly' },
  { label: 'Library', icon: IconLibrary, href: '#library' },
]

/* Navigation as a floating ornament, the way visionOS hangs a tab bar beside a window.
   Icons only; the label slides out on hover or focus. */
export function Rail() {
  return (
    <nav className="rail" aria-label="Main">
      <ul>
        {items.map(({ label, icon: I, href }, i) => (
          <li key={label}>
            <a
              className={`rail__item ${i === 0 ? 'is-on' : ''}`}
              href={href}
              aria-current={i === 0 ? 'page' : undefined}
              {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              <I size={22} />
              <span className="rail__label">{label}</span>
            </a>
          </li>
        ))}
        <li className="rail__sep" aria-hidden />
        <li>
          <a className="rail__item rail__app" href="https://deovr.com/app" target="_blank" rel="noreferrer">
            <IconHeadset size={22} />
            <span className="rail__label">Get the app</span>
          </a>
        </li>
      </ul>
    </nav>
  )
}

export function TopBar() {
  const { headset, setHeadset, setPalette, mode, setMode } = useStore()
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const on = () => setSolid(scrollY > innerHeight * 0.55)
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  return (
    <header className={`topbar ${solid ? 'is-solid' : 'on-dark'}`}>
      <a className="topbar__logo" href="#top" aria-label="DeoVR home">
        <img src="media/deovr-mark.png" alt="" width={20} height={26} />
        <Wordmark height={19} />
      </a>
      <button className="search" onClick={() => setPalette(true)} aria-label="Search VR videos" aria-keyshortcuts={mac ? 'Meta+K' : 'Control+K'}>
        <IconSearch size={19} />
        <span className="search__ph">Search 50,000+ VR videos</span>
        <kbd className="mono">{mac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>
      <div className="topbar__end">
        <button className={`hsw ${headset ? 'is-on' : ''}`} role="switch" aria-checked={headset} onClick={() => setHeadset(!headset)}>
          <IconHeadset size={20} />
          <span className="hsw__label">Headset view</span>
          <span className="hsw__track" aria-hidden>
            <span />
          </span>
        </button>
        <a className="tbtn" href="https://creator.deovr.com/" target="_blank" rel="noreferrer">
          <IconUpload size={19} />
          <span>Upload</span>
        </a>
        <button
          className="tbtn tbtn--icon"
          role="switch"
          aria-checked={mode === 'light'}
          aria-label="Light mode"
          title={mode === 'light' ? 'Switch to dark' : 'Switch to light'}
          onClick={() => setMode(mode === 'light' ? 'dark' : 'light')}
        >
          {mode === 'light' ? <IconMoon size={19} /> : <IconSun size={19} />}
        </button>
        <button className="avatar" aria-label="Your account">
          M
        </button>
      </div>
    </header>
  )
}

export function MobileTabs() {
  const { setPalette } = useStore()
  return (
    <nav className="mtabs" aria-label="Main">
      <a href="#top" className="is-on" aria-current="page">
        <IconHome size={22} />
        Home
      </a>
      <a href="#worlds">
        <IconExplore size={22} />
        Explore
      </a>
      <button onClick={() => setPalette(true)}>
        <IconSearch size={22} />
        Search
      </button>
      <a href="#trending">
        <IconTrending size={22} />
        Trending
      </a>
      <a href="#library">
        <IconLibrary size={22} />
        Library
      </a>
    </nav>
  )
}

export function Toast() {
  const { toast } = useStore()
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      {toast && (
        <div className="toast" key={toast.id}>
          {toast.text}
        </div>
      )}
    </div>
  )
}
