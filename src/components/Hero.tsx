import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { averageColor, Lens, loadImage, type LensState } from '../lens/lens'
import { easeInOutQuart, easeOutCubic, INTRO_MS, INTRO_UI_AT, lerp, seg } from '../lens/timeline'
import { get, heroPicks, media } from '../data/catalog'
import { useStore } from '../lib/store'
import { FovGlyph, IconBookmark, IconDrag, IconMotion, IconPlay, IconSend, StereoGlyph } from './Icons'

const SLIDE_MS = 8000
const SWAP_MS = 1150
/* QA hook: ?intro&freeze=1200 holds the intro at 1200 ms */
const FREEZE = (() => {
  const f = new URLSearchParams(location.search).get('freeze')
  return f ? Number(f) : null
})()

type Props = { skipIntro: boolean; onPhase: (p: 'intro' | 'live') => void }

export default function Hero({ skipIntro, onPhase }: Props) {
  const { reducedMotion, headset, openQuickView, toggleLater, later } = useStore()
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const winRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)
  const capRef = useRef<HTMLParagraphElement>(null)
  const [index, setIndex] = useState(0)
  const [live, setLive] = useState(skipIntro)
  const [paused, setPaused] = useState(false)
  const [hinted, setHinted] = useState(false)
  const [glFailed, setGlFailed] = useState(false)

  // everything the render loop reads lives in refs, so React never re-renders per frame
  const rt = useRef({
    lens: null as Lens | null,
    imgs: [] as HTMLImageElement[],
    s: {
      look: [0, 0], zoom: 1.14, eyes: 0, lensR: 1e5, barrel: 0.06, rim: 0, win: [0, 0, 0, 0], radius: 28, focus: 0, bright: 1, shade: 1, mix: 0,
    } as LensState,
    introStart: 0,
    introSkip: false,
    phase: (skipIntro ? 'live' : 'intro') as 'intro' | 'live',
    finalWin: [0, 0, 0, 0] as [number, number, number, number],
    drag: null as null | { x: number; y: number; lx: number; ly: number },
    look: [0, 0] as [number, number],
    vel: [0, 0] as [number, number],
    swap: null as null | { start: number; to: number },
    slideT: 0,
    last: 0,
    visible: true,
    paused: false,
    hover: false,
    index: 0,
    raf: 0,
  })

  rt.current.paused = paused

  const measure = useCallback(() => {
    const sec = sectionRef.current, win = winRef.current, r = rt.current
    if (!sec || !win) return
    const a = sec.getBoundingClientRect(), b = win.getBoundingClientRect()
    r.finalWin = [b.left - a.left, b.top - a.top, a.right - b.right, a.bottom - b.bottom]
    r.lens?.resize()
  }, [])

  useLayoutEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    if (sectionRef.current) ro.observe(sectionRef.current)
    return () => ro.disconnect()
  }, [measure, headset])

  const applyAmbient = useCallback((img: HTMLImageElement) => {
    const [r, g, b] = averageColor(img)
    document.documentElement.style.setProperty('--amb', `rgb(${r} ${g} ${b})`)
  }, [])

  // boot: GL, images, intro clock
  useEffect(() => {
    const r = rt.current
    let alive = true
    try {
      r.lens = new Lens(canvasRef.current!)
    } catch (err) {
      console.warn('Lens: WebGL unavailable, using a still image', err)
      setGlFailed(true)
    }
    const urls = heroPicks.map((p) => media.hd(get(p.id)))
    Promise.all(urls.map(loadImage)).then((imgs) => {
      if (!alive) return
      r.imgs = imgs
      r.lens?.upload(0, imgs[0])
      r.lens?.resize()
      applyAmbient(imgs[0])
      measure()
      if (r.phase === 'intro' && !reducedMotion) {
        r.introStart = performance.now()
        r.s.eyes = 1
        r.s.lensR = 0
        r.s.rim = 1
        r.s.bright = 0
        r.s.shade = 0
        r.s.radius = 0
        r.s.focus = 1
        r.s.barrel = 0.5
        r.s.zoom = 1.32
      } else {
        r.phase = 'live'
        r.s.win = [...r.finalWin]
        setLive(true)
        onPhase('live')
      }
      start()
    })
    return () => {
      alive = false
      cancelAnimationFrame(r.raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const goTo = useCallback(
    (to: number) => {
      const r = rt.current
      if (r.swap || to === r.index || !r.imgs[to]) return
      r.lens?.upload(1, r.imgs[to])
      r.swap = { start: performance.now(), to }
      r.slideT = 0
      applyAmbient(r.imgs[to])
      setIndex(to)
    },
    [applyAmbient],
  )

  const start = () => {
    const r = rt.current
    const frame = (now: number) => {
      r.raf = requestAnimationFrame(frame)
      const dt = Math.min(64, now - (r.last || now))
      r.last = now
      if (!r.visible || document.hidden) return
      const s = r.s
      const W = r.lens?.w ?? innerWidth, H = r.lens?.h ?? innerHeight

      if (r.phase === 'intro') {
        let t = now - r.introStart
        if (FREEZE !== null) t = FREEZE
        if (r.introSkip) {
          r.introStart -= dt * 5 // fast forward
          t = now - r.introStart
        }
        const r0 = Math.min(W, H) * 0.21
        const full = Math.hypot(W, H) * 0.62
        s.lensR = t < 1400 ? lerp(0, r0, seg(t, 150, 900, easeOutCubic)) : lerp(r0, full, seg(t, 1350, 2150))
        s.eyes = 1 - seg(t, 800, 1550)
        s.focus = t < 900 ? lerp(1, 0.55, seg(t, 150, 900)) : lerp(0.55, 0, seg(t, 850, 1500))
        s.bright = lerp(0.0, 1.0, seg(t, 80, 800, easeOutCubic))
        s.barrel = lerp(0.5, 0.06, seg(t, 1350, 2300))
        s.rim = 1 - seg(t, 1450, 2150)
        s.zoom = lerp(1.32, 1.14, seg(t, 0, INTRO_MS, easeOutCubic))
        const k = seg(t, 1950, INTRO_MS - 50, easeInOutQuart)
        s.win = r.finalWin.map((v) => v * k) as LensState['win']
        s.radius = 28 * k
        s.shade = seg(t, 1900, 2800)
        if (capRef.current) capRef.current.style.opacity = String(seg(t, 450, 850) * (1 - seg(t, 1550, 1900)))
        if (t >= INTRO_UI_AT && !live) {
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
        s.radius = headset ? 32 : 28
      }

      // look around: drag with inertia, plus a slow idle drift
      if (!r.drag) {
        r.look[0] += r.vel[0] * dt
        r.look[1] += r.vel[1] * dt
        r.vel[0] *= Math.pow(0.9, dt / 16)
        r.vel[1] *= Math.pow(0.9, dt / 16)
        // gently return toward centre
        r.look[0] *= Math.pow(0.9985, dt / 16)
        r.look[1] *= Math.pow(0.996, dt / 16)
      }
      r.look[0] = Math.max(-1, Math.min(1, r.look[0]))
      r.look[1] = Math.max(-1, Math.min(1, r.look[1]))
      const drift = reducedMotion || headset ? 0 : 1
      s.look = [r.look[0] + Math.sin(now * 0.00011) * 0.32 * drift, r.look[1] + Math.cos(now * 0.00008) * 0.12 * drift]

      // slide swap: refocus like a lens pulling focus
      if (r.swap) {
        const p = Math.min(1, (now - r.swap.start) / (reducedMotion ? 500 : SWAP_MS))
        s.mix = p
        if (!reducedMotion) s.focus = Math.sin(Math.PI * p) * 0.55
        if (p >= 1) {
          r.lens?.swap()
          r.lens?.upload(0, r.imgs[r.swap.to])
          s.mix = 0
          s.focus = 0
          r.index = r.swap.to
          r.swap = null
        }
      } else if (r.phase === 'live') {
        const hold = r.paused || r.hover || r.drag || reducedMotion
        if (!hold) r.slideT += dt
        const p = Math.min(1, r.slideT / SLIDE_MS)
        barRef.current?.style.setProperty('--p', String(p))
        if (p >= 1) goTo((r.index + 1) % heroPicks.length)
      }

      r.lens?.draw(s, now)
    }
    r.raf = requestAnimationFrame(frame)
  }

  // visibility: stop drawing when the hero is off screen
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => (rt.current.visible = e.isIntersecting), { threshold: 0 })
    if (sectionRef.current) io.observe(sectionRef.current)
    return () => io.disconnect()
  }, [])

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
    const nx = r.drag.lx - ((e.clientX - r.drag.x) / w) * 2.6
    const ny = r.drag.ly - ((e.clientY - r.drag.y) / h) * 2.2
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
      className={`hero ${live ? 'is-live' : 'is-intro'} ${glFailed ? 'no-gl' : ''}`}
      aria-roledescription="carousel"
      aria-label="Staff picks"
      style={glFailed ? ({ ['--fallback' as string]: `url(${media.hd(v)})` } as React.CSSProperties) : undefined}
    >
      <canvas ref={canvasRef} className="hero__canvas" aria-hidden />
      <p ref={capRef} className="hero__caption" aria-hidden>
        DeoVR, redesigned. A concept by Matej Toman
      </p>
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
        <div
          className="hero__look"
          tabIndex={0}
          role="application"
          aria-label="Preview. Drag or use arrow keys to look around."
          onKeyDown={onKeyLook}
        />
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
                  {v.fov}°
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
              Play
            </a>
            <button className="btn btn--glass" onClick={(e) => openQuickView(v.id + '#send', e.currentTarget)}>
              <IconSend size={20} />
              Send to headset
            </button>
            <button
              className="btn btn--icon btn--glass"
              aria-pressed={later.has(v.id)}
              aria-label={later.has(v.id) ? 'Remove from Watch later' : 'Save to Watch later'}
              onClick={() => toggleLater(v.id)}
            >
              <IconBookmark size={20} filled={later.has(v.id)} />
            </button>
          </div>
        </div>

        <div className="hero__picks">
          <div className="hero__tabs" role="tablist" aria-label="Choose a staff pick">
          {heroPicks.map((p, i) => {
            const x = get(p.id)
            return (
              <button
                key={p.id}
                role="tab"
                aria-selected={i === index}
                className={`pick ${i === index ? 'is-on' : ''}`}
                onClick={() => goTo(i)}
              >
                <img src={media.thumb(x)} alt="" loading="lazy" />
                <span className="pick__bar">{i === index && <span ref={barRef} className="pick__fill" />}</span>
                <span className="pick__t">{x.title}</span>
              </button>
            )
          })}
          </div>
          <button
            className="pick__pause"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume rotation' : 'Pause rotation'}
            aria-pressed={paused}
          >
            {paused ? (
              <IconPlay size={14} />
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
                <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
                <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </section>
  )
}
