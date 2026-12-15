import { useMemo, useState } from 'react'
import { fmtNum, media, videos, type Video } from '../data/catalog'
import { FovGlyph, StereoGlyph } from '../components/Icons'
import { useStore } from '../lib/store'

type Channel = { slug: string; name: string; logo: string | null; color: string | null; subs: number; videos: Video[]; tags: string[] }

const TAGS: { key: string; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'travel', label: 'Travel' },
  { key: 'city', label: 'Cities' },
  { key: 'nature', label: 'Nature' },
  { key: 'underwater', label: 'Underwater' },
  { key: 'music', label: 'Music' },
  { key: 'film', label: 'Film' },
  { key: 'sports', label: 'Sports' },
]

function channels(): Channel[] {
  const m = new Map<string, Channel>()
  for (const v of videos) {
    const c: Channel = m.get(v.channel.slug) ?? { slug: v.channel.slug, name: v.channel.name, logo: v.channel.logo, color: v.channel.color, subs: v.channel.subs ?? 0, videos: [], tags: [] }
    c.videos.push(v)
    for (const t of v.tags) if (!c.tags.includes(t)) c.tags.push(t)
    m.set(c.slug, c)
  }
  return [...m.values()].sort((a, b) => b.subs - a.subs)
}

/* what a creator shoots, as a format mix: share of 180°, 360° and Screen across their videos here */
function FormatMix({ c }: { c: Channel }) {
  const n = c.videos.length
  const parts = [
    { k: '180°', v: { fov: 180, screen: 'immersive', passthrough: false } as const, n: c.videos.filter((x) => x.screen === 'immersive' && x.fov === 180).length },
    { k: '360°', v: { fov: 360, screen: 'immersive', passthrough: false } as const, n: c.videos.filter((x) => x.fov === 360).length },
    { k: 'Screen', v: { fov: 120, screen: 'flat', passthrough: false } as const, n: c.videos.filter((x) => x.screen === 'flat').length },
  ].filter((p) => p.n > 0)
  const stereo = c.videos.some((x) => x.stereo)
  return (
    <span className="fmix mono" aria-label={`Shoots ${parts.map((p) => p.k).join(', ')}${stereo ? ', in 3D' : ''}`}>
      {parts.map((p) => (
        <span key={p.k} className="fmix__p" title={`${Math.round((p.n / n) * 100)}% ${p.k}`}>
          <FovGlyph v={p.v} size={13} />
          {p.k}
        </span>
      ))}
      {stereo && (
        <span className="fmix__p">
          <StereoGlyph size={13} />
          3D
        </span>
      )}
    </span>
  )
}

function Avatar({ c, size = 'md' }: { c: Channel; size?: 'md' | 'lg' }) {
  return (
    <span className={`chav chav--${size}`} style={{ background: c.color ?? undefined }}>
      {c.logo ? <img src={c.logo} alt="" loading="lazy" /> : c.name.slice(0, 2)}
    </span>
  )
}

export default function Channels() {
  const { notify, openQuickView } = useStore()
  const all = useMemo(channels, [])
  const [tag, setTag] = useState('all')
  const [following, setFollowing] = useState<Set<string>>(() => new Set())
  const spot = all.find((c) => c.slug === 'deovr-originals')!
  const list = all.filter((c) => c.slug !== spot.slug && (tag === 'all' || c.tags.includes(tag)))
  const follow = (c: Channel) =>
    setFollowing((s) => {
      const n = new Set(s)
      if (n.has(c.slug)) {
        n.delete(c.slug)
        notify(`Unfollowed ${c.name}`)
      } else {
        n.add(c.slug)
        notify(`Following ${c.name}. New videos show up in For you.`)
      }
      return n
    })
  const FollowBtn = ({ c, big }: { c: Channel; big?: boolean }) => (
    <button className={`btn ${following.has(c.slug) ? 'btn--glass' : 'btn--primary'} ${big ? '' : 'btn--sm'}`} aria-pressed={following.has(c.slug)} onClick={() => follow(c)}>
      {following.has(c.slug) ? 'Following' : 'Follow'}
    </button>
  )

  return (
    <div className="pg">
      <header className="pg__head">
        <h1>Channels</h1>
        <p>3,676 creators publish on DeoVR. These are the ones behind this week's picks.</p>
      </header>

      <section className="spot on-dark" aria-labelledby="spot-h">
        <img className="spot__bg" src="media/vr/ds75yg.jpg" alt="" />
        <div className="spot__body">
          <span className="spot__kicker">Made by the DeoVR team</span>
          <div className="spot__id">
            <Avatar c={spot} size="lg" />
            <div>
              <h2 id="spot-h">{spot.name}</h2>
              <p className="mono">
                159 videos<span aria-hidden>, </span>
                {fmtNum(spot.subs)} subscribers
              </p>
            </div>
          </div>
          <p className="spot__line">Wildlife, festivals and places filmed for VR from the start: 180°, 3D and up to 8K.</p>
          <div className="spot__act">
            <FollowBtn c={spot} big />
            <a className="btn btn--glass" href="https://deovr.com/channel/deovr-originals" target="_blank" rel="noreferrer">
              Open channel
            </a>
          </div>
        </div>
        <ul className="spot__vids">
          {spot.videos.map((v) => (
            <li key={v.id}>
              <button onClick={(e) => openQuickView(v.id, e.currentTarget)}>
                <img src={media.thumb(v)} alt="" loading="lazy" />
                <span>{v.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="pg__block" aria-labelledby="ch-h">
        <div className="shelf__head">
          <h2 id="ch-h">Creators</h2>
          <p className="shelf__note">Sorted by subscribers. Each card shows what they shoot.</p>
        </div>
        <div className="chips pg__chips" role="group" aria-label="Topic">
          {TAGS.map((t) => (
            <button key={t.key} className={`chip ${tag === t.key ? 'is-on' : ''}`} aria-pressed={tag === t.key} onClick={() => setTag(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
        <ul className="chgrid">
          {list.map((c) => {
            const strip = c.videos.slice(0, 3)
            return (
              <li key={c.slug} className="chcard">
                <button className={`chcard__strip chcard__strip--${strip.length}`} onClick={(e) => openQuickView(strip[0].id, e.currentTarget)} aria-label={`Watch ${strip[0].title} by ${c.name}`}>
                  {strip.map((v) => (
                    <img key={v.id} src={media.thumb(v)} alt="" loading="lazy" />
                  ))}
                </button>
                <div className="chcard__body">
                  <Avatar c={c} />
                  <div className="chcard__text">
                    <a className="chcard__name" href={`https://deovr.com/channel/${c.slug}`} target="_blank" rel="noreferrer">
                      {c.name}
                    </a>
                    <span className="chcard__subs">{c.subs === 0 ? 'New creator' : `${fmtNum(c.subs)} subscribers`}</span>
                  </div>
                  <FollowBtn c={c} />
                </div>
                <FormatMix c={c} />
              </li>
            )
          })}
        </ul>
        {list.length === 0 && <p className="pg__empty">No creators for this topic in this week's picks.</p>}
      </section>
    </div>
  )
}
