import raw from './catalog.json'

export type Channel = {
  slug: string
  name: string
  logo: string | null
  color: string | null
  subs: number | null
}

export type Video = {
  id: string
  title: string
  subtitle: string | null
  original: string
  duration: string
  durationSec: number
  channel: Channel
  age: string
  ageDays: number
  views: string
  viewsNum: number
  likes: number | null
  comments: number
  premium: boolean
  topPick: boolean
  featured: boolean
  sections: string[]
  screen: 'immersive' | 'flat'
  fov: number
  stereo: boolean
  res: string
  fps: number | null
  passthrough: boolean
  motionWarning: boolean
  flashWarning: boolean
  tags: string[]
  desc: string | null
  hasTimeline: boolean
  hasPreview: boolean
}

export const videos = (raw as { videos: Video[] }).videos.map((v) => ({ ...v, duration: v.duration.replace(/^0(?=\d:)/, '') }))

export const byId = new Map(videos.map((v) => [v.id, v]))
export const get = (id: string) => byId.get(id)!

export const media = {
  thumb: (v: Video) => `media/v/${v.id}.jpg`,
  hd: (v: Video) => `media/hd/${v.id}.jpg`,
  preview: (v: Video) => `media/pv/${v.id}.mp4`,
  timeline: (v: Video) => `media/tl/${v.id}.jpg`,
}

export const TIMELINE_FRAMES = 20

/* Hero picks: real VR180 footage from each video, cut to a 12 s seamless loop.
   equirect clips are a 120° x 100° crop of the left eye, so the camera can turn inside them. */
export type HeroPick = { id: string; line: string; kicker: string; mode: 0 | 1; aspect: number; lon: number; lat: number }
const D = Math.PI / 180
export const heroPicks: HeroPick[] = [
  { id: 'd6njxk', kicker: 'Top pick', line: 'An FPV drone flight over a cascading waterfall and emerald valleys.', mode: 1, aspect: 1.2, lon: 60 * D, lat: 50 * D },
  { id: 's4997e', kicker: 'Most watched in Space', line: 'Stand on the lunar surface in 8K, 180° and 3D. Ten quiet minutes.', mode: 1, aspect: 1.2, lon: 60 * D, lat: 50 * D },
  { id: 'ds75yg', kicker: 'DeoVR Original', line: 'A giant tortoise grazing in the Galápagos highlands. Turn your head and the forest keeps going.', mode: 1, aspect: 1.2, lon: 60 * D, lat: 50 * D },
  { id: 'w4fa5o', kicker: 'Top pick', line: 'Feet away from a research submarine on a Caribbean reef.', mode: 1, aspect: 1.2, lon: 60 * D, lat: 50 * D },
]
export const heroMedia = {
  poster: (id: string) => `media/vr/${id}.jpg`,
  video: (id: string) => `media/vr/${id}.mp4`,
}

export const continueWatching: { id: string; progress: number }[] = [
  { id: 'kp6s24', progress: 0.62 },
  { id: 'agor3k', progress: 0.3 },
  { id: 'yi9znb', progress: 0.81 },
  { id: 'yq345s', progress: 0.16 },
]

export type Feed = 'for-you' | 'new' | 'trending' | 'top-picks' | 'fraff'

export const feeds: { id: Feed; label: string }[] = [
  { id: 'for-you', label: 'For you' },
  { id: 'new', label: 'New' },
  { id: 'trending', label: 'Trending' },
  { id: 'top-picks', label: 'Top picks' },
  { id: 'fraff', label: 'FRAFF' },
]

export type FilterKey = '180' | '360' | '3d' | '8k' | 'flat' | 'passthrough' | 'short' | 'comfort'

