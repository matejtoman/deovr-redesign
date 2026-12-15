import { useMemo } from 'react'
import { PutOn } from '../components/PutOn'
import { media, videos } from '../data/catalog'
import { FovGlyph, IconCheck, IconHeadset, IconSend, StereoGlyph, Wordmark } from '../components/Icons'
import { useStore } from '../lib/store'

/* Store links and devices as listed on deovr.com/app, December 2026. */
const headsets = [
  { id: 'quest', name: 'Meta Quest', devices: 'Quest 3 and 3S', href: 'https://vr.meta.me/s/qwmNAuJI8c8CxkL', store: 'Meta Horizon Store', ua: /Quest|OculusBrowser/i },
  { id: 'avp', name: 'Apple Vision Pro', devices: 'visionOS', href: 'https://apps.apple.com/us/app/deovr-hyper-vr-videos/id6746857675', store: 'App Store', ua: /VisionOS|Vision Pro/i },
  { id: 'pico', name: 'Pico', devices: 'Pico 4 Ultra and 4 Pro', href: 'https://store-global.picoxr.com/global/detail/1/7628239608660525061', store: 'Pico Store', ua: /Pico/i },
  { id: 'axr', name: 'Android XR', devices: 'Galaxy XR, XREAL Aura', href: 'https://play.google.com/store/apps/details?id=com.DeoVR.Hyper', store: 'Google Play', ua: /Android.*XR|Galaxy XR/i },
]

const player = [
  { t: 'Every format', d: '180°, 360°, fisheye and flat screen, in 2D or 3D. The player reads the format for you.', glyph: 'fmt' },
  { t: 'Up to 8K at 120 fps', d: 'Streamed at the quality it was shot in, on the headsets that can show it.', glyph: '8k' },
  { t: 'Passthrough', d: 'Supported videos sit in your own room instead of a black void.', glyph: 'pt' },
  { t: 'Send from the web', d: 'Find a video on your laptop, send it, and it is waiting when you put the headset on.', glyph: 'send' },
]

const studio = ['Track views and subscribers', 'Play immersive videos instantly', 'Capture your best moments', 'Upload from glasses or phone']
const awards = [
  'Best Virtual Reality Short, World Film Festival in Cannes',
  'Short Film award, VR Film Festival',
  'Official selection, VR category, Japan World Film Festival',
  'Official selection, VR Fest MX',
]

