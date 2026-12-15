import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { continueWatching, feedVideos, feeds, filterDefs, get, heroPicks, media, trendScore, videos, worlds, type Feed, type FilterKey, type Video } from '../data/catalog'
import { useStore } from '../lib/store'
import { VideoCard } from './VideoCard'
import { FovGlyph, IconChevron, IconClose, StereoGlyph } from './Icons'

function FilterGlyph({ k }: { k: FilterKey }) {
  if (k === '180') return <FovGlyph v={{ fov: 180, screen: 'immersive', passthrough: false }} size={13} />
  if (k === '360') return <FovGlyph v={{ fov: 360, screen: 'immersive', passthrough: false }} size={13} />
  if (k === '3d') return <StereoGlyph size={12} />
  if (k === 'flat') return <FovGlyph v={{ fov: 120, screen: 'flat', passthrough: false }} size={13} />
  if (k === 'passthrough') return <FovGlyph v={{ fov: 190, screen: 'immersive', passthrough: true }} size={13} />
  return null
}

export function Shelf({ title, note, children, id, action }: { title: string; note?: ReactNode; children: ReactNode; id?: string; action?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ l: false, r: true })
  const upd = () => {
    const el = ref.current
    if (!el) return
    setEdges({ l: el.scrollLeft > 8, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 8 })
  }
  useEffect(upd, [])
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: 'smooth' })
  return (
    <section className="shelf" id={id} aria-labelledby={id ? `${id}-h` : undefined}>
      <div className="shelf__head">
        <h2 id={id ? `${id}-h` : undefined}>{title}</h2>
        {note && <p className="shelf__note">{note}</p>}
        <div className="shelf__nav">
          {action}
          <button className="rbtn" onClick={() => go(-1)} disabled={!edges.l} aria-label={`Scroll ${title} left`}>
            <IconChevron dir="left" size={18} />
          </button>
          <button className="rbtn" onClick={() => go(1)} disabled={!edges.r} aria-label={`Scroll ${title} right`}>
            <IconChevron size={18} />
          </button>
        </div>
      </div>
      <div className="shelf__track" ref={ref} onScroll={upd}>
        {children}
      </div>
    </section>
  )
}

