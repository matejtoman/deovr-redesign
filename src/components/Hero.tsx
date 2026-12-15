import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { averageColor, Lens, loadImage, type LensState, type Source } from '../lens/lens'
import { easeInOutQuart, easeOutCubic, INTRO_MS, INTRO_UI_AT, lerp, seg } from '../lens/timeline'
import { get, heroMedia, heroPicks, type HeroPick } from '../data/catalog'
import { useStore } from '../lib/store'
import { FovGlyph, IconDrag, IconMotion, IconPlay, IconSend, StereoGlyph, Wordmark } from './Icons'

const SLIDE_MS = 12000 // one full loop of each clip
const SWAP_MS = 1150
const BASE_FOV = (78 * Math.PI) / 180
/* QA hook: ?intro&freeze=1200 holds the intro at 1200 ms */
const FREEZE = (() => {
  const f = new URLSearchParams(location.search).get('freeze')
  return f ? Number(f) : null
})()

const srcOf = (p: HeroPick): Source => ({ mode: p.mode, aspect: p.aspect, lon: p.lon, lat: p.lat })

const HAS_RVFC = typeof HTMLVideoElement !== 'undefined' && 'requestVideoFrameCallback' in HTMLVideoElement.prototype
type VideoWithRVFC = HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }

type Props = { skipIntro: boolean; onPhase: (p: 'intro' | 'live') => void }