function Marquee({ items, reverse }: { items: typeof videos; reverse?: boolean }) {
  const { openQuickView } = useStore()
  return (
    <div className={`marq ${reverse ? 'marq--rev' : ''}`}>
      <ul>
        {[...items, ...items].map((v, i) => (
          <li key={v.id + i} aria-hidden={i >= items.length}>
            <button tabIndex={i >= items.length ? -1 : 0} onClick={(e) => openQuickView(v.id, e.currentTarget)}>
              <img src={media.thumb(v)} alt="" loading="lazy" />
              <span>{v.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function GetApp() {
  const here = useMemo(() => headsets.find((h) => h.ua.test(navigator.userAgent)) ?? null, [])
  const rowA = videos.filter((_, i) => i % 2 === 0).slice(0, 16)
  const rowB = videos.filter((_, i) => i % 2 === 1).slice(0, 16)
  return (
    <div className="app">
      <PutOn
        after={
          <div className="puton__end">
            <p className="puton__kicker mono">You are in</p>
            <h2>Every frame, all around you.</h2>
            <button className="btn btn--primary" onClick={() => document.getElementById('download')?.scrollIntoView({ behavior: 'smooth' })}>
              <IconHeadset size={20} />
              Get DeoVR, free
            </button>
          </div>
        }
      >
        <Wordmark height={30} />
        <h1>Put it on.</h1>
        <p>The free player for 55,000+ VR videos, on every major headset.</p>
      </PutOn>

      <section className="app__dl" id="download" aria-labelledby="dl-h">
        <div className="app__dlhead">
          <h2 id="dl-h">Pick your headset</h2>
          <p>{here ? `Looks like you are on ${here.name}. It is the first one below.` : 'Free to download. Sign in once and your library follows you.'}</p>
        </div>
        <ul className="heads">
          {[...headsets].sort((a, b) => (a === here ? -1 : b === here ? 1 : 0)).map((h) => (
            <li key={h.id} className={`head ${h === here ? 'is-here' : ''}`}>
              <span className="head__name">{h.name}</span>
              <span className="head__dev">{h.devices}</span>
              <a className="btn btn--primary btn--sm" href={h.href} target="_blank" rel="noreferrer">
                Get it on {h.store}
              </a>
            </li>
          ))}
          <li className="head head--soon">
            <span className="head__name">Pico Space Pro</span>
            <span className="head__dev">Coming soon</span>
          </li>
        </ul>
        <p className="app__tip">
          <IconSend size={18} />
          Already have a headset on the desk? Open any video here and use Send to headset.
        </p>
      </section>

      <section className="app__lib" aria-labelledby="lib-h">
        <div className="app__libhead">
          <h2 id="lib-h">
            55,000+ videos
          </h2>
          <p>Music, travel, guided tours, nature, adventure and short films. A few from this week:</p>
        </div>
        <Marquee items={rowA} />
        <Marquee items={rowB} reverse />
      </section>

      <section className="pg__block app__player" aria-labelledby="pl-h">
        <div className="shelf__head">
          <h2 id="pl-h">A player made for VR</h2>
        </div>
        <ul>
          {player.map((f) => (
            <li key={f.t}>
              <span className="app__glyph" aria-hidden>
                {f.glyph === 'fmt' && (
                  <>
                    <FovGlyph v={{ fov: 180, screen: 'immersive', passthrough: false }} size={26} />
                    <FovGlyph v={{ fov: 360, screen: 'immersive', passthrough: false }} size={26} />
                    <StereoGlyph size={26} />
                  </>
                )}
                {f.glyph === '8k' && <b className="mono">8K 120</b>}
                {f.glyph === 'pt' && <FovGlyph v={{ fov: 180, screen: 'immersive', passthrough: true }} size={26} />}
                {f.glyph === 'send' && <IconSend size={26} />}
              </span>
              <b>{f.t}</b>
              <span>{f.d}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="pg__block studio on-dark" aria-labelledby="st-h">
        <div className="studio__body">
          <span className="prem__kicker">DeoVR Studio</span>
          <h2 id="st-h">For creators, on your phone. Works with Meta AI glasses.</h2>
          <ul>
            {studio.map((s) => (
              <li key={s}>
                <IconCheck size={18} />
                {s}
              </li>
            ))}
          </ul>
          <div className="studio__btns">
            <a className="btn btn--primary btn--sm" href="https://apps.apple.com/app/id6761536412" target="_blank" rel="noreferrer">
              App Store
            </a>
            <a className="btn btn--glass btn--sm" href="https://play.google.com/store/apps/details?id=com.deovr.mobileapp" target="_blank" rel="noreferrer">
              Google Play
            </a>
          </div>
        </div>
        <div className="studio__phone" aria-hidden>
          <div className="studio__screen">
            <video src={media.preview(videos.find((v) => v.id === '0mpjdi')!)} muted loop playsInline autoPlay />
            <span className="studio__rec mono">REC</span>
          </div>
        </div>
      </section>

      <section className="pg__block awards" aria-labelledby="aw-h">
        <div className="shelf__head">
          <h2 id="aw-h">Creators on DeoVR win festivals</h2>
        </div>
        <ul>
          {awards.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        <a className="btn btn--ghost pg__more" href="https://creator.deovr.com/" target="_blank" rel="noreferrer">
          Become a creator
        </a>
      </section>
    </div>
  )
}
