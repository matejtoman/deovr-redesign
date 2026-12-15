import { useEffect, useRef } from 'react'
import { geoEquirectangular, geoOrthographic, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology } from 'topojson-specification'
import land110 from 'world-atlas/land-110m.json'
import type { Place } from '../data/places'

const R = Math.PI / 180

/* Land as a field of dots, computed once by rasterising the land outline into a small equirectangular map */
let DOTS: Float32Array | null = null
function landDots() {
  if (DOTS) return DOTS
  const W = 720, H = 360
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d', { willReadFrequently: true })!
  const topo = land110 as unknown as Topology
  const land = feature(topo, topo.objects.land)
  const path = geoPath(geoEquirectangular().fitSize([W, H], { type: 'Sphere' }), x)
  x.fillStyle = '#fff'
  x.beginPath()
  path(land)
  x.fill()
  const px = x.getImageData(0, 0, W, H).data
  const out: number[] = []
  const step = 1.6
  for (let lat = -84; lat <= 84; lat += step) {
    const n = Math.max(1, Math.round((360 / step) * Math.cos(lat * R)))
    for (let i = 0; i < n; i++) {
      const lon = -180 + (i + 0.5) * (360 / n)
      const sx = Math.floor(((lon + 180) / 360) * W), sy = Math.floor(((90 - lat) / 180) * H)
      if (px[(sy * W + sx) * 4] > 127) {
        // store unit vectors so visibility is a dot product
        out.push(Math.cos(lat * R) * Math.cos(lon * R), Math.cos(lat * R) * Math.sin(lon * R), Math.sin(lat * R))
      }
    }
  }
  DOTS = new Float32Array(out)
  return DOTS
}

type Props = { places: Place[]; selected: Place | null; onSelect: (p: Place) => void; reduced: boolean }

