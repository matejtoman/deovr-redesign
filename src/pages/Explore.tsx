import { useMemo, useRef, useState } from 'react'
import { filterDefs, get, media, videos, worlds, type FilterKey, type Video } from '../data/catalog'
import { places, type Place } from '../data/places'
import { Globe } from '../components/Globe'
import { SkyFx } from '../components/SkyFx'
import { VideoCard } from '../components/VideoCard'
import { Worlds } from '../components/Discovery'
import { FovGlyph, StereoGlyph } from '../components/Icons'
import { useStore } from '../lib/store'

const formats: { key: FilterKey; title: string; line: string; v: Pick<Video, 'fov' | 'screen' | 'passthrough'> }[] = [
  { key: '180', title: '180°', line: 'A half sphere in front of you. The most common VR format, usually in 3D.', v: { fov: 180, screen: 'immersive', passthrough: false } },
  { key: '360', title: '360°', line: 'The picture wraps all the way round. Turn around and it keeps going.', v: { fov: 360, screen: 'immersive', passthrough: false } },
  { key: 'flat', title: 'Screen', line: 'A cinema-sized screen floating in VR. Films and shows.', v: { fov: 120, screen: 'flat', passthrough: false } },
  { key: 'passthrough', title: 'Passthrough', line: 'The video sits inside your own room, cut out from its background.', v: { fov: 180, screen: 'immersive', passthrough: true } },
]

type Lens = { kind: 'format'; key: FilterKey } | { kind: 'world'; tag: string } | null

function Row({ v }: { v: Video }) {
  const { openQuickView } = useStore()
  return (
    <li>
      <button className="arow" onClick={(e) => openQuickView(v.id, e.currentTarget)}>
        <img src={media.thumb(v)} alt="" loading="lazy" />
        <span className="arow__t">
          <b>{v.title}</b>
          <span>
            {v.channel.name}, {v.duration}
          </span>
        </span>
        <span className="arow__f mono">
          <FovGlyph v={v} size={13} />
          {v.screen === 'flat' ? 'Screen' : `${v.fov}°`}
          {v.stereo && <StereoGlyph size={13} />}
        </span>
      </button>
    </li>
  )
}

export default function Explore() {
  const { reducedMotion, openQuickView, notify } = useStore()
  const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
  const [place, setPlace] = useState<Place>(places[0])
  const [lens, setLens] = useState<Lens>(null)
  const results = useRef<HTMLDivElement>(null)
  const countries = new Set(places.map((p) => p.country)).size
  const onMap = places.reduce((n, p) => n + p.ids.length, 0)
  const pick = (l: Lens) => {
    setLens(l)
    requestAnimationFrame(() => results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const list = useMemo(() => {
    if (!lens) return []
    if (lens.kind === 'world') return videos.filter((v) => v.tags.includes(lens.tag))
    const def = filterDefs.find((f) => f.key === lens.key)!
    return videos.filter(def.test)
  }, [lens])
  const title = !lens ? '' : lens.kind === 'world' ? worlds.find((w) => w.tag === lens.tag)!.name : formats.find((f) => f.key === lens.key)!.title
  const moon = get('s4997e')

  return (
    <div className="pg">
      <header className="pg__head">
        <h1>Explore</h1>
        <p>
          This week's videos were filmed in {places.length} places across {countries} countries. Spin the globe and step into one.
        </p>
      </header>

      <section className="atlas on-dark" aria-label="Where videos were filmed">
        <SkyFx reduced={reducedMotion} onUfo={() => notify('Unidentified. Most likely a 360° camera drone on its way to 8K.')} />
        <div className="atlas__globe">
          <Globe
            places={places}
            selected={place}
            onSelect={setPlace}
            reduced={reducedMotion}
            onSatellite={() => {
              notify('You caught the DeoVR satellite. It only films the Moon.')
              openQuickView(moon.id)
            }}
          />
          <p className="atlas__hint" aria-hidden>
            Drag to turn the globe. Pins grow with the number of videos. {coarse ? 'Double-tap' : 'Double-click'} for a spin.
          </p>
        </div>
        <div className="atlas__side">
          <p className="atlas__kicker mono">
            {place.country}
            <span aria-hidden>, </span>
            {place.ids.length} {place.ids.length === 1 ? 'video' : 'videos'}
          </p>
          <h2>{place.name}</h2>
          <ul className="atlas__list">
            {place.ids.map((id) => (
              <Row key={id} v={get(id)} />
            ))}
          </ul>
          <div className="atlas__places" role="group" aria-label="All places">
            {places.map((p) => (
              <button key={p.name} className={`chip ${p === place ? 'is-on' : ''}`} aria-pressed={p === place} onClick={() => setPlace(p)}>
                {p.name}
              </button>
            ))}
            <button className="chip atlas__moon" onClick={(e) => openQuickView(moon.id, e.currentTarget)}>
              Off the map: The Moon
            </button>
          </div>
          <p className="atlas__note">{onMap} of {videos.length} videos have a place. Films, games and studio shoots stay off the map.</p>
        </div>
      </section>

      <section className="pg__block" aria-labelledby="fmt-h">
        <div className="shelf__head">
          <h2 id="fmt-h">By format</h2>
          <p className="shelf__note">How the picture surrounds you</p>
        </div>
        <ul className="fmts">
          {formats.map((f) => {
            const n = videos.filter(filterDefs.find((d) => d.key === f.key)!.test).length
            const on = lens?.kind === 'format' && lens.key === f.key
            return (
              <li key={f.key}>
                <button className={`fmt ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => pick(on ? null : { kind: 'format', key: f.key })}>
                  <span className="fmt__glyph">
                    <FovGlyph v={f.v} size={34} />
                  </span>
                  <b>{f.title}</b>
                  <span className="fmt__line">{f.line}</span>
                  <span className="fmt__n mono">{n} {n === 1 ? 'video' : 'videos'}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <Worlds onPick={(tag) => pick({ kind: 'world', tag })} />

      <div ref={results} className="pg__results">
        {lens && (
          <section className="pg__block" aria-labelledby="res-h">
            <div className="shelf__head">
              <h2 id="res-h">{title}</h2>
              <p className="shelf__note">{list.length} {list.length === 1 ? 'video' : 'videos'}</p>
              <button className="tlink shelf__act" onClick={() => setLens(null)}>
                Clear
              </button>
            </div>
            <div className="grid">
              {list.map((v) => (
                <VideoCard key={v.id} v={v} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