export const filterDefs: { key: FilterKey; label: string; test: (v: Video) => boolean; hint: string }[] = [
  { key: '180', label: '180°', test: (v) => v.screen === 'immersive' && v.fov === 180, hint: 'Half sphere in front of you' },
  { key: '360', label: '360°', test: (v) => v.fov === 360, hint: 'Look all the way around' },
  { key: '3d', label: '3D', test: (v) => v.stereo, hint: 'Stereo, real depth' },
  { key: '8k', label: '8K', test: (v) => v.res === '8K', hint: 'Sharpest available' },
  { key: 'flat', label: 'Screen', test: (v) => v.screen === 'flat', hint: 'Cinema screen in VR' },
  { key: 'passthrough', label: 'Passthrough', test: (v) => v.passthrough, hint: 'Blends into your room' },
  { key: 'short', label: 'Under 10 min', test: (v) => v.durationSec < 600, hint: '' },
  { key: 'comfort', label: 'Comfortable', test: (v) => !v.motionWarning && !v.flashWarning, hint: 'No intense motion or flashing lights' },
]

export const trendScore = (v: Video) => v.viewsNum / Math.max(1, Math.pow(v.ageDays + 2, 0.8))

export function feedVideos(feed: Feed): Video[] {
  const all = [...videos]
  switch (feed) {
    case 'new':
      return all.sort((a, b) => a.ageDays - b.ageDays)
    case 'trending':
      return all.sort((a, b) => trendScore(b) - trendScore(a))
    case 'top-picks':
      return all.filter((v) => v.topPick).sort((a, b) => trendScore(b) - trendScore(a))
    case 'fraff':
      return all.filter((v) => v.sections.some((s) => s.startsWith('FRAFF')))
    default:
      return all
  }
}

/* covers are clean frames from each world's preview clip, so no baked-in thumbnail text */
export const worlds: { tag: string; name: string; cover: string; line: string }[] = [
  { tag: 'city', name: 'Cities', cover: '531g32', line: 'Street level, day and night' },
  { tag: 'nature', name: 'Nature', cover: 'wgp2ar', line: 'Wildlife, valleys, quiet places' },
  { tag: 'underwater', name: 'Underwater', cover: '2zur14', line: 'Reefs, sharks, open blue' },
  { tag: 'travel', name: 'Travel', cover: 'yq345s', line: 'Whole trips, start to finish' },
  { tag: 'music', name: 'Music & dance', cover: '79qu73', line: 'Front row, every time' },
  { tag: 'film', name: 'Films', cover: '4az6f7', line: 'Short films made for VR' },
  { tag: 'sports', name: 'Sports', cover: 'gzfxdh', line: 'Pitchside and in the air' },
  { tag: 'space', name: 'Space', cover: 's4997e', line: 'The Moon, up close' },
]

export function related(v: Video, n = 4) {
  return videos
    .filter((x) => x.id !== v.id)
    .map((x) => ({ x, s: x.tags.filter((t) => v.tags.includes(t)).length * 3 + (x.channel.slug === v.channel.slug ? 2 : 0) + (x.fov === v.fov ? 1 : 0) }))
    .sort((a, b) => b.s - a.s || b.x.viewsNum - a.x.viewsNum)
    .slice(0, n)
    .map((a) => a.x)
}

export function fmtNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`
  return String(n)
}

export function fmtTime(sec: number) {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
}

export function fovLabel(v: Video) {
  if (v.passthrough) return 'Passthrough'
  if (v.screen === 'flat') return 'Screen'
  return `${v.fov}°`
}

export function searchVideos(q: string) {
  const t = q.trim().toLowerCase()
  if (!t) return []
  const words = t.split(/\s+/)
  return videos
    .map((v) => {
      const hay = `${v.title} ${v.subtitle ?? ''} ${v.original} ${v.channel.name} ${v.tags.join(' ')} ${v.res} ${v.fov}° ${v.stereo ? '3d' : ''}`.toLowerCase()
      let s = 0
      for (const w of words) {
        if (!hay.includes(w)) return { v, s: -1 }
        if (v.title.toLowerCase().startsWith(w)) s += 5
        else if (v.title.toLowerCase().includes(w)) s += 3
        else s += 1
      }
      return { v, s: s + Math.log10(v.viewsNum + 1) * 0.3 }
    })
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((r) => r.v)
}
