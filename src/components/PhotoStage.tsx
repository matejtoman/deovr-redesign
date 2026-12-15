import { useEffect, useRef, useState } from 'react'
import { Lens, loadImage, type LensState, type Source } from '../lens/lens'
import { useStore } from '../lib/store'

export type Photo = {
  id: string
  title: string
  channel: string
  views: string
  age: string
  fov: 180 | 360
  stereo: boolean
  ai?: boolean
  tag: string
}

const D = Math.PI / 180
export const photoMedia = {
  full: (p: Photo) => `media/ph/${p.id}.jpg`,
  thumb: (p: Photo) => `media/ph/${p.id}_t.jpg`,
}
const srcOf = (p: Photo): Source => ({ mode: 1, aspect: p.fov === 360 ? 2 : 1, lon: (p.fov / 2) * D, lat: 90 * D })

/* The same lens as the home hero, pointed at a still: drag to turn your head inside the photo.
   360° photos wrap all the way round, 180° photos stop at the edges of the half sphere. */
export function PhotoStage({ photo, label }: { photo: Photo; label: string }) {
  const { reducedMotion } = useStore()
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [noGl, setNoGl] = useState(false)
  const [loading, setLoading] = useState(true)
  const [shown, setShown] = useState(false)
  const rt = useRef({
    lens: null as Lens | null,
    s: { look: [0, 0.08], zoom: 1, fov: 80 * D, eyes: 0, lensR: 1e5, barrel: 0.04, rim: 0, win: [0, 0, 0, 0], radius: 0, focus: 0, bright: 1, shade: 0.42, mix: 0 } as LensState,
    vel: [0, 0],
    drag: null as null | { x: number; y: number; t: number },
    fade: null as null | { start: number },
    first: true,
    cur: photo,
    visible: true,
    reduced: reducedMotion,
    raf: 0,
  })
  rt.current.reduced = reducedMotion

  // boot the lens once
  useEffect(() => {
    const r = rt.current
    try {
      r.lens = new Lens(canvas.current!)
    } catch {
      setNoGl(true)
      return
    }
    const ro = new ResizeObserver(() => r.lens?.resize())
    ro.observe(canvas.current!)
    const io = new IntersectionObserver(([e]) => (r.visible = e.isIntersecting))
    io.observe(canvas.current!)
    let last = performance.now()
    const frame = (now: number) => {
      r.raf = requestAnimationFrame(frame)
      const dt = Math.min(64, now - last)
      last = now
      if (!r.visible || document.hidden || !r.lens || r.first) return
      const s = r.s
      const W = r.lens.w || 1, H = r.lens.h || 1
      s.fov = Math.min(80 * D, 2 * Math.atan(Math.tan(40 * D) * (W / H) * 0.62 + 0.15))
      const wraps = r.cur.fov === 360
      if (!r.drag) {
        s.look[0] += r.vel[0] * dt
        s.look[1] += r.vel[1] * dt
        r.vel[0] *= Math.pow(0.92, dt / 16)
        r.vel[1] *= Math.pow(0.92, dt / 16)
        if (!r.reduced) s.look[0] += (wraps ? 0.000012 : 0.000006) * dt * (r.first ? 0 : 1)
      }
      if (!wraps) s.look[0] = Math.max(-1, Math.min(1, s.look[0]))
      s.look[1] = Math.max(-1, Math.min(1, s.look[1]))
      if (r.fade) {
        const k = Math.min(1, (now - r.fade.start) / (r.reduced ? 250 : 750))
        s.mix = k * k * (3 - 2 * k)
        if (k >= 1) {
          r.lens.swap()
          s.mix = 0
          r.fade = null
        }
      }
      r.lens.draw(s, now)
    }
    r.raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(r.raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  // load the photo into the free slot and crossfade
  useEffect(() => {
    const r = rt.current
    let alive = true
    setLoading(true)
    loadImage(photoMedia.full(photo)).then((img) => {
      if (!alive || !r.lens) return
      if (r.first) {
        r.lens.upload(0, img, srcOf(photo))
        r.lens.resize()
        r.first = false
        setShown(true)
      } else {
        r.lens.upload(1, img, srcOf(photo))
        r.fade = { start: performance.now() }
      }
      r.cur = photo
      r.s.look = [0, 0.08]
      r.vel = [0, 0]
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [photo])

  // drag to look: one screen width of drag turns the view by one field of view
  const onDown = (e: React.PointerEvent) => {
    const r = rt.current
    r.drag = { x: e.clientX, y: e.clientY, t: performance.now() }
    r.vel = [0, 0]
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    const r = rt.current
    if (!r.drag || !r.lens) return
    const now = performance.now()
    const W = r.lens.w || 1, H = r.lens.h || 1
    const fovH = r.s.fov
    const fovV = 2 * Math.atan(Math.tan(fovH / 2) / (W / H))
    const yawMax = Math.max(0.05, r.cur.fov * 0.5 * D - fovH / 2)
    const pitchMax = Math.max(0.05, 90 * D - fovV / 2)
    const dx = ((r.drag.x - e.clientX) / W) * (fovH / yawMax)
    const dy = ((r.drag.y - e.clientY) / H) * (fovV / pitchMax)
    r.s.look[0] += dx
    r.s.look[1] += dy
    const dt = Math.max(1, now - r.drag.t)
    r.vel = [dx / dt, dy / dt]
    r.drag = { x: e.clientX, y: e.clientY, t: now }
  }
  const onUp = () => (rt.current.drag = null)
  const onKey = (e: React.KeyboardEvent) => {
    const r = rt.current
    const step = 0.08
    if (e.key === 'ArrowLeft') r.s.look[0] -= step
    else if (e.key === 'ArrowRight') r.s.look[0] += step
    else if (e.key === 'ArrowUp') r.s.look[1] -= step
    else if (e.key === 'ArrowDown') r.s.look[1] += step
    else return
    e.preventDefault()
  }
  const full = () => {
    const el = wrap.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen()
    else el.requestFullscreen?.().catch(() => {})
  }

  return (
    <div className={`stage ${loading ? 'is-loading' : ''} ${shown ? 'is-shown' : ''}`} ref={wrap} style={{ backgroundImage: `url(${photoMedia.thumb(photo)})` }}>
      {noGl ? (
        <img className="stage__still" src={photoMedia.thumb(photo)} alt="" />
      ) : (
        <canvas
          ref={canvas}
          className="stage__canvas"
          tabIndex={0}
          role="application"
          aria-label={`${label}. Drag or use the arrow keys to look around.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={onKey}
        />
      )}
      <button className="stage__full tbtn tbtn--icon on-dark" onClick={full} aria-label="Full screen">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      </button>
    </div>
  )
}
