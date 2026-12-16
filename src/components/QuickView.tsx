import { useEffect, useRef, useState } from 'react'
import { fmtNum, fovLabel, get, media, related } from '../data/catalog'
import { useStore } from '../lib/store'
import { FovGlyph, IconBookmark, IconCheck, IconClose, IconFlash, IconMotion, IconPlay, IconSend, StereoGlyph } from './Icons'

function code() {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]
  return `${s.slice(0, 3)} ${s.slice(3)}`
}

function Pairing({ title, onDone, onSent }: { title: string; onDone: () => void; onSent: () => void }) {
  const [c] = useState(code)
  const [state, setState] = useState<'wait' | 'found' | 'sent'>('wait')
  const [left, setLeft] = useState(300)
  useEffect(() => {
    const t1 = window.setTimeout(() => setState('found'), 3600)
    const t2 = window.setTimeout(() => {
      setState('sent')
      onSent()
    }, 5200)
    const iv = window.setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearInterval(iv)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="pair" role="group" aria-label="Send to headset">
      {state !== 'sent' ? (
        <>
          <ol className="pair__steps">
            <li>Put on your headset and open DeoVR.</li>
            <li>
              Go to <b>Settings</b>, then <b>Pair a device</b>.
            </li>
            <li>Enter this code:</li>
          </ol>
          <p className="pair__code mono" aria-label={`Pairing code ${c.split('').join(' ')}`}>
            {c}
          </p>
          <p className="pair__status" aria-live="polite">
            <span className={`dot ${state === 'found' ? 'is-ok' : ''}`} aria-hidden />
            {state === 'wait' ? `Waiting for your headset. Code expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Quest 3 found. Sending…'}
          </p>
        </>
      ) : (
        <div className="pair__done" aria-live="polite">
          <span className="pair__ok">
            <IconCheck size={22} />
          </span>
          <div>
            <p className="pair__doneT">Sent to Quest 3</p>
            <p className="pair__doneS">“{title}” is waiting on your headset. Put it on and press Play.</p>
          </div>
          <button className="btn btn--glass" onClick={onDone}>
            Done
          </button>
        </div>
      )}
      <p className="pair__note">Prototype: pairing is simulated.</p>
    </div>
  )
}

export default function QuickView() {
  const { quickView, qvClosing, closeQuickView, openQuickView, later, toggleLater, markSent } = useStore()
  const panel = useRef<HTMLDivElement>(null)
  const pairRef = useRef<HTMLDivElement>(null)
  const [sending, setSending] = useState(false)
  const [more, setMore] = useState(false)
  const id = quickView?.split('#')[0]
  const v = id ? get(id) : null

  useEffect(() => {
    if (!quickView) return
    setSending(quickView.endsWith('#send'))
    setMore(false)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus())
    return () => {
      document.body.style.overflow = prev
    }
  }, [quickView])

  useEffect(() => {
    if (sending) requestAnimationFrame(() => pairRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }, [sending])

  useEffect(() => {
    if (!quickView) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickView()
      if (e.key === 'Tab' && panel.current) {
        const f = [...panel.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),[tabindex="0"]')]
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          last.focus()
          e.preventDefault()
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus()
          e.preventDefault()
        }
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [quickView, closeQuickView])

  if (!v) return null
  const rel = related(v, 6)
  const saved = later.has(v.id)

  const rows: [string, React.ReactNode][] = [
    [
      'Field of view',
      <span key="Field of view" className="qv__val">
        <FovGlyph v={v} size={14} />
        {v.screen === 'flat' ? 'Screen in VR, about 120°' : v.passthrough ? 'Passthrough, blends into your room' : `${v.fov}°, ${v.fov === 360 ? 'look all the way around' : 'half sphere in front of you'}`}
      </span>,
    ],
    [
      'Depth',
      <span key="Depth" className="qv__val">
        {v.stereo ? <StereoGlyph size={13} /> : null}
        {v.stereo ? '3D stereo, side by side' : '2D, no depth'}
      </span>,
    ],
    ['Resolution', <span key="Resolution" className="qv__val mono">{v.res === 'HD' ? 'HD' : `Up to ${v.res}`}</span>],
    ['Frame rate', <span key="Frame rate" className="qv__val mono">{v.fps ? `${v.fps} fps` : 'Not listed'}</span>],
    ['Length', <span key="Length" className="qv__val mono">{v.duration}</span>],
    [
      'Comfort',
      <span key="Comfort" className="qv__val">
        {!v.motionWarning && !v.flashWarning && 'Comfortable. Steady camera, no flashing lights.'}
        {v.motionWarning && (
          <span className="qv__warn">
            <IconMotion size={15} />
            Intense. Fast camera movement, sit down if you get motion sick.
          </span>
        )}
        {v.flashWarning && (
          <span className="qv__warn">
            <IconFlash size={15} />
            Flashing lights.
          </span>
        )}
      </span>,
    ],
  ]

  return (
    <div className={`qv ${qvClosing ? 'is-closing' : ''}`} role="dialog" aria-modal="true" aria-labelledby="qv-title">
      <div className="qv__scrim" onClick={closeQuickView} />
      <div className="qv__panel" ref={panel}>
        <button className="qv__close" onClick={closeQuickView} aria-label="Close" data-autofocus>
          <IconClose size={20} />
        </button>
        <div className="qv__media" style={{ backgroundImage: `url(${media.thumb(v)})` }}>
          <img src={media.hd(v)} alt="" />

        </div>
        <div className="qv__body">
          <div className="qv__main">
            <a className="qv__ch" href={`https://deovr.com/channel/${v.channel.slug}`} target="_blank" rel="noreferrer">
              <span className="card__avatar">{v.channel.logo ? <img src={v.channel.logo} alt="" /> : v.channel.name.slice(0, 2)}</span>
              <span>
                <b>{v.channel.name}</b>
                {v.channel.subs ? <small>{fmtNum(v.channel.subs)} subscribers</small> : null}
              </span>
            </a>
            <h2 id="qv-title" className="qv__title">
              {v.title}
            </h2>
            {v.subtitle && <p className="qv__sub">{v.subtitle}</p>}
            <p className="qv__stats">
              <span>{v.views} views</span>
              {v.likes ? <span>{fmtNum(v.likes)} likes</span> : null}
              <span>{v.age}</span>
              {v.premium && <span className="flag flag--premium">Premium</span>}
            </p>
            <div className="qv__actions">
              <a className="btn btn--primary" href={`https://deovr.com/${v.id}`} target="_blank" rel="noreferrer">
                <IconPlay size={18} />
                Play
              </a>
              <button className={`btn btn--glass ${sending ? 'is-on' : ''}`} onClick={() => setSending((s) => !s)} aria-expanded={sending}>
                <IconSend size={20} />
                Send to headset
              </button>
              <button className="btn btn--glass btn--icon" onClick={() => toggleLater(v.id)} aria-pressed={saved} aria-label={saved ? 'Remove from Watch later' : 'Save to Watch later'}>
                <IconBookmark size={20} filled={saved} />
              </button>
            </div>
            {sending && (
              <div ref={pairRef}>
                <Pairing title={v.title} onDone={() => setSending(false)} onSent={() => markSent(v.id)} />
              </div>
            )}
            {v.desc && (
              <div className={`qv__desc ${more ? 'is-open' : ''}`}>
                <p>{v.desc}</p>
                {v.desc.length > 220 && (
                  <button className="tlink" onClick={() => setMore((m) => !m)} aria-expanded={more}>
                    {more ? 'Show less' : 'Show more'}
                  </button>
                )}
              </div>
            )}
          </div>
          <dl className="qv__specs" aria-label={`Format: ${fovLabel(v)}`}>
            {rows.map(([k, val]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{val}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="qv__rel">
          <h3>More like this</h3>
          <ul>
            {rel.map((r) => (
              <li key={r.id}>
                <button className="rel" onClick={() => openQuickView(r.id, null)}>
                  <img src={media.thumb(r)} alt="" loading="lazy" />
                  <span className="rel__t">{r.title}</span>
                  <span className="rel__m mono">
                    {fovLabel(r)} {r.stereo ? '3D' : ''} {r.res}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