/* A globe you turn by dragging, the way you turn your head in a headset. Pins are where this week's videos were shot. */
export function Globe({ places, selected, onSelect, reduced }: Props) {
  const cv = useRef<HTMLCanvasElement>(null)
  const st = useRef({
    rot: [-20, -25] as [number, number],
    vel: [0, 0] as [number, number],
    drag: null as null | { x: number; y: number; moved: number },
    target: null as null | [number, number],
    hover: null as Place | null,
    idleAt: 0,
    sel: selected,
    places,
    reduced,
  })
  st.current.sel = selected
  st.current.places = places
  st.current.reduced = reduced

  // fly to the selected place
  useEffect(() => {
    if (selected) st.current.target = [-selected.lon, -Math.max(-50, Math.min(50, selected.lat))]
  }, [selected])

  useEffect(() => {
    const c = cv.current!
    const ctx = c.getContext('2d')!
    const dots = landDots()
    const s = st.current
    let raf = 0, last = performance.now(), size = 0, dpr = 1
    const proj = geoOrthographic().clipAngle(90)
    const resize = () => {
      const r = c.getBoundingClientRect()
      dpr = Math.min(2, devicePixelRatio || 1)
      size = r.width
      c.width = Math.round(r.width * dpr)
      c.height = Math.round(r.height * dpr)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(c)

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(64, now - last)
      last = now
      if (document.hidden) return
      if (s.target) {
        const k = 1 - Math.pow(0.86, dt / 16)
        let dl = s.target[0] - s.rot[0]
        dl = ((dl + 540) % 360) - 180
        s.rot[0] += dl * k
        s.rot[1] += (s.target[1] - s.rot[1]) * k
        if (Math.abs(dl) < 0.05 && Math.abs(s.target[1] - s.rot[1]) < 0.05) s.target = null
      } else if (!s.drag) {
        s.rot[0] += s.vel[0] * dt
        s.rot[1] = Math.max(-70, Math.min(70, s.rot[1] + s.vel[1] * dt))
        s.vel[0] *= Math.pow(0.93, dt / 16)
        s.vel[1] *= Math.pow(0.93, dt / 16)
        if (!s.reduced && now - s.idleAt > 4000) s.rot[0] += 0.004 * dt
      }
      const W = c.width / dpr, H = c.height / dpr
      const r = Math.min(W, H) * 0.47
      proj.scale(r).translate([W / 2, H / 2]).rotate([s.rot[0], s.rot[1], 0])
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)

      // sphere: a dark glass ball with a lit rim
      const g = ctx.createRadialGradient(W / 2 - r * 0.35, H / 2 - r * 0.4, r * 0.1, W / 2, H / 2, r)
      g.addColorStop(0, 'rgba(70,64,110,0.55)')
      g.addColorStop(0.7, 'rgba(22,20,38,0.9)')
      g.addColorStop(1, 'rgba(10,9,18,1)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'
      ctx.lineWidth = 1
      ctx.stroke()

      // land dots, brighter toward the viewer
      const l0 = -s.rot[0] * R, p0 = -s.rot[1] * R
      const cx = Math.cos(p0) * Math.cos(l0), cy = Math.cos(p0) * Math.sin(l0), cz = Math.sin(p0)
      const ds = Math.max(1.1, r / 260)
      for (let i = 0; i < dots.length; i += 3) {
        const f = dots[i] * cx + dots[i + 1] * cy + dots[i + 2] * cz
        if (f <= 0.02) continue
        const lat = Math.asin(dots[i + 2]) / R, lon = Math.atan2(dots[i + 1], dots[i]) / R
        const q = proj([lon, lat])
        if (!q) continue
        ctx.fillStyle = `rgba(214,208,240,${(0.18 + f * 0.62).toFixed(3)})`
        ctx.fillRect(q[0] - ds / 2, q[1] - ds / 2, ds, ds)
      }

      // pins
      const t = now / 1000
      for (const p of s.places) {
        const v = [Math.cos(p.lat * R) * Math.cos(p.lon * R), Math.cos(p.lat * R) * Math.sin(p.lon * R), Math.sin(p.lat * R)]
        const f = v[0] * cx + v[1] * cy + v[2] * cz
        if (f <= 0.05) continue
        const q = proj([p.lon, p.lat])
        if (!q) continue
        const on = s.sel === p, hov = s.hover === p
        const rad = 3 + Math.sqrt(p.ids.length) * 2.2
        if (on && !s.reduced) {
          const k = (t % 1.6) / 1.6
          ctx.strokeStyle = `rgba(255,94,170,${(1 - k) * 0.8})`
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(q[0], q[1], rad + k * 16, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.fillStyle = on ? '#ff5eaa' : hov ? '#fff' : `rgba(255,255,255,${0.55 + f * 0.4})`
        ctx.shadowColor = on ? 'rgba(255,94,170,0.9)' : 'rgba(255,255,255,0.6)'
        ctx.shadowBlur = on ? 14 : 8
        ctx.beginPath()
        ctx.arc(q[0], q[1], on ? rad + 1.5 : rad, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
        if (on || hov) {
          ctx.font = '600 13px "Mona Sans Variable", system-ui, sans-serif'
          const w = ctx.measureText(p.name).width
          const lx = q[0] + rad + 8, ly = q[1] - 12
          ctx.fillStyle = 'rgba(10,9,18,0.72)'
          ctx.beginPath()
          ctx.roundRect(lx, ly, w + 16, 24, 12)
          ctx.fill()
          ctx.fillStyle = '#fff'
          ctx.fillText(p.name, lx + 8, ly + 16.5)
        }
      }
    }
    raf = requestAnimationFrame(frame)

    const pick = (e: PointerEvent) => {
      const b = c.getBoundingClientRect()
      const x = e.clientX - b.left, y = e.clientY - b.top
      let best: Place | null = null, bd = 18
      const l0 = -s.rot[0] * R, p0 = -s.rot[1] * R
      const cx = Math.cos(p0) * Math.cos(l0), cy = Math.cos(p0) * Math.sin(l0), cz = Math.sin(p0)
      for (const p of s.places) {
        const f = Math.cos(p.lat * R) * Math.cos(p.lon * R) * cx + Math.cos(p.lat * R) * Math.sin(p.lon * R) * cy + Math.sin(p.lat * R) * cz
        if (f <= 0.05) continue
        const q = proj([p.lon, p.lat])
        if (!q) continue
        const d = Math.hypot(q[0] - x, q[1] - y)
        if (d < bd) {
          bd = d
          best = p
        }
      }
      return best
    }
    const down = (e: PointerEvent) => {
      s.drag = { x: e.clientX, y: e.clientY, moved: 0 }
      s.target = null
      s.vel = [0, 0]
      s.idleAt = performance.now()
      c.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!s.drag) {
        const h = pick(e)
        s.hover = h
        c.style.cursor = h ? 'pointer' : 'grab'
        return
      }
      const k = 180 / Math.max(200, size)
      const dx = (e.clientX - s.drag.x) * k, dy = (e.clientY - s.drag.y) * k
      s.rot[0] += dx
      s.rot[1] = Math.max(-70, Math.min(70, s.rot[1] - dy))
      s.vel = [dx / 16, -dy / 16]
      s.drag = { x: e.clientX, y: e.clientY, moved: s.drag.moved + Math.abs(dx) + Math.abs(dy) }
      s.idleAt = performance.now()
    }
    const up = (e: PointerEvent) => {
      const moved = s.drag?.moved ?? 0
      s.drag = null
      if (moved < 2) {
        const p = pick(e)
        if (p) onSelect(p)
      }
    }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', () => (s.drag = null))
    c.addEventListener('pointerleave', () => (s.hover = null))
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <canvas ref={cv} className="globe" aria-hidden />
}
