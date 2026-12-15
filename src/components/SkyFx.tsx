import { useEffect, useRef, useState } from 'react'

/* Things that happen in the sky behind the globe: a meteor every few seconds, sometimes two,
   and very rarely something that is not a meteor. */
export function SkyFx({ reduced, onUfo }: { reduced: boolean; onUfo: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const [ufo, setUfo] = useState<null | { id: number; top: number; dir: 1 | -1 }>(null)

  useEffect(() => {
    if (reduced) return
    const c = cv.current!
    const ctx = c.getContext('2d')!
    let W = 0, H = 0, dpr = 1
    const resize = () => {
      const r = c.getBoundingClientRect()
      dpr = Math.min(2, devicePixelRatio || 1)
      W = r.width
      H = r.height
      c.width = Math.round(W * dpr)
      c.height = Math.round(H * dpr)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(c)

    type M = { x: number; y: number; vx: number; vy: number; life: number; max: number; len: number; w: number }
    const ms: M[] = []
    let next = performance.now() + 1800
    const spawn = () => {
      const ang = (20 + Math.random() * 30) * (Math.PI / 180) * (Math.random() < 0.5 ? 1 : -1)
      const sp = 0.6 + Math.random() * 0.7
      const dir = ang > 0 ? 1 : -1
      ms.push({
        x: dir > 0 ? Math.random() * W * 0.6 : W * 0.4 + Math.random() * W * 0.6,
        y: Math.random() * H * 0.45,
        vx: Math.cos(Math.abs(ang)) * sp * dir,
        vy: Math.sin(Math.abs(ang)) * sp,
        life: 0,
        max: 700 + Math.random() * 700,
        len: 90 + Math.random() * 120,
        w: 1 + Math.random() * 1.2,
      })
    }
    let raf = 0, last = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(64, now - last)
      last = now
      if (document.hidden) return
      if (now > next) {
        spawn()
        if (Math.random() < 0.18) setTimeout(spawn, 160)
        next = now + 3500 + Math.random() * 6000
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      for (let i = ms.length - 1; i >= 0; i--) {
        const m = ms[i]
        m.life += dt
        m.x += m.vx * dt
        m.y += m.vy * dt
        const k = m.life / m.max
        if (k >= 1) {
          ms.splice(i, 1)
          continue
        }
        const a = Math.sin(k * Math.PI)
        const tx = m.x - (m.vx / Math.hypot(m.vx, m.vy)) * m.len
        const ty = m.y - (m.vy / Math.hypot(m.vx, m.vy)) * m.len
        const g = ctx.createLinearGradient(m.x, m.y, tx, ty)
        g.addColorStop(0, `rgba(255,255,255,${0.95 * a})`)
        g.addColorStop(0.25, `rgba(180,205,255,${0.45 * a})`)
        g.addColorStop(1, 'rgba(180,205,255,0)')
        ctx.strokeStyle = g
        ctx.lineWidth = m.w
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(m.x, m.y)
        ctx.lineTo(tx, ty)
        ctx.stroke()
        ctx.fillStyle = `rgba(255,255,255,${a})`
        ctx.shadowColor = 'rgba(200,220,255,0.9)'
        ctx.shadowBlur = 8
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.w * 0.9, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
      }
    }
    raf = requestAnimationFrame(frame)

    // the rare visitor: first after ~10 s, then every 30 to 60 s
    let uid = 0
    let t = window.setTimeout(function fly() {
      setUfo({ id: ++uid, top: 8 + Math.random() * 30, dir: Math.random() < 0.5 ? 1 : -1 })
      t = window.setTimeout(fly, 30000 + Math.random() * 30000)
    }, 10000)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      clearTimeout(t)
    }
  }, [reduced])

  return (
    <>
      <canvas ref={cv} className="sky" aria-hidden />
      {ufo && (
        <button
          key={ufo.id}
          className={`ufo ${ufo.dir < 0 ? 'ufo--rev' : ''}`}
          style={{ top: `${ufo.top}%` }}
          onAnimationEnd={(e) => e.target === e.currentTarget && setUfo(null)}
          onClick={() => {
            onUfo()
            setUfo(null)
          }}
          aria-label="Unidentified flying object"
        >
          <span className="ufo__jet ufo__jet--dust" aria-hidden />
          <span className="ufo__jet" aria-hidden />
          <svg width="46" height="22" viewBox="0 0 46 22" aria-hidden>
            <ellipse cx="23" cy="9" rx="8" ry="6" fill="rgba(170,220,255,0.55)" stroke="rgba(220,240,255,0.9)" strokeWidth="0.8" />
            <ellipse cx="23" cy="13" rx="22" ry="5.5" fill="#c9c6d8" />
            <ellipse cx="23" cy="12" rx="22" ry="3.2" fill="#ecebf3" />
            <circle className="ufo__l" cx="10" cy="14" r="1.4" fill="#ff5eaa" />
            <circle className="ufo__l ufo__l--2" cx="23" cy="16" r="1.4" fill="#7ee0b5" />
            <circle className="ufo__l ufo__l--3" cx="36" cy="14" r="1.4" fill="#ffd36e" />
          </svg>
        </button>
      )}
    </>
  )
}
