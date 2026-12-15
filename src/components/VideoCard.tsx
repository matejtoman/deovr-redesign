import { memo, useEffect, useRef, useState } from 'react'
import { fmtTime, fovLabel, media, TIMELINE_FRAMES, type Video } from '../data/catalog'
import { useStore } from '../lib/store'
import { FovGlyph, IconBookmark, IconFlash, IconMotion, IconPlay, IconSend, StereoGlyph } from './Icons'

let activeStop: (() => void) | null = null

type Props = {
  v: Video
  variant?: 'grid' | 'feature' | 'wide' | 'resume'
  progress?: number
  rank?: number
  eager?: boolean
}

export function SpecPill({ v, small }: { v: Video; small?: boolean }) {
  return (
    <span className={`spec-pill ${small ? 'is-small' : ''}`} title={`${fovLabel(v)}${v.stereo ? ', 3D' : ''}, ${v.res}`}>
      <FovGlyph v={v} size={small ? 12 : 13} />
      <span>{fovLabel(v)}</span>
      {v.stereo && <StereoGlyph size={small ? 11 : 12} />}
      <span className="mono">{v.res}</span>
    </span>
  )
}

function VideoCardBase({ v, variant = 'grid', progress, rank, eager }: Props) {
  const { headset, openQuickView, toggleLater, later, reducedMotion } = useStore()
  const thumbRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const timer = useRef(0)
  const [playing, setPlaying] = useState(false)
  const [scrub, setScrub] = useState<number | null>(null)
  const canHover = useRef(typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches)

  const stop = () => {
    window.clearTimeout(timer.current)
    if (variant === 'feature' && !headset && !reducedMotion) {
      setScrub(null)
      return
    }
    setPlaying(false)
    setScrub(null)
    const el = videoRef.current
    if (el) {
      el.pause()
    }
    const t = thumbRef.current
    if (t) {
      t.style.setProperty('--lx', '0')
      t.style.setProperty('--ly', '0')
    }
  }

  const begin = () => {
    if (!canHover.current || headset) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      if (activeStop && activeStop !== stop) activeStop()
      activeStop = stop
      const el = videoRef.current
      if (!el) return
      if (!el.src) el.src = media.preview(v)
      el.currentTime = 0
      el.play().then(() => setPlaying(true)).catch(() => {})
    }, headset ? 500 : 280)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // the featured tile plays its motion preview while it is on screen
  useEffect(() => {
    if (variant !== 'feature' || reducedMotion || headset) return
    const el = thumbRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        const vid = videoRef.current
        if (!vid) return
        if (e.isIntersecting) {
          if (!vid.src) vid.src = media.preview(v)
          vid.play().then(() => setPlaying(true)).catch(() => {})
        } else vid.pause()
      },
      { threshold: 0.5 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [variant, reducedMotion, headset, v])

  const onMove = (e: React.PointerEvent) => {
    const t = thumbRef.current
    if (!t || e.pointerType !== 'mouse') return
    const r = t.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    if (!headset && !reducedMotion) {
      t.style.setProperty('--lx', String((x - 0.5) * 2))
      t.style.setProperty('--ly', String((y - 0.5) * 2))
    }
    // the lower band of the thumbnail is a scrub zone over the full video timeline
    if (v.hasTimeline && !headset && y > 0.66) setScrub(Math.max(0, Math.min(0.999, x)))
    else if (scrub !== null) setScrub(null)
  }

  const open = (el: HTMLElement) => openQuickView(v.id, el)
  const frame = scrub !== null ? Math.floor(scrub * TIMELINE_FRAMES) : 0
  const saved = later.has(v.id)
  const big = variant === 'feature'
  const comfort = v.motionWarning || v.flashWarning

  return (
    <article
      className={`card card--${variant} ${playing ? 'is-playing' : ''} ${scrub !== null ? 'is-scrubbing' : ''}`}
      onPointerEnter={begin}
      onPointerLeave={stop}
      onFocus={begin}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && stop()}
    >
      {rank !== undefined && (
        <span className="card__rank" aria-hidden>
          {rank}
        </span>
      )}
      <div className="card__media" ref={thumbRef} onPointerMove={onMove}>
        <div className="card__look">
          <img
            src={big || variant === 'wide' ? media.hd(v) : media.thumb(v)}
            alt=""
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
          />
          <video ref={videoRef} muted loop playsInline preload="none" aria-hidden />
        </div>
        {scrub !== null && (
          <div
            className="card__scrub"
            style={{ backgroundImage: `url(${media.timeline(v)})`, backgroundPosition: `${(frame / (TIMELINE_FRAMES - 1)) * 100}% 0` }}
            aria-hidden
          >
            <span className="card__time mono">{fmtTime(scrub * v.durationSec)}</span>
          </div>
        )}
        <SpecPill v={v} small={!big} />
        <span className="card__dur mono">{v.duration}</span>
        {progress !== undefined && (
          <span className="card__progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label="Watched">
            <i style={{ width: `${progress * 100}%` }} />
          </span>
        )}
        {v.hasTimeline && <span className="card__timeline" style={{ ['--s' as string]: scrub ?? 0 }} aria-hidden />}
        <div className="card__quick">
          <button
            className="qbtn"
            aria-label={saved ? `Remove ${v.title} from Watch later` : `Save ${v.title} to Watch later`}
            aria-pressed={saved}
            onClick={() => toggleLater(v.id)}
          >
            <IconBookmark size={18} filled={saved} />
          </button>
          <button className="qbtn" aria-label={`Send ${v.title} to headset`} onClick={(e) => openQuickView(v.id + '#send', e.currentTarget)}>
            <IconSend size={18} />
          </button>
        </div>
        {/* full-card hit area; the quick buttons sit above it */}
        <button className="card__hit" aria-label={`${v.title}. Open details`} onClick={(e) => open(e.currentTarget)} />
        {headset && (
          <a className="card__vr" href={`https://deovr.com/${v.id}`} target="_blank" rel="noreferrer" aria-label={`Play ${v.title} in VR`}>
            <IconPlay size={16} />
            Play in VR
          </a>
        )}
      </div>

      <div className="card__body">
        {variant !== 'resume' && (
          <span className="card__avatar" style={{ background: v.channel.color ?? undefined }}>
            {v.channel.logo ? <img src={v.channel.logo} alt="" loading="lazy" /> : v.channel.name.slice(0, 2)}
          </span>
        )}
        <div className="card__text">
          <h3 className="card__title" title={v.original}>
            {v.title}
          </h3>
          {variant === 'resume' ? (
            <p className="card__meta">{Math.max(1, Math.round((v.durationSec * (1 - (progress ?? 0))) / 60))} min left</p>
          ) : (
            <p className="card__meta">
              <span className="card__ch">{v.channel.name}</span>
              <span>
                {v.views} views<span className="sep" aria-hidden>,</span> {v.age}
              </span>
              {(v.premium || comfort) && (
                <span className="card__flags">
                  {v.premium && <span className="flag flag--premium">Premium</span>}
                  {v.motionWarning && (
                    <span className="flag flag--icon" title="Intense motion: fast camera movement">
                      <IconMotion size={14} />
                      <span className="sr">Intense motion</span>
                    </span>
                  )}
                  {v.flashWarning && (
                    <span className="flag flag--icon" title="Flashing lights">
                      <IconFlash size={14} />
                      <span className="sr">Flashing lights</span>
                    </span>
                  )}
                </span>
              )}
            </p>
          )}
          {big && v.subtitle && <p className="card__sub">{v.subtitle}</p>}
        </div>
      </div>
    </article>
  )
}

export const VideoCard = memo(VideoCardBase)
