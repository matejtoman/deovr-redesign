import { useEffect, useRef, useState } from 'react'
import { media, videos, worlds } from '../data/catalog'
import { VideoCard } from '../components/VideoCard'

/* Plans and benefits as published on deovr.com/join, December 2026. */
const plans = [
  { id: 'monthly', name: 'Monthly', price: '$14.99', per: '/ month', was: '$15.99', note: 'Rebills every month', save: 'Save 6%' },
  { id: 'annual', name: 'Annual', price: '$6.99', per: '/ month', was: '$15.99', note: 'Billed as $83.88 a year', save: 'Save 56% vs monthly' },
  { id: 'lifetime', name: 'Lifetime', price: '$149.99', per: 'once', was: '$899.99', note: 'One-time payment', save: 'Save $750' },
] as const

/* counts up once the card scrolls into view */
function Counter({ to }: { to: number }) {
  const el = useRef<HTMLSpanElement>(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    const node = el.current!
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setN(to)
      return
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400)
        setN(Math.round(to * (1 - Math.pow(1 - k, 3))))
        if (k < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }, { threshold: 0.5 })
    io.observe(node)
    return () => io.disconnect()
  }, [to])
  return (
    <span className="feat__count mono" ref={el} aria-label={`More than ${to.toLocaleString('en-US')}`}>
      +{n.toLocaleString('en-US')}
    </span>
  )
}

const wall = videos.slice(0, 24)


const faq = [
  { q: 'Do I need a VR headset?', a: 'No. You can watch on compatible devices without one. A headset gives you the full immersive picture; DeoVR recommends Meta Quest 3 and Quest 3S.' },
  { q: 'Which devices are supported?', a: 'DeoVR works best in the DeoVR app on Quest, Vision Pro, Pico and PC VR.' },
  { q: 'Can I download videos?', a: 'Yes. Premium includes 3 downloads per month for offline viewing.' },
  { q: 'Can I cancel?', a: 'Monthly and Annual plans can be cancelled anytime. Premium stays active until the end of the billing period.' },
]

/* drag the divider: left of it is the frame at 1080p density, right of it the 8K master */
function Compare() {
  const [x, setX] = useState(0.5)
  const box = useRef<HTMLDivElement>(null)
  const set = (clientX: number) => {
    const r = box.current!.getBoundingClientRect()
    setX(Math.max(0.04, Math.min(0.96, (clientX - r.left) / r.width)))
  }
  return (
    <figure className="cmp">
      <div
        className="cmp__box on-dark"
        ref={box}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          set(e.clientX)
        }}
        onPointerMove={(e) => e.buttons && set(e.clientX)}
        style={{ ['--x' as string]: `${x * 100}%` }}
      >
        <img src="media/premium/8k.jpg" alt="Waterfall detail from Clear Mountain Waters at 8K" draggable={false} />
        <img className="cmp__low" src="media/premium/1080.jpg" alt="" draggable={false} />
        <span className="cmp__tag cmp__tag--l mono">1080p</span>
        <span className="cmp__tag cmp__tag--r mono">8K</span>
        <input
          className="cmp__range"
          type="range"
          min={4}
          max={96}
          value={Math.round(x * 100)}
          onChange={(e) => setX(Number(e.target.value) / 100)}
          aria-label="Compare 1080p and 8K"
        />
        <span className="cmp__handle" aria-hidden />
      </div>
      <figcaption>The same frame from Clear Mountain Waters, cut from the 8K master and resampled to 1080p for the left side.</figcaption>
    </figure>
  )
}