export function Worlds({ onPick }: { onPick: (tag: string) => void }) {
  const { headset } = useStore()
  return (
    <section className="worlds" id="worlds" aria-labelledby="worlds-h">
      <div className="shelf__head">
        <h2 id="worlds-h">Worlds</h2>
        <p className="shelf__note">Pick a place to be. Every tile is a filter.</p>
      </div>
      <ul className="worlds__grid">
        {worlds.map((w) => {
          const cover = get(w.cover)
          return (
            <li key={w.tag}>
              <button
                className="world"
                onClick={() => onPick(w.tag)}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'mouse') return
                  const vid = e.currentTarget.querySelector('video')
                  if (vid && !headset) {
                    if (!vid.src) vid.src = media.preview(cover)
                    vid.play().catch(() => {})
                  }
                }}
                onPointerLeave={(e) => e.currentTarget.querySelector('video')?.pause()}
              >
                <img src={`media/w/${w.tag}.jpg`} alt="" loading="lazy" />
                <video muted loop playsInline preload="none" aria-hidden onPlaying={(e) => e.currentTarget.classList.add('is-on')} onPause={(e) => e.currentTarget.classList.remove('is-on')} />
                <span className="world__shade" />
                <span className="world__name">{w.name}</span>
                <span className="world__line">{w.line}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const chipGroups: { label: string; keys: FilterKey[] }[] = [
  { label: 'Format', keys: ['180', '360', 'flat', 'passthrough'] },
  { label: 'Depth and resolution', keys: ['3d', '8k'] },
  { label: 'Length and comfort', keys: ['short', 'comfort'] },
]

export default function Discovery() {
  const { reducedMotion } = useStore()
  const [feed, setFeed] = useState<Feed>('for-you')
  const [filters, setFilters] = useState<Set<FilterKey>>(new Set())
  const [world, setWorld] = useState<string | null>(null)
  const [more, setMore] = useState(12)
  const barRef = useRef<HTMLDivElement>(null)
  const sentinel = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { rootMargin: '-73px 0px 0px 0px' })
    if (sentinel.current) io.observe(sentinel.current)
    return () => io.disconnect()
  }, [])

  const scrollToBar = () => {
    const el = sentinel.current
    if (!el) return
    const y = el.getBoundingClientRect().top + scrollY - 72
    const r = el.getBoundingClientRect().top
    if (scrollY > y || r > innerHeight * 0.45) scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  const toggle = (k: FilterKey) => {
    setFilters((s) => {
      const n = new Set(s)
      if (n.has(k)) n.delete(k)
      else {
        n.add(k)
        if (k === '180') n.delete('360')
        if (k === '360') n.delete('180')
      }
      return n
    })
    scrollToBar()
  }

  const pickWorld = (tag: string) => {
    setWorld(tag)
    setFeed('for-you')
    requestAnimationFrame(() => {
      const el = sentinel.current
      if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 72, behavior: reducedMotion ? 'auto' : 'smooth' })
    })
  }

  const filtered = useMemo(() => {
    let list = feedVideos(feed)
    if (world) list = list.filter((v) => v.tags.includes(world))
    for (const k of filters) {
      const d = filterDefs.find((f) => f.key === k)!
      list = list.filter(d.test)
    }
    return list
  }, [feed, filters, world])

  const browsing = feed === 'for-you' && filters.size === 0 && !world
  const worldName = worlds.find((w) => w.tag === world)?.name

  const counts = useMemo(() => {
    const base = feedVideos(feed).filter((v) => !world || v.tags.includes(world))
    const out: Record<string, number> = {}
    for (const f of filterDefs) {
      let l = base.filter(f.test)
      for (const k of filters) if (k !== f.key) l = l.filter(filterDefs.find((d) => d.key === k)!.test)
      out[f.key] = l.length
    }
    return out
  }, [feed, filters, world])

  // For you composition
  const heroIds = new Set(heroPicks.map((p) => p.id))
  const resumeIds = new Set(continueWatching.map((c) => c.id))
  const forYou = videos.filter((v) => v.sections.includes('For You') && !heroIds.has(v.id))
  const featured = get('0mpjdi')
  const fraff = videos.filter((v) => v.sections.some((s) => s.startsWith('FRAFF')))
  const top5 = [...videos].filter((v) => !heroIds.has(v.id)).sort((a, b) => trendScore(b) - trendScore(a)).slice(0, 5)
  // Picked for you: tile shape follows the format. Tall for 180°, a panorama strip for 360°, 16:9 for Screen.
  const top5Ids = new Set(top5.map((v) => v.id))
  const pool = forYou.filter((v) => !top5Ids.has(v.id) && !resumeIds.has(v.id))
  const taken = new Set<string>()
  const take = (list: Video[], test: (v: Video) => boolean) => {
    const v = list.find((x) => !taken.has(x.id) && test(x)) ?? list.find((x) => !taken.has(x.id))!
    taken.add(v.id)
    return v
  }
  const is180 = (v: Video) => v.screen === 'immersive' && v.fov === 180
  const is360 = (v: Video) => v.screen === 'immersive' && v.fov === 360
  const flats = [...pool, ...videos.filter((v) => !heroIds.has(v.id) && !top5Ids.has(v.id) && !v.sections.some((s) => s.startsWith('FRAFF')))]
  const mosaic: { v: Video; slot: string }[] = [
    { v: take(pool, is180), slot: 'tall-a' },
    { v: take(flats, (v) => v.screen === 'flat'), slot: 'screen-a' },
    { v: take(flats, (v) => v.screen === 'flat'), slot: 'screen-b' },
    { v: take(pool, is180), slot: 'tall-b' },
    { v: take(pool, is180), slot: 'small' },
    { v: take(pool, is360), slot: 'strip' },
    { v: take(pool, is180), slot: 's1' },
    { v: take(pool, is360), slot: 's2' },
    { v: take(pool, is180), slot: 's3' },
  ]
  const used = new Set([...forYou.map((v) => v.id), ...taken, featured.id, ...fraff.map((v) => v.id), ...top5.map((v) => v.id), ...heroIds, ...resumeIds])
  const rest = [...videos].filter((v) => !used.has(v.id)).sort((a, b) => trendScore(b) - trendScore(a))

  return (
    <div className="discovery" id="discovery">
      <div ref={sentinel} className="disc-sentinel" aria-hidden />
      <div className={`disc-bar ${stuck ? 'is-stuck' : ''}`} ref={barRef}>
        <div className="disc-bar__top">
          <div className="feeds" role="tablist" aria-label="Feed">
            {feeds.map((f) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={feed === f.id}
                className={feed === f.id ? 'is-on' : ''}
                onClick={() => {
                  setFeed(f.id)
                  setWorld(null)
                  setMore(12)
                  scrollToBar()
                }}
              >
                {f.label}
                {feed === f.id && (reducedMotion ? <span className="feeds__line" /> : <motion.span layoutId="feed-line" className="feeds__line" transition={{ type: 'spring', stiffness: 520, damping: 42 }} />)}
              </button>
            ))}
          </div>
          <span className="disc-bar__count mono" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? 'video' : 'videos'}
          </span>
        </div>
        <div className="chips" role="group" aria-label="Filters">
          {world && (
            <button className="chip is-on is-world" onClick={() => setWorld(null)} aria-label={`Remove ${worldName} filter`}>
              {worldName}
              <IconClose size={14} />
            </button>
          )}
          {chipGroups.map((g) => (
            <div className="chips__group" key={g.label} role="group" aria-label={g.label}>
              {filterDefs
                .filter((f) => g.keys.includes(f.key))
                .map((f) => {
                  const on = filters.has(f.key)
                  const n = counts[f.key]
                  return (
                    <button key={f.key} className={`chip ${on ? 'is-on' : ''}`} aria-pressed={on} disabled={!on && n === 0} onClick={() => toggle(f.key)} title={f.hint || undefined}>
                      <FilterGlyph k={f.key} />
                      {f.label}
                    </button>
                  )
                })}
            </div>
          ))}
        </div>
      </div>

      {browsing ? (
        <div className="foryou">
          <Shelf title="Continue watching" id="library" note="Picks up where you left off, on any device">
            {continueWatching.map((c) => (
              <div className="shelf__item shelf__item--resume" key={c.id}>
                <VideoCard v={get(c.id)} variant="resume" progress={c.progress} />
              </div>
            ))}
          </Shelf>

          <section className="block" aria-labelledby="picked-h">
            <div className="shelf__head">
              <h2 id="picked-h">Picked for you</h2>
              <p className="shelf__note">Because you watch 180° 3D travel</p>
            </div>
            <div className="mosaic-wrap">
              <div className="mosaic">
                <div className="mosaic__slot" data-slot="feature">
                  <VideoCard v={featured} variant="feature" eager />
                </div>
                {mosaic.map(({ v, slot }) => (
                  <div className="mosaic__slot" data-slot={slot} key={v.id}>
                    <VideoCard v={v} variant={slot === 'strip' ? 'strip' : 'tile'} />
                  </div>
                ))}
              </div>
            </div>
          </section>

          <Worlds onPick={pickWorld} />

          <Shelf
            title="Future Reality Film Festival"
            id="fraff"
            note="Short films made for VR. This year's finalists."
            action={
              <button className="tlink" onClick={() => { setFeed('fraff'); scrollToBar() }}>
                See all
              </button>
            }
          >
            {fraff.map((v) => (
              <div className="shelf__item shelf__item--wide" key={v.id}>
                <VideoCard v={v} variant="wide" />
              </div>
            ))}
          </Shelf>

          <section className="block top5" id="trending" aria-labelledby="top5-h">
            <div className="shelf__head">
              <h2 id="top5-h">Top 5 this month</h2>
              <p className="shelf__note">Ranked by views per day since release</p>
            </div>
            <ol className="top5__row">
              {top5.map((v, i) => (
                <li key={v.id}>
                  <span className="top5__n" aria-hidden style={{ ['--img' as string]: `url(${new URL(media.hd(v), location.href).href})` }}>
                    {i + 1}
                  </span>
                  <VideoCard v={v} />
                </li>
              ))}
            </ol>
          </section>

          <section className="block next" aria-labelledby="next-h">
            <div className="shelf__head">
              <h2 id="next-h">Next on DeoVR</h2>
              <p className="shelf__note">Concepts for where discovery grows next</p>
            </div>
            <div className="next__row">
              <article className="next__card">
                <img src="media/w/music.jpg" alt="" loading="lazy" />
                <div>
                  <span className="next__tag">Concept</span>
                  <h3>Watch together</h3>
                  <p>Start any video in sync with friends. Some in a headset, some on a laptop, one shared timeline and voice.</p>
                </div>
              </article>
              <article className="next__card">
                <img src="media/frames-splat.jpg" alt="" loading="lazy" />
                <div>
                  <span className="next__tag">Concept</span>
                  <h3>Step-in scenes</h3>
                  <p>Gaussian splat captures you can walk around in, not only look around. Six degrees of freedom, right in the player.</p>
                </div>
              </article>
              <article className="next__card">
                <img src="media/w/sports.jpg" alt="" loading="lazy" />
                <div>
                  <span className="next__tag">Concept</span>
                  <h3>Live in 180°</h3>
                  <p>Matches, concerts and festivals streamed live from the best seat, with a schedule and reminders on the headset.</p>
                </div>
              </article>
            </div>
          </section>

          <section className="block" aria-labelledby="more-h">
            <div className="shelf__head">
              <h2 id="more-h">More to explore</h2>
            </div>
            <div className="grid">
              {rest.slice(0, more).map((v) => (
                <VideoCard key={v.id} v={v} />
              ))}
            </div>
            {more < rest.length && (
              <button className="btn btn--ghost more" onClick={() => setMore((m) => m + 12)}>
                Show more videos
              </button>
            )}
          </section>
        </div>
      ) : (
        <section className="block results" aria-label="Results">
          <div className="grid">
            <AnimatePresence mode="popLayout" initial={false}>
              {filtered.slice(0, more + 12).map((v: Video) => (
                <motion.div
                  key={v.id}
                  layout={!reducedMotion}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
                  transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                >
                  <VideoCard v={v} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {filtered.length === 0 && (
            <div className="empty">
              <p>No videos match all of these filters.</p>
              <button
                className="btn btn--glass"
                onClick={() => {
                  setFilters(new Set())
                  setWorld(null)
                }}
              >
                Clear filters
              </button>
            </div>
          )}
          {filtered.length > more + 12 && (
            <button className="btn btn--ghost more" onClick={() => setMore((m) => m + 12)}>
              Show more videos
            </button>
          )}
        </section>
      )}
    </div>
  )
}
