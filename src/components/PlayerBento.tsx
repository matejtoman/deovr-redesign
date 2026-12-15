import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'

/* "A player made for VR": four cards, each one shows the feature working instead of naming it. */

const modes = [
  { k: '180', label: '180°' },
  { k: '360', label: '360°' },
  { k: 'fish', label: 'Fisheye' },
  { k: 'flat', label: 'Flat screen' },
  { k: '3d', label: '3D side by side' },
] as const
type Mode = (typeof modes)[number]['k']

function useCycle<T>(list: readonly T[], ms: number, on: boolean) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!on) return
    const t = setInterval(() => setI((n) => (n + 1) % list.length), ms)
    return () => clearInterval(t)
  }, [list.length, ms, on])
  return [i, setI] as const
}

function FormatCard({ reduced }: { reduced: boolean }) {
  const [auto, setAuto] = useState(!reduced)
  const [i, setI] = useCycle(modes, 2400, auto)
  const mode: Mode = modes[i].k
  return (
    <li className="pb pb--fmt">
      <div className="pb__stage fmtd" data-mode={mode} aria-hidden>
        <div className="fmtd__frame">
          <video src="media/pv/d6njxk.mp4" muted loop playsInline autoPlay />
          <video src="media/pv/d6njxk.mp4" muted loop playsInline autoPlay />
          <span className="fmtd__vig" />
        </div>
      </div>
      <div className="pb__chips" role="group" aria-label="Formats">
        {modes.map((m, n) => (
          <button
            key={m.k}
            className={`chip ${n === i ? 'is-on' : ''}`}
            aria-pressed={n === i}
            onClick={() => {
              setAuto(false)
              setI(n)
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="pb__t">
        <h3>Every format</h3>
        <p>180°, 360°, fisheye and flat screen, in 2D or 3D. The player reads the format for you.</p>
      </div>
    </li>
  )
}

function ResCard() {
  return (
    <li className="pb pb--8k on-dark">
      <div className="pb__stage res" aria-hidden>
        <b className="res__big">8K</b>
        <div className="res__fps">
          <span className="mono">30 fps</span>
          <i className="res__track">
            <i className="res__dot res__dot--30" />
          </i>
          <span className="mono">120 fps</span>
          <i className="res__track">
            <i className="res__dot" />
          </i>
        </div>
      </div>
      <div className="pb__t">
        <h3>Up to 8K at 120 fps</h3>
        <p>Streamed at the quality it was shot in, on the headsets that can show it.</p>
      </div>
    </li>
  )
}

function PassCard({ reduced }: { reduced: boolean }) {
  const [auto, setAuto] = useState(!reduced)
  const [i, setI] = useCycle([0, 1], 2800, auto)
  const room = i === 1
  return (
    <li className={`pb pb--pt on-dark ${room ? 'is-room' : ''}`}>
      <div className="pb__stage ptd" aria-hidden>
        <img className="ptd__room" src="media/ph/mafr0w_t.jpg" alt="" />
        <video className="ptd__cut" src="media/pv/gc7hbn.mp4" muted loop playsInline autoPlay />
      </div>
      <div className="pb__chips" role="group" aria-label="Background">
        {['Black void', 'Your room'].map((l, n) => (
          <button
            key={l}
            className={`chip ${n === i ? 'is-on' : ''}`}
            aria-pressed={n === i}
            onClick={() => {
              setAuto(false)
              setI(n)
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="pb__t">
        <h3>Passthrough</h3>
        <p>Supported videos sit in your own room instead of a black void.</p>
      </div>
    </li>
  )
}

function SendCard() {
  return (
    <li className="pb pb--send">
      <div className="pb__stage sendd" aria-hidden>
        <svg className="sendd__laptop" viewBox="0 0 120 80" fill="none">
          <rect x="16" y="6" width="88" height="56" rx="5" stroke="currentColor" strokeWidth="2" />
          <rect x="22" y="12" width="76" height="44" rx="2" fill="currentColor" opacity=".08" />
          <path d="M4 66h112l-6 8H10z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <span className="sendd__path" />
        <span className="sendd__fly">
          <span className="sendd__bob">
            <img src="media/v/ds75yg.jpg" alt="" />
          </span>
        </span>
        <svg className="sendd__head" viewBox="0 0 120 80" fill="none">
          <path d="M6 30c0-9 6-15 16-16h76c10 1 16 7 16 16v18c0 10-7 16-16 16H80c-6 0-9-8-20-8s-14 8-20 8H22C12 64 6 58 6 48z" stroke="currentColor" strokeWidth="2" />
          <path d="M6 36H1M114 36h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle className="sendd__led" cx="96" cy="24" r="2.5" />
        </svg>
        <span className="sendd__ok">Ready on your headset</span>
      </div>
      <div className="pb__t">
        <h3>Send from the web</h3>
        <p>Find a video on your laptop, send it, and it is waiting when you put the headset on.</p>
      </div>
    </li>
  )
}

export function PlayerBento() {
  const { reducedMotion } = useStore()
  return (
    <ul className="pbento">
      <FormatCard reduced={reducedMotion} />
      <ResCard />
      <PassCard reduced={reducedMotion} />
      <SendCard />
    </ul>
  )
}

/* Festival laurel, drawn: a stem on an elliptical arc with paired leaves that shrink toward the tip. */
const LEAF = 'M0 0C3.6-3.4 3.8-9.6 0-14C-3.8-9.6-3.6-3.4 0 0Z'
function branch() {
  const cx = 60, cy = 58, rx = 44, ry = 50
  const t0 = 100, t1 = 246, n = 11
  const pt = (t: number) => {
    const r = (t * Math.PI) / 180
    return [cx + rx * Math.cos(r), cy + ry * Math.sin(r), r] as const
  }
  const els = []
  for (let i = 0; i < n; i++) {
    const t = t0 + ((t1 - t0) * (i + 0.6)) / n
    const [x, y, r] = pt(t)
    const phi = (Math.atan2(ry * Math.cos(r), -rx * Math.sin(r)) * 180) / Math.PI
    const th = phi + 90
    const s = 1.15 - (i / n) * 0.5
    els.push(<path key={'o' + i} d={LEAF} transform={`translate(${x} ${y}) rotate(${th - 40}) scale(${s})`} />)
    els.push(<path key={'i' + i} d={LEAF} transform={`translate(${x} ${y}) rotate(${th + 42}) scale(${s * 0.92})`} />)
  }
  const [ex, ey, er] = pt(t1 + 4)
  const phiEnd = (Math.atan2(ry * Math.cos(er), -rx * Math.sin(er)) * 180) / Math.PI
  els.push(<path key="tip" d={LEAF} transform={`translate(${ex} ${ey}) rotate(${phiEnd + 90}) scale(0.6)`} />)
  const [sx, sy] = pt(t0 - 14)
  const [mx, my] = pt(t1 + 4)
  const stem = `M${sx} ${sy} A${rx} ${ry} 0 0 1 ${mx} ${my}`
  return (
    <>
      {els}
      <path d={stem} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </>
  )
}
const BRANCH = branch()

export function Laurel() {
  return (
    <svg className="laurel" viewBox="0 0 120 120" aria-hidden>
      <g fill="currentColor">
        <g>{BRANCH}</g>
        <g transform="translate(120 0) scale(-1 1)">{BRANCH}</g>
      </g>
    </svg>
  )
}