export default function Premium() {
  const [plan, setPlan] = useState<(typeof plans)[number]['id']>('annual')
  const chosen = plans.find((p) => p.id === plan)!
  const premium = videos.filter((v) => v.premium).slice(0, 8)
  return (
    <div className="pg prem">
      <section className="prem__hero">
        <div className="prem__copy">
          <span className="prem__kicker">DeoVR Premium</span>
          <h1>The whole library, at the quality it was shot in.</h1>
          <p>Premium VR videos, shows and more from 500+ studios, streamed up to 8K. Drag the line to see what 8K means on a headset.</p>
        </div>
        <Compare />
      </section>

      <section className="pg__block" aria-labelledby="plans-h">
        <div className="shelf__head">
          <h2 id="plans-h">Choose a plan</h2>
          <p className="shelf__note">Prices from deovr.com/join</p>
        </div>
        <div className="plans" role="radiogroup" aria-labelledby="plans-h">
          {plans.map((p) => (
            <button key={p.id} role="radio" aria-checked={plan === p.id} className={`plan ${plan === p.id ? 'is-on' : ''}`} onClick={() => setPlan(p.id)}>
              <span className="plan__top">
                <span className="plan__name">{p.name}</span>
                <span className={`plan__save ${p.id === 'annual' ? 'is-best' : ''}`}>{p.save}</span>
              </span>
              <span className="plan__price">
                {p.price}
                <small>{p.per}</small>
              </span>
              <span className="plan__note">
                <s>{p.was}</s> {p.note}
              </span>
              <span className="plan__dot" aria-hidden />
            </button>
          ))}
        </div>
        <div className="plans__go">
          <a className="btn btn--primary" href="https://deovr.com/join" target="_blank" rel="noreferrer">
            Continue with {chosen.name}, {chosen.price}
            {chosen.per === 'once' ? '' : chosen.per}
          </a>
          <p>Checkout opens on deovr.com. Monthly and Annual cancel anytime.</p>
        </div>
      </section>

      <section className="pg__block" aria-labelledby="perks-h">
        <div className="shelf__head">
          <h2 id="perks-h">What Premium unlocks</h2>
        </div>
        <div className="feat">
          <article className="feat__c feat__c--8k on-dark">
            <video src="media/vr/d6njxk.mp4" muted loop playsInline autoPlay aria-hidden />
            <span className="feat__big" aria-hidden>
              8K
            </span>
            <div className="feat__t">
              <h3>8K streaming</h3>
              <p>The whole Premium library at the resolution it was shot in, with smooth playback.</p>
            </div>
          </article>
          <article className="feat__c feat__c--daily on-dark">
            <div className="feat__wall" aria-hidden>
              {wall.map((v, i) => (
                <img key={v.id + i} src={media.thumb(v)} alt="" loading="lazy" />
              ))}
            </div>
            <Counter to={1000} />
            <div className="feat__t">
              <h3>New every day</h3>
              <p>Over 1,000 videos added in the last 30 days, from 500+ studios.</p>
            </div>
          </article>
          <article className="feat__c feat__c--pt on-dark">
            <img className="feat__room" src="media/ph/mafr0w_t.jpg" alt="" aria-hidden />
            <video className="feat__cut" src="media/pv/gc7hbn.mp4" muted loop playsInline autoPlay aria-hidden />
            <div className="feat__t">
              <h3>Passthrough AI</h3>
              <p>Supported videos step out of the black and into your room.</p>
            </div>
          </article>
          <article className="feat__c feat__c--you on-dark">
            <div className="feat__pills" aria-hidden>
              {[0, 1].map((row) => (
                <div key={row} className={`feat__row ${row ? 'is-rev' : ''}`}>
                  {[...worlds, ...worlds].map((w, i) => (
                    <span key={w.tag + i} className="feat__pill">
                      <img src={`media/w/${w.tag}.jpg`} alt="" loading="lazy" />
                      {w.name}
                    </span>
                  ))}
                </div>
              ))}
            </div>
            <div className="feat__t">
              <h3>Picked for you</h3>
              <p>Recommendations that learn from what you watch, and stay with you on every headset.</p>
            </div>
          </article>
          <ul className="feat__small">
            <li>
              <b className="mono">3</b>
              <span>downloads a month to watch offline</span>
            </li>
            <li>
              <b className="mono">30 GB</b>
              <span>of DriveAI storage for your own videos, in VR</span>
            </li>
            <li>
              <b className="mono">500+</b>
              <span>studios publishing Premium videos</span>
            </li>
          </ul>
        </div>
      </section>

      <section className="pg__block" aria-labelledby="inprem-h">
        <div className="shelf__head">
          <h2 id="inprem-h">In Premium this week</h2>
          <p className="shelf__note">From the picks on the home page</p>
        </div>
        <div className="grid">
          {premium.map((v) => (
            <VideoCard key={v.id} v={v} />
          ))}
        </div>
      </section>

      <section className="pg__block faq" aria-labelledby="faq-h">
        <div className="shelf__head">
          <h2 id="faq-h">Questions</h2>
        </div>
        <div className="faq__list">
          {faq.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
