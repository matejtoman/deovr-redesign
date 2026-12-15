import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { fovLabel, media, searchVideos, trendScore, videos, worlds } from '../data/catalog'
import { useStore } from '../lib/store'
import { IconSearch } from './Icons'

const suggestions = ['Japan', 'Underwater', 'Athens', '360', 'Venice', 'Moon', 'Hong Kong', 'Short film']

export default function Palette() {
  const { palette, setPalette, openQuickView, reducedMotion } = useStore()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette(!palette)
      } else if (e.key === '/' && !palette && !(e.target as HTMLElement).closest('input,textarea')) {
        e.preventDefault()
        setPalette(true)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [palette, setPalette])

  useEffect(() => {
    if (palette) {
      setQ('')
      setI(0)
      requestAnimationFrame(() => input.current?.focus())
    }
  }, [palette])

  const results = useMemo(() => {
    if (!q.trim()) return [...videos].sort((a, b) => trendScore(b) - trendScore(a)).slice(0, 6)
    return searchVideos(q).slice(0, 8)
  }, [q])
  const channels = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return []
    const seen = new Map<string, (typeof videos)[number]['channel']>()
    for (const v of videos) if (v.channel.name.toLowerCase().includes(t)) seen.set(v.channel.slug, v.channel)
    return [...seen.values()].slice(0, 3)
  }, [q])

  useEffect(() => setI(0), [q])
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [i])

  const choose = (id: string) => {
    setPalette(false)
    requestAnimationFrame(() => openQuickView(id, document.querySelector<HTMLElement>('.search')))
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      setI((x) => Math.min(results.length - 1, x + 1))
      e.preventDefault()
    } else if (e.key === 'ArrowUp') {
      setI((x) => Math.max(0, x - 1))
      e.preventDefault()
    } else if (e.key === 'Enter' && results[i]) {
      choose(results[i].id)
    } else if (e.key === 'Escape') {
      setPalette(false)
    }
  }

  return (
    <AnimatePresence>
      {palette && (
        <motion.div className="pal" role="dialog" aria-modal="true" aria-label="Search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          <div className="pal__scrim" onClick={() => setPalette(false)} />
          <motion.div
            className="pal__box"
            initial={reducedMotion ? false : { y: -12, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 520, damping: 38 }}
          >
            <div className="pal__in">
              <IconSearch size={20} />
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKey}
                placeholder="Places, channels, formats like 360 or 8K"
                aria-label="Search VR videos"
                role="combobox"
                aria-expanded="true"
                aria-controls="pal-list"
                aria-activedescendant={results[i] ? `pal-${results[i].id}` : undefined}
              />
              <kbd className="mono pal__esc">esc</kbd>
              <button className="pal__cancel" onClick={() => setPalette(false)}>
                Cancel
              </button>
            </div>
            {!q && (
              <div className="pal__sugg" aria-label="Suggestions">
                {suggestions.map((s) => (
                  <button key={s} className="chip" onClick={() => setQ(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            <p className="pal__label">{q ? `${results.length ? 'Videos' : 'No videos found'}` : 'Trending now'}</p>
            <ul className="pal__list" id="pal-list" role="listbox" ref={list}>
              {results.map((v, k) => (
                <li key={v.id} id={`pal-${v.id}`} role="option" aria-selected={k === i} onMouseEnter={() => setI(k)} onClick={() => choose(v.id)}>
                  <img src={media.thumb(v)} alt="" />
                  <span className="pal__t">
                    <b>{v.title}</b>
                    <small>
                      {v.channel.name}, {v.views} views
                    </small>
                  </span>
                  <span className="pal__f mono">
                    {fovLabel(v)} {v.stereo ? '3D' : ''} {v.res}
                  </span>
                </li>
              ))}
            </ul>
            {channels.length > 0 && (
              <>
                <p className="pal__label">Channels</p>
                <div className="pal__ch">
                  {channels.map((c) => (
                    <a key={c.slug} href={`https://deovr.com/channel/${c.slug}`} target="_blank" rel="noreferrer">
                      {c.logo && <img src={c.logo} alt="" />}
                      {c.name}
                    </a>
                  ))}
                </div>
              </>
            )}
            {!q && (
              <>
                <p className="pal__label">Worlds</p>
                <div className="pal__worlds">
                  {worlds.map((w) => (
                    <button key={w.tag} className="pal__world on-dark" onClick={() => setQ(w.tag === 'film' ? 'film' : w.name.split(' ')[0])}>
                      <img src={`media/w/${w.tag}.jpg`} alt="" loading="lazy" />
                      <span>{w.name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <p className="pal__foot mono">
              <span>↑↓ move</span>
              <span>enter open</span>
              <span>esc close</span>
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
