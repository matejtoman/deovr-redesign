import { Wordmark } from './Icons'

export function Footer() {
  return (
  <footer className="foot">
    <div className="foot__brand">
      <Wordmark height={22} />
      <p>Stream up to 8K, 120 fps VR. 180°, 360° and 3D, on every major headset.</p>
      <ul className="foot__devices" aria-label="Available on">
        <li>Meta Quest</li>
        <li>Apple Vision Pro</li>
        <li>Pico</li>
        <li>SteamVR</li>
        <li>Android XR</li>
      </ul>
    </div>
    <nav className="foot__cols" aria-label="Footer">
      <div>
        <h3>Watch</h3>
        <a href="https://deovr.com/videos/trending?period=weekly">Trending</a>
        <a href="https://deovr.com/categories">Categories</a>
        <a href="#/channels">Channels</a>
          <a href="#/photos">Photos</a>
        <a href="#/premium">Premium</a>
      </div>
      <div>
        <h3>Create</h3>
        <a href="https://creator.deovr.com/">Upload</a>
        <a href="https://realitystream.notion.site/DeoVR-Creator-Handbook-11c196379bdc80dd8b2accefa5fc7ed4">Creator handbook</a>
        <a href="https://deovr.com/documentation">Developers</a>
      </div>
      <div>
        <h3>DeoVR</h3>
        <a href="https://deovr.com/app">Get the app</a>
        <a href="https://deovr.com/blog">Blog</a>
        <a href="https://deovr.zendesk.com/hc/en-us">Help</a>
        <a href="https://deovr.com/terms-of-service">Terms</a>
      </div>
    </nav>
    <div className="foot__sign">
      <p>
        A redesign concept by <a href="https://matejtoman.com" target="_blank" rel="noreferrer">Matej Toman</a> for SLR and DeoVR. Built with Claude Code. Videos, thumbnails and previews
        belong to their creators on deovr.com.
      </p>
      <button
        className="tlink"
        onClick={() => {
          try {
            sessionStorage.removeItem('deo.intro')
          } catch {
            /* ignore */
          }
          location.reload()
        }}
      >
        Replay intro
      </button>
    </div>
  </footer>
  )
}
