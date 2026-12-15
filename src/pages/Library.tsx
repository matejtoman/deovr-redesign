import { continueWatching, get, media, videos } from '../data/catalog'
import { VideoCard } from '../components/VideoCard'
import { IconSend } from '../components/Icons'
import { useStore } from '../lib/store'
import { Avatar, channels } from './Channels'

function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  return `${Math.round(h / 24)} d ago`
}

export default function Library() {
  const { later, sent, following, openQuickView, toggleFollow } = useStore()
  const saved = [...later].map(get).filter(Boolean)
  const follows = channels().filter((c) => following.has(c.slug))
  const ideas = videos.filter((v) => v.topPick && !later.has(v.id)).slice(0, 4)
  const stats = [
    { id: 'lib-resume', n: continueWatching.length, label: 'In progress' },
    { id: 'lib-later', n: saved.length, label: 'Watch later' },
    { id: 'lib-sent', n: sent.length, label: 'Sent to headset' },
    { id: 'lib-follow', n: follows.length, label: 'Following' },
  ]
  return (
    <div className="pg">
      <header className="pg__head">
        <h1>Library</h1>
        <p>What you started, saved and sent to your headset, in one place.</p>
      </header>

      <nav className="libstats" aria-label="Library sections">
        {stats.map((s) => (
          <a key={s.id} href={`#/library`} onClick={(e) => {
            e.preventDefault()
            document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }}>
            <b>{s.n}</b>
            <span>{s.label}</span>
          </a>
        ))}
      </nav>

      <section className="pg__block" id="lib-resume" aria-labelledby="lr-h">
        <div className="shelf__head">
          <h2 id="lr-h">Continue watching</h2>
          <p className="shelf__note">Picks up where you left off, on any device</p>
        </div>
        <div className="grid">
          {continueWatching.map((c) => (
            <VideoCard key={c.id} v={get(c.id)} variant="resume" progress={c.progress} />
          ))}
        </div>
      </section>

      <section className="pg__block" id="lib-later" aria-labelledby="ll-h">
        <div className="shelf__head">
          <h2 id="ll-h">Watch later</h2>
          <p className="shelf__note">{saved.length ? `${saved.length} saved` : 'Nothing saved yet'}</p>
        </div>
        {saved.length ? (
          <div className="grid">
            {saved.map((v) => (
              <VideoCard key={v.id} v={v} />
            ))}
          </div>
        ) : (
          <div className="libempty">
            <p>Open any video and press Save to keep it here. A few top picks to start with:</p>
            <div className="grid">
              {ideas.map((v) => (
                <VideoCard key={v.id} v={v} />
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="pg__block" id="lib-sent" aria-labelledby="ls-h">
        <div className="shelf__head">
          <h2 id="ls-h">On your headset</h2>
          <p className="shelf__note">Videos you sent with Send to headset. Prototype: pairing is simulated.</p>
        </div>
        {sent.length ? (
          <ul className="sentlist">
            {sent.map((s) => {
              const v = get(s.id)
              return (
                <li key={s.id}>
                  <button onClick={(e) => openQuickView(v.id, e.currentTarget)}>
                    <img src={media.thumb(v)} alt="" loading="lazy" />
                    <span className="sentlist__t">
                      <b>{v.title}</b>
                      <span>
                        Quest 3, {ago(s.at)}
                      </span>
                    </span>
                    <span className="sentlist__s mono">Ready to play</span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="libempty libempty--row">
            <IconSend size={22} />
            <p>Open a video and choose Send to headset. It appears here and waits in DeoVR on your headset.</p>
          </div>
        )}
      </section>

      <section className="pg__block" id="lib-follow" aria-labelledby="lf-h">
        <div className="shelf__head">
          <h2 id="lf-h">Following</h2>
          <p className="shelf__note">{follows.length ? `${follows.length} creators` : 'No creators yet'}</p>
        </div>
        {follows.length ? (
          <ul className="follows">
            {follows.map((c) => (
              <li key={c.slug}>
                <button className="follows__media on-dark" onClick={(e) => openQuickView(c.videos[0].id, e.currentTarget)}>
                  <img src={media.thumb(c.videos[0])} alt="" loading="lazy" />
                  <span>Latest: {c.videos[0].title}</span>
                </button>
                <div className="follows__body">
                  <Avatar c={c} />
                  <b>{c.name}</b>
                  <button className="btn btn--glass btn--sm" onClick={() => toggleFollow(c.slug, c.name)}>
                    Following
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="libempty libempty--row">
            <p>
              Follow creators on <a href="#/channels">Channels</a> and their new videos collect here.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