export default function Hero({ skipIntro, onPhase }: Props) {
  const { reducedMotion, headset, openQuickView } = useStore()
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const winRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)
  const capRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [live, setLive] = useState(skipIntro)
  const [paused, setPaused] = useState(false)
  const [hinted, setHinted] = useState(false)
  const [glFailed, setGlFailed] = useState(false)

  // everything the render loop reads lives in a ref, so React never re-renders per frame
  const rt = useRef({
    lens: null as Lens | null,
    posters: [] as HTMLImageElement[],
    videos: [] as VideoWithRVFC[],
    dirty: [] as boolean[],
    s: {
      look: [0, 0], zoom: 1.12, fov: BASE_FOV, eyes: 0, lensR: 1e5, barrel: 0.05, rim: 0, win: [0, 0, 0, 0], radius: 28, focus: 0, bright: 1, shade: 1, mix: 0,
    } as LensState,
    introStart: 0,
    introSkip: false,
    phase: (skipIntro ? 'live' : 'intro') as 'intro' | 'live',
    liveSent: skipIntro,
    finalWin: [0, 0, 0, 0] as [number, number, number, number],
    drag: null as null | { x: number; y: number; lx: number; ly: number },
    look: [0, 0] as [number, number],
    vel: [0, 0] as [number, number],
    swap: null as null | { start: number; from: number; to: number },
    slideT: 0,
    last: 0,
    visible: true,
    paused: false,
    hover: false,
    index: 0,
    raf: 0,
    headset,
    reduced: reducedMotion,
  })

  rt.current.paused = paused
  rt.current.headset = headset
  rt.current.reduced = reducedMotion

  const measure = useCallback(() => {
    const cv = canvasRef.current, win = winRef.current, r = rt.current
    if (!cv || !win) return
    // the canvas is one viewport tall, so the window insets are measured against it
    const a = cv.getBoundingClientRect(), b = win.getBoundingClientRect()
    r.finalWin = [b.left - a.left, b.top - a.top, a.right - b.right, a.bottom - b.bottom]
    r.lens?.resize()
  }, [])

  useLayoutEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    if (sectionRef.current) ro.observe(sectionRef.current)
    if (winRef.current) ro.observe(winRef.current)
    return () => ro.disconnect()
  }, [measure, headset])

  const applyAmbient = useCallback((img: HTMLImageElement) => {
    const [r, g, b] = averageColor(img)
    document.documentElement.style.setProperty('--amb', `rgb(${r} ${g} ${b})`)
  }, [])

  /* video: one element per pick, frames copied into the lens texture when a new one is ready */
  const ensureVideo = useCallback((i: number) => {
    const r = rt.current
    if (r.videos[i]) return r.videos[i]
    const v = document.createElement('video') as VideoWithRVFC
    v.muted = true
    v.loop = true
    v.playsInline = true
    v.preload = 'auto'
    v.setAttribute('playsinline', '')
    v.src = heroMedia.video(heroPicks[i].id)
    const tick = () => {
      r.dirty[i] = true
      v.requestVideoFrameCallback?.(tick)
    }
    v.requestVideoFrameCallback?.(tick)
    r.videos[i] = v
    return v
  }, [])

  const playVideo = useCallback(
    (i: number) => {
      if (rt.current.reduced) return
      const v = ensureVideo(i)
      v.play().catch(() => {})
    },
    [ensureVideo],
  )

  // boot: GL, posters, intro clock
  useEffect(() => {
    const r = rt.current
    let alive = true
    try {
      r.lens = new Lens(canvasRef.current!)
    } catch (err) {
      console.warn('Lens: WebGL unavailable, using a still image', err)
      setGlFailed(true)
    }
    const boot = (window as unknown as { __boot?: { set: (p: number, l?: string) => void; done: () => void } }).__boot
    const total = heroPicks.length
    let got = 0
    boot?.set(0.3, 'Loading VR180 footage <b>0 of ' + total + '</b>')
    playVideo(0)
    // the first clip should already move when the lenses open; never wait more than 5 s for it
    const firstClip = new Promise<void>((res) => {
      const v = ensureVideo(0)
      if (v.readyState >= 3) return res()
      const ok = () => res()
      v.addEventListener('canplay', ok, { once: true })
      v.addEventListener('error', ok, { once: true })
      window.setTimeout(ok, 5000)
    })
    const posters = Promise.all(
      heroPicks.map((p) =>
        loadImage(heroMedia.poster(p.id)).then((img) => {
          got++
          boot?.set(0.3 + (0.45 * got) / total, 'Loading VR180 footage <b>' + got + ' of ' + total + '</b>')
          return img
        }),
      ),
    ).then(async (imgs) => {
      boot?.set(0.82, 'Buffering the first clip')
      await firstClip
      boot?.set(1, 'Ready')
      boot?.done()
      return imgs
    })
    posters.then((imgs) => {
      if (!alive) return
      r.posters = imgs
      r.lens?.upload(0, imgs[0], srcOf(heroPicks[0]))
      r.lens?.resize()
      applyAmbient(imgs[0])
      measure()
      if (r.phase === 'intro' && !reducedMotion) {
        r.introStart = performance.now() // the lenses open inside the boot rings
        Object.assign(r.s, { eyes: 1, lensR: 0, rim: 1, bright: 0, shade: 0, radius: 0, focus: 1, barrel: 0.5, zoom: 1.3 })
      } else {
        r.phase = 'live'
        r.s.win = [...r.finalWin]
        r.liveSent = true
        setLive(true)
        onPhase('live')
      }
      start()
      // warm up the next clips once the first one runs
      window.setTimeout(() => heroPicks.forEach((_, i) => i > 0 && ensureVideo(i).load()), 4000)
    })
    return () => {
      alive = false
      cancelAnimationFrame(r.raf)
      r.videos.forEach((v) => v.pause())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const goTo = useCallback(
    (to: number) => {
      const r = rt.current
      if (r.swap || to === r.index || !r.posters[to]) return
      r.lens?.upload(1, r.posters[to], srcOf(heroPicks[to]))
      playVideo(to)
      r.swap = { start: performance.now(), from: r.index, to }
      r.slideT = 0
      applyAmbient(r.posters[to])
      setIndex(to)
    },
    [applyAmbient, playVideo],
  )

  const start = () => {
    const r = rt.current
    const frame = () => {
      const now = performance.now()
      r.raf = requestAnimationFrame(frame)
      const dt = Math.min(64, now - (r.last || now))
      r.last = now
      if (!r.visible || document.hidden) return
      const s = r.s
      const lens = r.lens
      const W = lens?.w ?? innerWidth, H = lens?.h ?? innerHeight

      // copy fresh video frames into the textures
      const pushFrame = (slot: 0 | 1, i: number) => {
        const v = r.videos[i]
        if (!lens || !v || v.readyState < 2) return
        const fresh = HAS_RVFC ? r.dirty[i] : !v.paused
        if (fresh) {
          lens.upload(slot, v)
          r.dirty[i] = false
        }
      }
      pushFrame(0, r.index)
      if (r.swap) pushFrame(1, r.swap.to)

      // camera: about 78° wide, narrower on portrait screens so the picture is not stretched
      const A = W / H
      s.fov = Math.min(BASE_FOV, 2 * Math.atan(Math.tan(BASE_FOV / 2) * A * 0.62 + 0.15))

      if (r.phase === 'intro') {
        let t = now - r.introStart
        if (FREEZE !== null) t = FREEZE
        if (r.introSkip) {
          r.introStart -= dt * 5
          t = now - r.introStart
        }
        const r0 = Math.min(W, H) * 0.21
        const full = Math.hypot(W, H) * 0.62
        s.lensR = t < 1350 ? lerp(0, r0, seg(t, 150, 900, easeOutCubic)) : lerp(r0, full, seg(t, 1350, 2150))
        s.eyes = 1 - seg(t, 800, 1550)
        s.focus = t < 900 ? lerp(1, 0.55, seg(t, 150, 900)) : lerp(0.55, 0, seg(t, 850, 1500))
        s.bright = seg(t, 80, 800, easeOutCubic)
        s.barrel = lerp(0.5, 0.05, seg(t, 1350, 2300))
        s.rim = 1 - seg(t, 1450, 2150)
        s.zoom = lerp(1.3, 1.12, seg(t, 0, INTRO_MS, easeOutCubic))
        // the window closes in around a picture that stays put
        const k = seg(t, 1900, INTRO_MS, easeInOutQuart)
        s.win = r.finalWin.map((v) => v * k) as LensState['win']
        s.radius = 28 * k
        s.shade = seg(t, 1800, 2800)
        if (capRef.current) capRef.current.style.opacity = String(seg(t, 350, 750) * (1 - seg(t, 1500, 1850)))
        if (t >= INTRO_UI_AT && !r.liveSent) {
          r.liveSent = true
          setLive(true)
          onPhase('live')
        }
        if (t >= INTRO_MS) {
          r.phase = 'live'
          s.lensR = 1e5
          s.rim = 0
          try {
            sessionStorage.setItem('deo.intro', '1')
          } catch {
            /* ignore */
          }
        }
      } else {
        s.win = [...r.finalWin]
        s.radius = r.headset ? 32 : 28
      }

      // look around: drag with inertia, plus a slow idle drift
      if (!r.drag) {
        r.look[0] += r.vel[0] * dt
        r.look[1] += r.vel[1] * dt
        r.vel[0] *= Math.pow(0.9, dt / 16)
        r.vel[1] *= Math.pow(0.9, dt / 16)
        r.look[0] *= Math.pow(0.9988, dt / 16)
        r.look[1] *= Math.pow(0.996, dt / 16)
      }
      r.look[0] = Math.max(-1, Math.min(1, r.look[0]))
      r.look[1] = Math.max(-1, Math.min(1, r.look[1]))
      const drift = r.reduced || r.headset ? 0 : 1
      const cl = (x: number) => Math.max(-1, Math.min(1, x))
      s.look = [cl(r.look[0] + Math.sin(now * 0.00011) * 0.3 * drift), cl(r.look[1] + Math.cos(now * 0.00008) * 0.12 * drift)]

      // slide swap: refocus like a lens pulling focus
      if (r.swap) {
        const p = Math.min(1, (now - r.swap.start) / (r.reduced ? 500 : SWAP_MS))
        s.mix = p
        if (!r.reduced) s.focus = Math.sin(Math.PI * p) * 0.55
        if (p >= 1) {
          lens?.swap()
          s.mix = 0
          s.focus = 0
          const old = r.videos[r.swap.from]
          if (old) {
            old.pause()
            old.currentTime = 0
          }
          r.index = r.swap.to
          r.swap = null
        }
      } else if (r.phase === 'live') {
        const hold = r.paused || r.hover || r.drag || r.reduced
        if (!hold) r.slideT += dt
        const p = Math.min(1, r.slideT / SLIDE_MS)
        barRef.current?.style.setProperty('--p', String(p))
        if (p >= 1) goTo((r.index + 1) % heroPicks.length)
      }

      lens?.draw(s, now)
    }
    r.raf = requestAnimationFrame(frame)
  }

  // visibility: stop drawing and pause video when the hero is off screen
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        const r = rt.current
        r.visible = e.isIntersecting
        const v = r.videos[r.index]
        if (!v || r.reduced || r.paused) return
        if (e.isIntersecting) v.play().catch(() => {})
        else v.pause()
      },
      { threshold: 0 },
    )
    if (sectionRef.current) io.observe(sectionRef.current)
    return () => io.disconnect()
  }, [])

  // pause rotation also pauses the footage
  useEffect(() => {
    const v = rt.current.videos[rt.current.index]
    if (!v || reducedMotion) return
    if (paused) v.pause()
    else v.play().catch(() => {})
  }, [paused, reducedMotion])

  // skip intro on any input
  useEffect(() => {
    if (live) return
    const skip = () => (rt.current.introSkip = true)
    const opts = { once: true, passive: true } as const
    addEventListener('pointerdown', skip, opts)
    addEventListener('keydown', skip, opts)
    addEventListener('wheel', skip, opts)
    addEventListener('touchmove', skip, opts)
    return () => {
      removeEventListener('pointerdown', skip)
      removeEventListener('keydown', skip)
      removeEventListener('wheel', skip)
      removeEventListener('touchmove', skip)
    }
  }, [live])

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button,a')) return
    const r = rt.current
    r.drag = { x: e.clientX, y: e.clientY, lx: r.look[0], ly: r.look[1] }
    r.vel = [0, 0]
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setHinted(true)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const r = rt.current
    if (!r.drag) return
    const w = winRef.current!.clientWidth, h = winRef.current!.clientHeight
    const nx = r.drag.lx - ((e.clientX - r.drag.x) / w) * 2.4
    const ny = r.drag.ly - ((e.clientY - r.drag.y) / h) * 2.0
    r.vel = [(nx - r.look[0]) / 16, (ny - r.look[1]) / 16]
    r.look = [nx, ny]
  }
  const onPointerUp = () => {
    rt.current.drag = null
  }
  const onKeyLook = (e: React.KeyboardEvent) => {
    const r = rt.current
    const step = 0.25
    if (e.key === 'ArrowLeft') r.vel[0] -= step / 40
    else if (e.key === 'ArrowRight') r.vel[0] += step / 40
    else if (e.key === 'ArrowUp') r.vel[1] -= step / 40
    else if (e.key === 'ArrowDown') r.vel[1] += step / 40
    else return
    e.preventDefault()
    setHinted(true)
  }

  const pick = heroPicks[index]
  const v = get(pick.id)

  return (
    <section
      ref={sectionRef}
      className={`hero on-dark ${live ? 'is-live' : 'is-intro'} ${glFailed ? 'no-gl' : ''}`}
      aria-roledescription="carousel"
      aria-label="Staff picks"
      style={glFailed ? ({ ['--fallback' as string]: `url(${heroMedia.poster(v.id)})` } as React.CSSProperties) : undefined}
    >
      <canvas ref={canvasRef} className="hero__canvas" aria-hidden />
      <div ref={capRef} className="hero__caption" aria-hidden>
        <Wordmark height={26} />
        <p>Redesigned. A concept by Matej Toman</p>
      </div>
      <div
        ref={winRef}
        className="hero__win"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onMouseEnter={() => (rt.current.hover = true)}
        onMouseLeave={() => (rt.current.hover = false)}
      >
        <div className="hero__look" tabIndex={0} role="application" aria-label="Live 180° preview. Drag or use arrow keys to look around." onKeyDown={onKeyLook} />
        <div className={`hero__hint ${hinted || headset ? 'is-gone' : ''}`} aria-hidden>
          <IconDrag size={18} />
          Drag to look around
        </div>

        <div className="hero__copy" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={v.id}
              className="hero__copyInner"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.2, 0.7, 0.1, 1], delay: 0.25 } }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.25 } }}
            >
              <div className="hero__by">
                {v.channel.logo && <img src={v.channel.logo} alt="" width={28} height={28} />}
                <span>{v.channel.name}</span>
                <span className="hero__kicker">{pick.kicker}</span>
              </div>
              <h1 className="hero__title">{v.title}</h1>
              <p className="hero__line">{pick.line}</p>
              <ul className="specs" aria-label="Format">
                <li>
                  <FovGlyph v={v} size={15} />
                  {v.screen === 'flat' ? 'Screen' : `${v.fov}°`}
                </li>
                {v.stereo && (
                  <li>
                    <StereoGlyph size={14} />
                    3D
                  </li>
                )}
                <li className="mono">{v.res}</li>
                {v.fps && <li className="mono">{v.fps} fps</li>}
                <li className="mono">{v.duration}</li>
                {v.motionWarning && (
                  <li className="specs__warn" title="Fast camera movement. Sit down if you get motion sick.">
                    <IconMotion size={15} />
                    Intense motion
                  </li>
                )}
              </ul>
            </motion.div>
          </AnimatePresence>
          <div className="hero__actions">
            <a className="btn btn--primary" href={`https://deovr.com/${v.id}`} target="_blank" rel="noreferrer">
              <IconPlay size={18} />
              {headset ? 'Play in VR' : 'Play'}
            </a>
            <button className="btn btn--glass" onClick={(e) => openQuickView(v.id + '#send', e.currentTarget)}>
              <IconSend size={20} />
              Send to headset
            </button>
          </div>
        </div>

        <div className="hero__picks">
          <div className="hero__tabs" role="tablist" aria-label="Choose a staff pick">
            {heroPicks.map((p, i) => {
              const x = get(p.id)
              const on = i === index
              return (
                <div className={`pick-wrap ${on ? 'is-on' : ''}`} key={p.id}>
                  <button role="tab" aria-selected={on} className={`pick ${on ? 'is-on' : ''}`} onClick={() => goTo(i)}>
                    <img src={heroMedia.poster(p.id)} alt="" loading="lazy" />
                    {!on && (
                      <span className="pick__ctl pick__ctl--hint" aria-hidden>
                        <IconPlay size={12} />
                      </span>
                    )}
                    <span className="pick__bar">{on && <span ref={barRef} className="pick__fill" />}</span>
                    <span className="pick__t">{x.title}</span>
                  </button>
                  {on && (
                    <button className="pick__ctl" onClick={() => setPaused((q) => !q)} aria-label={paused ? 'Resume' : 'Pause'} aria-pressed={paused}>
                      {paused ? (
                        <IconPlay size={12} />
                      ) : (
                        <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden>
                          <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
                          <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
                        </svg>
                      )}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
