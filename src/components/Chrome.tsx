import { useEffect, useRef, useState } from 'react'
import type { Route } from '../lib/route'
import { useStore } from '../lib/store'
import { IconBookmark, IconMoon, IconSun, IconPhotos, IconChannels, IconExplore, IconHeadset, IconHome, IconLibrary, IconPremium, IconSearch, IconTrending, IconUpload, Wordmark } from './Icons'

const items: { label: string; icon: typeof IconHome; href: string; route: Route | null }[] = [
  { label: 'Home', icon: IconHome, href: '#/', route: 'home' },
  { label: 'Explore', icon: IconExplore, href: '#/explore', route: 'explore' },
  { label: 'Trending', icon: IconTrending, href: '#/trending', route: 'trending' },
  { label: 'Channels', icon: IconChannels, href: '#/channels', route: 'channels' },
  { label: 'Photos', icon: IconPhotos, href: '#/photos', route: 'photos' },
  { label: 'Premium', icon: IconPremium, href: '#/premium', route: 'premium' },
  { label: 'Library', icon: IconLibrary, href: '#/library', route: 'library' },
]

/* Navigation as a floating ornament, the way visionOS hangs a tab bar beside a window.
   Icons only; the label slides out on hover or focus. */
export function Rail({ route }: { route: Route }) {
  return (
    <nav className="rail" aria-label="Main">
      <ul>
        {items.map(({ label, icon: I, href, route: r }) => (
          <li key={label}>
            <a className={`rail__item ${r === route ? 'is-on' : ''}`} href={href} aria-current={r === route ? 'page' : undefined}>
              <I size={22} />
              <span className="rail__label">{label}</span>
            </a>
          </li>
        ))}
        <li className="rail__sep" aria-hidden />
        <li>
          <a className={`rail__item rail__app ${route === 'app' ? 'is-on' : ''}`} href="#/app" aria-current={route === 'app' ? 'page' : undefined}>
            <IconHeadset size={22} />
            <span className="rail__label">Get the app</span>
          </a>
        </li>
      </ul>
    </nav>
  )
}

export function TopBar({ route }: { route: Route }) {
  const { headset, setHeadset, setPalette, mode, setMode } = useStore()
  const [scrolled, setSolid] = useState(false)
  const solid = scrolled || (route !== 'home' && route !== 'app')
  useEffect(() => {
    const on = () => setSolid(scrollY > innerHeight * 0.55)
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  return (
    <header className={`topbar ${solid ? 'is-solid' : 'on-dark'}`}>
      <a className="topbar__logo" href="#/" aria-label="DeoVR home">
        <img src="media/deovr-mark.png" alt="" width={20} height={26} />
        <Wordmark height={19} />
      </a>
      <button className="search" onClick={() => setPalette(true)} aria-label="Search VR videos" aria-keyshortcuts={mac ? 'Meta+K' : 'Control+K'}>
        <IconSearch size={19} />
        <span className="search__ph">Search 55,000+ VR videos</span>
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
        <AccountMenu />
      </div>
    </header>
  )
}

export function MobileTabs({ route }: { route: Route }) {
  const { setPalette } = useStore()
  const tab = (r: Route, href: string, label: string, I: typeof IconHome) => (
    <a href={href} className={route === r ? 'is-on' : undefined} aria-current={route === r ? 'page' : undefined}>
      <I size={22} />
      {label}
    </a>
  )
  return (
    <nav className="mtabs" aria-label="Main">
      {tab('home', '#/', 'Home', IconHome)}
      {tab('explore', '#/explore', 'Explore', IconExplore)}
      <button onClick={() => setPalette(true)}>
        <IconSearch size={22} />
        Search
      </button>
      {tab('trending', '#/trending', 'Trending', IconTrending)}
      {tab('library', '#/library', 'Library', IconLibrary)}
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

/* Account menu: a small popover from the avatar. The account itself is simulated. */
function AccountMenu() {
  const { later, notify, mode, setMode } = useStore()
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const first = wrap.current?.querySelector<HTMLElement>('[role="menuitem"]')
    first?.focus()
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btn.current?.focus()
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const list = [...(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
        const i = list.indexOf(document.activeElement as HTMLElement)
        list[(i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length]?.focus()
      }
    }
    addEventListener('pointerdown', onDown)
    addEventListener('keydown', onKey)
    return () => {
      removeEventListener('pointerdown', onDown)
      removeEventListener('keydown', onKey)
    }
  }, [open])
  const close = () => setOpen(false)
  return (
    <div className="acct" ref={wrap}>
      <button ref={btn} className="avatar" aria-label="Your account" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        M
      </button>
      {open && (
        <div className="acct__menu" role="menu" aria-label="Account">
          <div className="acct__who">
            <span className="avatar avatar--sm" aria-hidden>
              M
            </span>
            <div>
              <b>Matej</b>
              <span>Free plan</span>
            </div>
          </div>
          <a role="menuitem" className="acct__d" href="#/library" onClick={close}>
            <IconLibrary size={18} />
            Library
          </a>
          <a role="menuitem" href="#/library" onClick={close}>
            <IconBookmark size={18} />
            Watch later
            <span className="acct__n mono">{later.size}</span>
          </a>
          <button
            role="menuitem"
            onClick={() => {
              close()
              notify('Prototype: headset pairing lives in Send to headset on any video.')
            }}
          >
            <IconHeadset size={18} />
            Paired headsets
          </button>
          <a role="menuitem" href="https://creator.deovr.com/" target="_blank" rel="noreferrer" onClick={close}>
            <IconUpload size={18} />
            Creator studio
          </a>
          {/* phones: the pages and the theme switch that the tab bar has no room for */}
          <span className="acct__sep acct__m" aria-hidden />
          <a role="menuitem" className="acct__m" href="#/channels" onClick={close}>
            <IconChannels size={18} />
            Channels
          </a>
          <a role="menuitem" className="acct__m" href="#/photos" onClick={close}>
            <IconPhotos size={18} />
            Photos
          </a>
          <a role="menuitem" className="acct__m" href="#/app" onClick={close}>
            <IconHeadset size={18} />
            Get the app
          </a>
          <button role="menuitem" className="acct__m" onClick={() => setMode(mode === 'light' ? 'dark' : 'light')}>
            {mode === 'light' ? <IconMoon size={18} /> : <IconSun size={18} />}
            {mode === 'light' ? 'Dark mode' : 'Light mode'}
          </button>
          <span className="acct__sep" aria-hidden />
          <a role="menuitem" className="acct__premium" href="#/premium" onClick={close}>
            <IconPremium size={18} />
            Go Premium
            <span className="acct__price mono">from $6.99/mo</span>
          </a>
          <span className="acct__sep" aria-hidden />
          <a role="menuitem" href="https://deovr.zendesk.com/hc/en-us" target="_blank" rel="noreferrer" onClick={close}>
            Help
          </a>
          <button
            role="menuitem"
            onClick={() => {
              close()
              notify('Prototype: there is no real account to sign out of.')
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
