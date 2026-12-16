import { flushSync } from 'react-dom'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

type Toast = { id: number; text: string }

type Store = {
  headset: boolean
  headsetAuto: boolean
  setHeadset: (on: boolean) => void
  quickView: string | null
  openQuickView: (id: string, origin?: HTMLElement | null) => void
  closeQuickView: () => void
  palette: boolean
  setPalette: (on: boolean) => void
  later: Set<string>
  toggleLater: (id: string) => void
  following: Set<string>
  toggleFollow: (slug: string, name: string) => void
  sent: { id: string; at: number }[]
  markSent: (id: string) => void
  toast: Toast | null
  notify: (text: string) => void
  reducedMotion: boolean
  mode: 'dark' | 'light'
  setMode: (m: 'dark' | 'light') => void
}

const Ctx = createContext<Store | null>(null)

const XR_UA = /OculusBrowser|Quest|Pico|PicoBrowser|Wolvic|VisionOS|XRBrowser/i

function readLS<T>(k: string, d: T): T {
  try {
    const v = localStorage.getItem(k)
    return v == null ? d : (JSON.parse(v) as T)
  } catch {
    return d
  }
}
function writeLS(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* storage can be unavailable in private modes */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const detected = useMemo(() => {
    const q = new URLSearchParams(location.search).get('headset')
    if (q === '1') return true
    if (q === '0') return false
    return XR_UA.test(navigator.userAgent)
  }, [])
  const [headset, setHeadsetState] = useState<boolean>(() => readLS('deo.headset', detected))
  const [quickView, setQuickView] = useState<string | null>(null)
  const origin = useRef<HTMLElement | null>(null)
  const [palette, setPalette] = useState(false)
  const [later, setLater] = useState<Set<string>>(() => new Set(readLS<string[]>('deo.later', [])))
  const [following, setFollowing] = useState<Set<string>>(() => new Set(readLS<string[]>('deo.follow', [])))
  const [sent, setSent] = useState<{ id: string; at: number }[]>(() => readLS('deo.sent', []))
  const [toast, setToast] = useState<Toast | null>(null)
  const [mode, setModeState] = useState<'dark' | 'light'>(() => readLS('deo.mode', 'dark'))
  const [reducedMotion, setRM] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setRM(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])

  // Headset view is for the browser inside a headset. A phone screen never gets it,
  // even if it was switched on earlier.
  const [phone, setPhone] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 760px)').matches)
  useEffect(() => {
    const m = matchMedia('(max-width: 760px)')
    const on = () => setPhone(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  const headsetOn = headset && !phone
  useEffect(() => {
    document.documentElement.dataset.headset = headsetOn ? 'on' : 'off'
  }, [headsetOn])

  useEffect(() => {
    document.documentElement.dataset.mode = mode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'light' ? '#f4f3f8' : '#0a0912')
  }, [mode])
  const setMode = useCallback((m: 'dark' | 'light') => {
    setModeState(m)
    writeLS('deo.mode', m)
  }, [])

  // Vision Pro Safari reports a desktop user agent, so also ask WebXR whether an immersive headset is present
  useEffect(() => {
    const q = new URLSearchParams(location.search).get('headset')
    if (q !== null || readLS<boolean | null>('deo.headset', null) !== null) return
    const xr = (navigator as Navigator & { xr?: { isSessionSupported: (m: string) => Promise<boolean> } }).xr
    xr?.isSessionSupported('immersive-vr')
      .then((ok) => ok && setHeadsetState(true))
      .catch(() => {})
  }, [])

  const notify = useCallback((text: string) => {
    const id = Date.now()
    setToast({ id, text })
    window.setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 3200)
  }, [])

  const setHeadset = useCallback(
    (on: boolean) => {
      setHeadsetState(on)
      writeLS('deo.headset', on)
      notify(on ? 'Headset view on. Bigger targets, calmer motion.' : 'Headset view off.')
    },
    [notify],
  )

  const toggleLater = useCallback(
    (id: string) => {
      setLater((s) => {
        const n = new Set(s)
        if (n.has(id)) {
          n.delete(id)
          notify('Removed from Watch later')
        } else {
          n.add(id)
          notify('Saved to Watch later. It syncs to DeoVR on your headset.')
        }
        writeLS('deo.later', [...n])
        return n
      })
    },
    [notify],
  )

  const toggleFollow = useCallback(
    (slug: string, name: string) => {
      setFollowing((s) => {
        const n = new Set(s)
        if (n.has(slug)) {
          n.delete(slug)
          notify(`Unfollowed ${name}`)
        } else {
          n.add(slug)
          notify(`Following ${name}. New videos show up in your Library.`)
        }
        writeLS('deo.follow', [...n])
        return n
      })
    },
    [notify],
  )
  const markSent = useCallback((id: string) => {
    setSent((s) => {
      const n = [{ id, at: Date.now() }, ...s.filter((x) => x.id !== id)].slice(0, 12)
      writeLS('deo.sent', n)
      return n
    })
  }, [])

  /* Shared-element transition: the card's media morphs into the quick view's media */
  const morph = useCallback(
    (el: HTMLElement | null, update: () => void) => {
      const media = el?.closest('.card')?.querySelector<HTMLElement>('.card__media') ?? null
      const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }
      if (!doc.startViewTransition || reducedMotion || !media) {
        update()
        return
      }
      const root = document.documentElement
      const run = () => {
        media.style.viewTransitionName = 'qv-media'
        root.classList.add('vt-qv')
        const t = doc.startViewTransition!(() => {
          media.style.viewTransitionName = ''
          flushSync(update)
        })
        t.finished.finally(() => {
          media.style.viewTransitionName = ''
          root.classList.remove('vt-qv')
        })
      }
      // decode the large image first, so the morph never lands on an empty frame (capped at 250 ms)
      const src = el?.closest('.card')?.getAttribute('data-hd')
      if (!src) return run()
      const img = new Image()
      img.src = src
      Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 250))]).then(run)
    },
    [reducedMotion],
  )

  const openQuickView = useCallback(
    (id: string, el?: HTMLElement | null) => {
      if (el === null) {
        setQuickView(id) // switching inside the open quick view keeps the original origin
        return
      }
      origin.current = el ?? (document.activeElement as HTMLElement)
      morph(origin.current, () => setQuickView(id))
    },
    [morph],
  )
  const closeQuickView = useCallback(() => {
    const el = origin.current
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }
    const media = el?.closest('.card')?.querySelector<HTMLElement>('.card__media') ?? null
    if (doc.startViewTransition && !reducedMotion && media) {
      document.documentElement.classList.add('vt-qv')
      const t = doc.startViewTransition(() => {
        flushSync(() => setQuickView(null))
        media.style.viewTransitionName = 'qv-media'
      })
      t.finished.finally(() => {
        document.documentElement.classList.remove('vt-qv')
        media.style.viewTransitionName = ''
        el?.focus({ preventScroll: true })
      })
    } else {
      setQuickView(null)
      if (el) requestAnimationFrame(() => el.focus({ preventScroll: true }))
    }
  }, [reducedMotion])

  const value: Store = {
    headset: headsetOn,
    headsetAuto: detected,
    following,
    toggleFollow,
    sent,
    markSent,
    setHeadset,
    quickView,
    openQuickView,
    closeQuickView,
    palette,
    setPalette,
    later,
    toggleLater,
    toast,
    notify,
    reducedMotion,
    mode,
    setMode,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}
