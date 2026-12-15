import { useEffect, useRef, useState } from 'react'
import { Lens, loadImage, type LensState } from '../lens/lens'
import { easeInOutQuart, easeOutCubic, lerp, seg } from '../lens/timeline'
import { useStore } from '../lib/store'

const D = Math.PI / 180

/* Scroll to put the headset on: two stereo lenses of real VR180 footage drift together,
   merge into one view and open until the picture fills the screen. */
export function PutOn({ children, after }: { children: React.ReactNode; after: React.ReactNode }) {
  const { reducedMotion } = useStore()
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const [p, setP] = useState(reducedMotion ? 1 : 0)
  const rt = useRef({ p: reducedMotion ? 1 : 0, mx: 0, my: 0, look: [0, 0] as [number, number] })

  useEffect(() => {
    const r = rt.current
    let lens: Lens | null = null
    try {
      lens = new Lens(cv.current!)
    } catch {
      return
    }
    const src = { mode: 1 as const, aspect: 1.2, lon: 60 * D, lat: 50 * D }
    const video = document.createElement('video')
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.preload = 'auto'
    video.src = 'media/vr/d6njxk.mp4'
    let poster = false
    loadImage('media/vr/d6njxk.jpg').then((img) => {
      lens!.upload(0, img, src)
      lens!.resize()
      poster = true
    })
    video.play().catch(() => {})
    const ro = new ResizeObserver(() => lens!.resize())
    ro.observe(cv.current!)
    const s: LensState = { look: [0, 0], zoom: 1.12, fov: 78 * D, eyes: 1, lensR: 0, barrel: 0.5, rim: 1, win: [0, 0, 0, 0], radius: 0, focus: 0.5, bright: 1, shade: 0.3, mix: 0 }
    let raf = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!poster || document.hidden) return
      if (video.readyState >= 2 && !video.paused) lens!.upload(0, video)
      const W = lens!.w, H = lens!.h
      const q = r.p
      const r0 = Math.min(W, H) * 0.24
      const full = Math.hypot(W, H) * 0.62
      s.eyes = 1 - seg(q, 0.12, 0.5, easeInOutQuart)
      s.lensR = q < 0.5 ? r0 * (0.92 + 0.08 * seg(q, 0, 0.12)) : lerp(r0, full, seg(q, 0.5, 0.92, easeInOutQuart))
      s.focus = lerp(0.45, 0, seg(q, 0.05, 0.5))
      s.barrel = lerp(0.5, 0.05, seg(q, 0.5, 1))
      s.rim = 1 - seg(q, 0.6, 0.95)
      s.zoom = lerp(1.3, 1.1, seg(q, 0, 1, easeOutCubic))
      s.shade = lerp(0.15, 0.45, seg(q, 0.7, 1))
      s.fov = Math.min(78 * D, 2 * Math.atan(Math.tan(39 * D) * (W / H) * 0.62 + 0.15))
      // the view follows the pointer a little, like a head turning
      r.look[0] += (r.mx * 0.5 + Math.sin(now / 5200) * 0.12 - r.look[0]) * 0.04
      r.look[1] += (r.my * 0.35 - r.look[1]) * 0.04
      s.look = [r.look[0], r.look[1]]
      lens!.draw(s, now)
    }
    raf = requestAnimationFrame(frame)
    const onScroll = () => {
      const el = wrap.current!
      const b = el.getBoundingClientRect()
      const total = b.height - innerHeight
      const q = reducedMotion ? 1 : Math.max(0, Math.min(1, -b.top / Math.max(1, total)))
      r.p = q
      setP(Math.round(q * 100) / 100)
    }
    const onMove = (e: PointerEvent) => {
      r.mx = (e.clientX / innerWidth) * 2 - 1
      r.my = (e.clientY / innerHeight) * 2 - 1
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      removeEventListener('scroll', onScroll)
      removeEventListener('pointermove', onMove)
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [reducedMotion])

  return (
    <section className="puton" ref={wrap} style={{ ['--p' as string]: p }}>
      <div className="puton__stage on-dark">
        <canvas ref={cv} className="puton__cv" aria-hidden />
        <div className="puton__a" style={{ opacity: 1 - seg(p, 0.12, 0.32), transform: `translateY(${-p * 60}px)` }}>
          {children}
        </div>
        <div className="puton__b" style={{ opacity: seg(p, 0.72, 0.9), pointerEvents: p > 0.75 ? 'auto' : 'none' }}>
          {after}
        </div>
        <span className="puton__cue mono" style={{ opacity: 1 - seg(p, 0, 0.1) }} aria-hidden>
          Scroll to put it on
        </span>
      </div>
    </section>
  )
}
