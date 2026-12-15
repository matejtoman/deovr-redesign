import { useRef, useState } from 'react'
import { videos } from '../data/catalog'
import { VideoCard } from '../components/VideoCard'
import { IconCheck } from '../components/Icons'

/* Plans and benefits as published on deovr.com/join, December 2026. */
const plans = [
  { id: 'monthly', name: 'Monthly', price: '$14.99', per: '/ month', was: '$15.99', note: 'Rebills every month', save: 'Save 6%' },
  { id: 'annual', name: 'Annual', price: '$6.99', per: '/ month', was: '$15.99', note: 'Billed as $83.88 a year', save: 'Save 56% vs monthly' },
  { id: 'lifetime', name: 'Lifetime', price: '$149.99', per: 'once', was: '$899.99', note: 'One-time payment', save: 'Save $750' },
] as const

const perks = [
  { t: 'The whole Premium library', d: 'Streamed in full quality, up to 8K.' },
  { t: 'New videos every day', d: 'From 500+ studios. Over 1,000 added in the last 30 days.' },
  { t: '3 downloads a month', d: 'Keep videos on your headset and watch offline.' },
  { t: '30 GB of DriveAI storage', d: 'Your own videos, in VR, on every headset.' },
  { t: 'Passthrough AI', d: 'Blend supported videos into the room around you.' },
]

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

      <section className="pg__block perks" aria-labelledby="perks-h">
        <div className="shelf__head">
          <h2 id="perks-h">What you get</h2>
        </div>
        <ul>
          {perks.map((p) => (
            <li key={p.t}>
              <IconCheck size={18} />
              <div>
                <b>{p.t}</b>
                <span>{p.d}</span>
              </div>
            </li>
          ))}
        </ul>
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
