import { useEffect, useRef } from 'react'
import { loadImage } from '../lens/lens'
import type { Place } from '../data/places'

/* A real-looking Earth in one fragment shader: NASA Blue Marble by day, Black Marble city lights on the night side,
   drifting clouds, glinting oceans and a blue atmosphere. Pins and labels sit on a 2D canvas above it, using the same maths. */

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uR;
uniform vec2 uRot;
uniform float uTime;
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform sampler2D uFx;
const float PI = 3.14159265;

vec3 toWorld(vec3 n){
  float cp = cos(uRot.y), sp = sin(uRot.y);
  n = vec3(n.x, n.y * cp + n.z * sp, -n.y * sp + n.z * cp);
  float cy = cos(uRot.x), sy = sin(uRot.x);
  return vec3(n.x * cy - n.z * sy, n.y, n.x * sy + n.z * cy);
}
vec2 uvOf(vec3 w, float shift){
  float lat = asin(clamp(w.y, -1.0, 1.0));
  float lon = atan(w.x, w.z) + shift;
  return vec2(fract((lon + PI) / (2.0 * PI)), (PI * 0.5 - lat) / PI);
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 n2 = (p - uRes * 0.5) / uR;
  n2.y = -n2.y;
  float d = length(n2);
  vec3 L = normalize(vec3(-0.8, 0.32, 0.5));
  vec3 atmo = vec3(0.32, 0.58, 1.0);
  if (d > 1.0) {
    float g = exp(-(d - 1.0) * 16.0);
    float lit = 0.3 + 0.7 * clamp(dot(normalize(vec3(n2, 0.0)), L) * 0.5 + 0.5, 0.0, 1.0);
    float a = g * lit * 0.85;
    gl_FragColor = vec4(atmo * a, a);
    return;
  }
  vec3 N = vec3(n2, sqrt(1.0 - d * d));
  vec3 W = toWorld(N);
  vec2 uv = uvOf(W, 0.0);
  vec3 day = texture2D(uDay, uv).rgb;
  vec3 night = texture2D(uNight, uv).rgb;
  float water = texture2D(uFx, uv).g;
  float cloud = texture2D(uFx, uvOf(W, uTime * 0.004)).r;

  float ndl = dot(N, L);
  float dayAmt = smoothstep(-0.12, 0.22, ndl);
  vec3 col = day * (0.035 + 1.15 * max(ndl, 0.0));
  // city lights only: keep the bright points of the night map, tint them sodium-warm
  float li = smoothstep(0.05, 0.3, night.r);
  vec3 lights = vec3(1.0, 0.74, 0.4) * li * 1.5 + day * 0.03;
  col = mix(lights, col, dayAmt);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  col += vec3(0.9, 0.95, 1.0) * pow(max(dot(N, H), 0.0), 60.0) * water * dayAmt * 0.6;
  col = mix(col, vec3(1.0) * (0.1 + 0.95 * max(ndl, 0.0)), cloud * 0.8 * (0.2 + 0.8 * dayAmt));
  float fres = pow(1.0 - N.z, 3.0);
  col += atmo * fres * (0.04 + 0.96 * smoothstep(-0.3, 0.6, ndl)) * 0.95;
  float a = smoothstep(1.0, 1.0 - 1.5 / uR, d);
  gl_FragColor = vec4(mix(atmo * 0.6, col, a), 1.0);
}
`

type Props = { places: Place[]; selected: Place | null; onSelect: (p: Place) => void; reduced: boolean; onSatellite?: () => void }
const D = Math.PI / 180

export function Globe({ places, selected, onSelect, reduced, onSatellite }: Props) {
  const glRef = useRef<HTMLCanvasElement>(null)
  const uiRef = useRef<HTMLCanvasElement>(null)
  const st = useRef({
    rot: [0, 0.4] as [number, number],
    vel: [0, 0] as [number, number],
    drag: null as null | { x: number; y: number; moved: number },
    target: null as null | [number, number],
    hover: null as Place | null,
    idleAt: 0,
    sel: selected,
    places,
    reduced,
    onSelect,
    onSat: onSatellite,
    sat: null as null | { x: number; y: number; vis: boolean },
    spin: 0,
  })
  st.current.sel = selected
  st.current.places = places
  st.current.reduced = reduced
  st.current.onSelect = onSelect
  st.current.onSat = onSatellite

  // fly to the selected place: yaw = -lon, pitch = lat puts it in the middle
  useEffect(() => {
    if (selected) st.current.target = [-selected.lon * D, Math.max(-0.9, Math.min(0.9, selected.lat * D))]
  }, [selected])

  useEffect(() => {
    const cg = glRef.current!, cu = uiRef.current!
    const s = st.current
    const ctx = cu.getContext('2d')!
    const gl = cg.getContext('webgl', { antialias: true, premultipliedAlpha: true })
    let prog: WebGLProgram | null = null
    const tex: WebGLTexture[] = []
    let ready = false
    if (gl) {
      const sh = (type: number, src: string) => {
        const o = gl.createShader(type)!
        gl.shaderSource(o, src)
        gl.compileShader(o)
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o))
        return o
      }
      prog = gl.createProgram()!
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(prog)
      gl.useProgram(prog)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      const loc = gl.getAttribLocation(prog, 'a')
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      // Three texture slots. Start with 1x1 placeholders so the planet can draw as soon as
      // the small day map lands (~80 KB), then swap in sharper maps as they arrive.
      const slot = (i: number, src: TexImageSource | null) => {
        if (!tex[i]) {
          tex[i] = gl.createTexture()!
          gl.activeTexture(gl.TEXTURE0 + i)
          gl.bindTexture(gl.TEXTURE_2D, tex[i])
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        }
        gl.activeTexture(gl.TEXTURE0 + i)
        gl.bindTexture(gl.TEXTURE_2D, tex[i])
        if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))
      }
      ;[0, 1, 2].forEach((i) => slot(i, null))
      gl.uniform1i(gl.getUniformLocation(prog!, 'uDay'), 0)
      gl.uniform1i(gl.getUniformLocation(prog!, 'uNight'), 1)
      gl.uniform1i(gl.getUniformLocation(prog!, 'uFx'), 2)
      const small = Math.min(innerWidth, innerHeight) < 900 || matchMedia('(pointer: coarse)').matches
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
      const big = !small && maxTex >= 4096
      let dayLevel = 0
      const load = (src: string, i: number, level: number) =>
        loadImage(src)
          .then((img) => {
            if (i === 0) {
              if (level < dayLevel) return
              dayLevel = level
            }
            slot(i, img)
            if (i === 0 && !ready) {
              ready = true
              cg.classList.add('is-ready')
            }
          })
          .catch(() => {})
      load('media/globe/day-s.jpg', 0, 1).then(() => {
        load(big ? 'media/globe/day.jpg' : 'media/globe/day-m.jpg', 0, 2)
        load('media/globe/night.jpg', 1, 1)
        load(big ? 'media/globe/fx.jpg' : 'media/globe/fx-m.jpg', 2, 1)
      })
    }
    const U = (n: string) => (gl && prog ? gl.getUniformLocation(prog, n) : null)
    const uRes = U('uRes'), uDpr = U('uDpr'), uR = U('uR'), uRot = U('uRot'), uTime = U('uTime')

    let W = 0, H = 0, dpr = 1
    const resize = () => {
      const r = cg.getBoundingClientRect()
      dpr = Math.min(2, devicePixelRatio || 1)
      W = r.width
      H = r.height
      for (const c of [cg, cu]) {
        c.width = Math.round(W * dpr)
        c.height = Math.round(H * dpr)
      }
      gl?.viewport(0, 0, cg.width, cg.height)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(cg)

    const radius = () => Math.min(W, H) * 0.42
    // world vector of a place, then into view space: view = Rx(pitch) * Ry(yaw)
    const project = (lat: number, lon: number) => {
      const la = lat * D, lo = lon * D
      let x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo)
      const cy = Math.cos(s.rot[0]), sy = Math.sin(s.rot[0])
      ;[x, z] = [x * cy + z * sy, -x * sy + z * cy]
      const cp = Math.cos(s.rot[1]), sp = Math.sin(s.rot[1])
      ;[y, z] = [y * cp - z * sp, y * sp + z * cp]
      const R = radius()
      return { x: W / 2 + x * R, y: H / 2 - y * R, z }
    }

    let raf = 0, last = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(64, now - last)
      last = now
      if (document.hidden) return
      if (s.target) {
        const k = 1 - Math.pow(0.88, dt / 16)
        let dl = s.target[0] - s.rot[0]
        dl = Math.atan2(Math.sin(dl), Math.cos(dl))
        s.rot[0] += dl * k
        s.rot[1] += (s.target[1] - s.rot[1]) * k
        if (Math.abs(dl) < 0.001 && Math.abs(s.target[1] - s.rot[1]) < 0.001) s.target = null
      } else if (!s.drag) {
        s.rot[0] += s.vel[0] * dt
        s.rot[1] = Math.max(-1.2, Math.min(1.2, s.rot[1] + s.vel[1] * dt))
        s.vel[0] *= Math.pow(0.93, dt / 16)
        s.vel[1] *= Math.pow(0.93, dt / 16)
        if (!s.reduced && now - s.idleAt > 4000) s.rot[0] -= 0.00006 * dt
      }
      // easter egg: a double click sends the planet for a quick spin
      if (s.spin > 0) {
        const k = Math.min(s.spin, dt * 0.012)
        s.rot[0] += k
        s.spin -= k
      }
      if (gl && prog && ready) {
        gl.uniform2f(uRes, W, H)
        gl.uniform1f(uDpr, dpr)
        gl.uniform1f(uR, radius())
        gl.uniform2f(uRot, s.rot[0], s.rot[1])
        gl.uniform1f(uTime, s.reduced ? 0 : now / 1000)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      const t = now / 1000
      for (const p of s.places) {
        const q = project(p.lat, p.lon)
        if (q.z <= 0.08) continue
        const on = s.sel === p, hov = s.hover === p
        const rad = (2.6 + Math.sqrt(p.ids.length) * 1.8) * (0.7 + 0.3 * q.z)
        if (on && !s.reduced) {
          const k = (t % 1.8) / 1.8
          ctx.strokeStyle = `rgba(255,94,170,${(1 - k) * 0.9})`
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(q.x, q.y, rad + 3 + k * 18, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.shadowColor = on ? 'rgba(255,94,170,0.95)' : 'rgba(255,255,255,0.9)'
        ctx.shadowBlur = on ? 16 : 10
        ctx.fillStyle = on ? '#ff5eaa' : hov ? '#fff' : `rgba(255,255,255,${0.55 + q.z * 0.45})`
        ctx.beginPath()
        ctx.arc(q.x, q.y, on ? rad + 1.5 : rad, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
        if (on || hov) {
          ctx.font = '600 13px "Mona Sans Variable", system-ui, sans-serif'
          const w = ctx.measureText(p.name).width
          const lx = q.x + rad + 8, ly = q.y - 12
          ctx.fillStyle = 'rgba(8,8,16,0.72)'
          ctx.beginPath()
          ctx.roundRect(lx, ly, w + 16, 24, 12)
          ctx.fill()
          ctx.fillStyle = '#fff'
          ctx.fillText(p.name, lx + 8, ly + 16.5)
        }
      }

      // a small satellite on an inclined orbit, hidden while it passes behind the planet
      {
        const R = radius()
        const th = (s.reduced ? 0.6 : now / 1000) * 0.22
        const I = 0.42
        const r = 1.32
        const x = r * Math.cos(th), y = r * Math.sin(th) * Math.sin(I), z = r * Math.sin(th) * Math.cos(I)
        const vis = z > 0 || Math.hypot(x, y) > 1.02
        const sx = W / 2 + x * R, sy = H / 2 - y * R
        s.sat = { x: sx, y: sy, vis }
        if (vis) {
          const sc = 0.8 + 0.25 * (z / r)
          const ang = Math.atan2(-Math.cos(th) * Math.sin(I), -Math.sin(th)) * 0.3
          ctx.save()
          ctx.translate(sx, sy)
          ctx.rotate(ang)
          ctx.scale(sc, sc)
          ctx.globalAlpha = z < 0 ? 0.55 : 1
          ctx.fillStyle = '#2f5bd6'
          ctx.fillRect(-15, -3.5, 10, 7)
          ctx.fillRect(5, -3.5, 10, 7)
          ctx.strokeStyle = 'rgba(190,210,255,0.8)'
          ctx.lineWidth = 0.6
          for (const ox of [-15, 5]) for (let i = 1; i < 3; i++) ctx.strokeRect(ox + (i * 10) / 3 - 0.3, -3.5, 0.01, 7)
          ctx.fillStyle = '#d9d4c7'
          ctx.fillRect(-5, -4, 10, 8)
          ctx.fillStyle = '#9a8f7a'
          ctx.fillRect(-1, -6.5, 2, 3)
          ctx.globalAlpha = 1
          if (Math.floor(now / 600) % 2 === 0) {
            ctx.fillStyle = '#ff5eaa'
            ctx.shadowColor = '#ff5eaa'
            ctx.shadowBlur = 8
            ctx.beginPath()
            ctx.arc(0, -7, 1.4, 0, Math.PI * 2)
            ctx.fill()
            ctx.shadowBlur = 0
          }
          ctx.restore()
        }
      }
    }
    raf = requestAnimationFrame(frame)

    const pick = (e: PointerEvent) => {
      const b = cu.getBoundingClientRect()
      const x = e.clientX - b.left, y = e.clientY - b.top
      let best: Place | null = null, bd = 18
      for (const p of s.places) {
        const q = project(p.lat, p.lon)
        if (q.z <= 0.08) continue
        const dd = Math.hypot(q.x - x, q.y - y)
        if (dd < bd) {
          bd = dd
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
      cu.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!s.drag) {
        const h = pick(e)
        s.hover = h
        cu.style.cursor = h || onSatellite(e) ? 'pointer' : 'grab'
        return
      }
      const k = 2.4 / Math.max(240, Math.min(W, H))
      const dx = (e.clientX - s.drag.x) * k, dy = (e.clientY - s.drag.y) * k
      s.rot[0] += dx
      s.rot[1] = Math.max(-1.2, Math.min(1.2, s.rot[1] + dy))
      s.vel = [dx / 16, dy / 16]
      s.drag = { x: e.clientX, y: e.clientY, moved: s.drag.moved + Math.abs(dx) + Math.abs(dy) }
      s.idleAt = performance.now()
    }
    const onSatellite = (e: PointerEvent) => {
      if (!s.sat?.vis) return false
      const b = cu.getBoundingClientRect()
      return Math.hypot(s.sat.x - (e.clientX - b.left), s.sat.y - (e.clientY - b.top)) < 20
    }
    let lastTap = 0
    const up = (e: PointerEvent) => {
      const moved = s.drag?.moved ?? 0
      s.drag = null
      // touch has no dblclick here: two quick taps spin the planet
      if (moved < 0.01 && e.pointerType !== 'mouse') {
        const now = performance.now()
        if (now - lastTap < 320) {
          if (!s.reduced) s.spin += Math.PI * 2
          lastTap = 0
          return
        }
        lastTap = now
      }
      if (moved < 0.01 && onSatellite(e)) {
        s.onSat?.()
        return
      }
      if (moved < 0.01) {
        const p = pick(e)
        if (p) s.onSelect(p)
      }
    }
    const cancel = () => (s.drag = null)
    const dbl = () => {
      if (!s.reduced) s.spin += Math.PI * 2
    }
    cu.addEventListener('dblclick', dbl)
    const leave = () => (s.hover = null)
    cu.addEventListener('pointerdown', down)
    cu.addEventListener('pointermove', move)
    cu.addEventListener('pointerup', up)
    cu.addEventListener('pointercancel', cancel)
    cu.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      tex.forEach((t) => gl?.deleteTexture(t))
    }
  }, [])

  return (
    <div className="globe">
      <canvas ref={glRef} className="globe__gl" aria-hidden />
      <canvas ref={uiRef} className="globe__ui" aria-hidden />
    </div>
  )
}
