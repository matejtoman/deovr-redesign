import { useMemo, useRef, useState } from 'react'
import { fmtNum, media, trendScore, videos, type Video } from '../data/catalog'
import { FovGlyph, StereoGlyph } from '../components/Icons'
import { useStore } from '../lib/store'

const periods = [
  { id: 'week', label: 'This week', days: 7 },
  { id: 'month', label: 'This month', days: 31 },
  { id: 'year', label: 'This year', days: 366 },
  { id: 'all', label: 'All time', days: Infinity },
] as const
const kinds = [
  { id: 'all', label: 'All formats', test: () => true },
  { id: '180', label: '180°', test: (v: Video) => v.screen === 'immersive' && v.fov === 180 },
  { id: '360', label: '360°', test: (v: Video) => v.fov === 360 },
  { id: 'flat', label: 'Screen', test: (v: Video) => v.screen === 'flat' },
] as const

/* One row of the chart. Hovering plays the preview inside the thumbnail. */
function Row({ v, rank, max }: { v: Video; rank: number; max: number }) {
  const { openQuickView, headset } = useStore()
  const vid = useRef<HTMLVideoElement>(null)
  const perDay = trendScore(v)
  return (
    <li
      className="tr"
      onPointerEnter={(e) => {
        // previews play on mouse hover only; a tap on a phone opens the video instead
        if (e.pointerType !== 'mouse') return
        const el = vid.current
        if (!el || headset || !v.hasPreview) return
        if (!el.src) el.src = media.preview(v)
        el.play().catch(() => {})
      }}
      onPointerLeave={() => vid.current?.pause()}
    >
      <span className={`tr__n ${rank <= 3 ? 'is-top' : ''}`}>{rank}</span>
      <button className="tr__media on-dark" onClick={(e) => openQuickView(v.id, e.currentTarget)} aria-label={`${v.title}. Open details`}>
        <img src={media.thumb(v)} alt="" loading="lazy" />
        <video ref={vid} muted loop playsInline preload="none" aria-hidden onPlaying={(e) => e.currentTarget.classList.add('is-on')} onPause={(e) => e.currentTarget.classList.remove('is-on')} />
        <span className="tr__dur mono">{v.duration}</span>
      </button>
      <div className="tr__text">
        <b>{v.title}</b>
        <span className="tr__ch">
          {v.channel.name}
          {v.ageDays < 3 && <span className="tr__new">New</span>}
          {v.premium && <span className="flag flag--premium">Premium</span>}
        </span>
        <span className="tr__fmt mono">
          <FovGlyph v={v} size={13} />
          {v.screen === 'flat' ? 'Screen' : `${v.fov}°`}
          {v.stereo && (
            <>
              <StereoGlyph size={13} />
              3D
            </>
          )}
          <span>{v.res}</span>
        </span>
      </div>
      <div className="tr__stat">
        <span className="tr__bar" aria-hidden>
          <i style={{ width: `${Math.max(3, (perDay / max) * 100)}%` }} />
        </span>
        <span className="mono">
          {fmtNum(Math.round(perDay))}
          <small> a day</small>
        </span>
        <span className="tr__tot">
          {v.views} views, {v.age}
        </span>
      </div>
    </li>
  )
}

export default function Trending() {
  const [period, setPeriod] = useState<(typeof periods)[number]['id']>('month')
  const [kind, setKind] = useState<(typeof kinds)[number]['id']>('all')
  const list = useMemo(() => {
    const p = periods.find((x) => x.id === period)!
    const k = kinds.find((x) => x.id === kind)!
    return videos
      .filter((v) => v.ageDays <= p.days && k.test(v))
      .sort((a, b) => trendScore(b) - trendScore(a))
      .slice(0, 20)
  }, [period, kind])
  const max = list.length ? trendScore(list[0]) : 1
  return (
    <div className="pg">
      <header className="pg__head">
        <h1>Trending</h1>
        <p>Ranked by views per day since release, so a new video can beat an old classic.</p>
      </header>
      <div className="trbar">
        <div className="feeds" role="tablist" aria-label="Period">
          {periods.map((p) => (
            <button key={p.id} role="tab" aria-selected={period === p.id} className={period === p.id ? 'is-on' : ''} onClick={() => setPeriod(p.id)}>
              {p.label}
              {period === p.id && <span className="feeds__line" />}
            </button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="Format">
          {kinds.map((k) => (
            <button key={k.id} className={`chip ${kind === k.id ? 'is-on' : ''}`} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>
              {k.label}
            </button>
          ))}
        </div>
      </div>
      {list.length ? (
        <ol className="trlist">
          {list.map((v, i) => (
            <Row key={v.id} v={v} rank={i + 1} max={max} />
          ))}
        </ol>
      ) : (
        <p className="pg__empty">Nothing in this format for this period yet. Try a longer period.</p>
      )}
    </div>
  )
}
