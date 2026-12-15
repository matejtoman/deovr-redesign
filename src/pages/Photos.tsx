import { useRef, useState } from 'react'
import { PhotoStage, photoMedia, type Photo } from '../components/PhotoStage'
import { FovGlyph, StereoGlyph } from '../components/Icons'

/* Most watched photos on deovr.com/photos, picked for variety; full panoramas downloaded from the DeoVR CDN. */
const photos: Photo[] = [
  { id: 'lnwppp', title: 'NYC Evening Glow', channel: 'SilverQSY', views: '13.5K', age: '2 years ago', fov: 360, stereo: false, tag: 'City' },
  { id: 'l069vp', title: 'Osanbashi Pier', channel: 'BURARI VR', views: '4.9K', age: '2 years ago', fov: 180, stereo: true, tag: 'Nature' },
  { id: 'sfhf98', title: 'Midtown From Above', channel: 'SilverQSY', views: '7.7K', age: '2 years ago', fov: 360, stereo: false, tag: 'City' },
  { id: 'x3env9', title: 'Above the Clouds at Sunrise', channel: 'simcoemedia', views: '8.4K', age: '2 years ago', fov: 360, stereo: false, ai: true, tag: 'Nature' },
  { id: 'mafr0w', title: 'Manor House Lindley', channel: 'VirtualTourismUK', views: '4.6K', age: '2 years ago', fov: 180, stereo: true, tag: 'Travel' },
  { id: 'a6e1mc', title: 'Above 5th Ave', channel: 'SilverQSY', views: '5K', age: '2 years ago', fov: 360, stereo: false, tag: 'City' },
  { id: 'iqxuts', title: 'Energylandia Hyperion', channel: 'ThemePark360', views: '4.4K', age: '2 years ago', fov: 360, stereo: false, tag: 'Travel' },
]

const fmt = (p: Photo) => (
  <>
    <FovGlyph v={{ fov: p.fov, screen: 'immersive', passthrough: false }} size={14} />
    {p.fov}°{p.stereo && <StereoGlyph size={14} />}
    {p.stereo && '3D'}
  </>
)

export default function Photos() {
  const [cur, setCur] = useState(photos[0])
  const stageRef = useRef<HTMLDivElement>(null)
  return (
    <div className="pg">
      <header className="pg__head">
        <h1>VR Photos</h1>
        <p>8,625 photos you can stand inside. Drag any of them to look around.</p>
      </header>

      <section className="pg__stage" ref={stageRef} aria-label="Photo viewer">
        <PhotoStage photo={cur} label={cur.title} />
        <div className="stage__cap on-dark">
          <span className="stage__fmt mono">{fmt(cur)}</span>
          <h2>{cur.title}</h2>
          <p>
            {cur.channel}
            <span aria-hidden>, </span>
            {cur.views} views{cur.ai && <span className="stage__ai">AI generated</span>}
          </p>
        </div>
        <p className="stage__hint on-dark" aria-hidden>
          {cur.fov === 360 ? 'Drag to turn all the way round' : 'Drag to look across the half sphere'}
        </p>
      </section>

      <section className="pg__block" aria-labelledby="ph-h">
        <div className="shelf__head">
          <h2 id="ph-h">Most viewed</h2>
          <p className="shelf__note">Pick one to open it in the viewer above</p>
        </div>
        <ul className="phgrid">
          {photos.map((p, i) => (
            <li key={p.id} className={`phgrid__i phgrid__i--${i}`}>
              <button
                className={`phtile on-dark ${p.id === cur.id ? 'is-on' : ''}`}
                aria-pressed={p.id === cur.id}
                onClick={() => {
                  setCur(p)
                  stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }}
              >
                <img src={photoMedia.thumb(p)} alt="" loading="lazy" />
                <span className="phtile__fmt mono">{fmt(p)}</span>
                <span className="phtile__body">
                  <b>{p.title}</b>
                  <span>
                    {p.channel}, {p.views} views
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <a className="btn btn--ghost pg__more" href="https://deovr.com/photos?sort=mostWatched" target="_blank" rel="noreferrer">
          Browse all photos on deovr.com
        </a>
      </section>
    </div>
  )
}
