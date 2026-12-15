import type { SVGProps } from 'react'
import type { Video } from '../data/catalog'

type P = SVGProps<SVGSVGElement> & { size?: number }
const base = (size = 22): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
})

export const IconHome = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" /></svg>
)
export const IconExplore = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></svg>
)
export const IconTrending = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M3.5 17 9 11.5l3.5 3.5 8-8" /><path d="M15 7h5.5v5.5" /></svg>
)
export const IconChannels = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="3.5" y="6.5" width="17" height="13" rx="3" /><path d="M7 3.5h10" /><path d="m10.5 10.5 4 2.5-4 2.5z" /></svg>
)
export const IconPremium = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M7 4.5h10l3.5 5L12 20 3.5 9.5z" /><path d="M3.5 9.5h17M9.5 4.5 12 9.5l2.5-5M12 9.5V20" /></svg>
)
export const IconPhotos = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="m4 17 5-4.5 3.5 3 3-2.5L20 17" /></svg>
)
export const IconSun = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>
)
export const IconMoon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10" /></svg>
)
export const IconLibrary = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="3.5" y="8" width="17" height="12" rx="2.5" /><path d="M6 5h12M8.5 2.5h7" /></svg>
)
export const IconSearch = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
)
export const IconUpload = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9" /><path d="M4.5 15v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" /></svg>
)
export const IconHeadset = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M3 9.5A2.5 2.5 0 0 1 5.5 7h13A2.5 2.5 0 0 1 21 9.5v5a2.5 2.5 0 0 1-2.5 2.5h-3.2l-1.6-2.2a2 2 0 0 0-3.4 0L8.7 17H5.5A2.5 2.5 0 0 1 3 14.5z" />
  </svg>
)
export const IconPlay = ({ size, ...p }: P) => (
  <svg width={size ?? 18} height={size ?? 18} viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M7 4.8v14.4a1 1 0 0 0 1.5.86l12-7.2a1 1 0 0 0 0-1.72l-12-7.2A1 1 0 0 0 7 4.8" fill="currentColor" />
  </svg>
)
export const IconSend = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M3 9.5A2.5 2.5 0 0 1 5.5 7h13A2.5 2.5 0 0 1 21 9.5v5a2.5 2.5 0 0 1-2.5 2.5h-3.2l-1.6-2.2a2 2 0 0 0-3.4 0L8.7 17H5.5A2.5 2.5 0 0 1 3 14.5z" /><path d="M12 2.5v3M10 4l2-1.5L14 4" /></svg>
)
export const IconBookmark = ({ size, filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(size)} {...p}><path d="M6.5 4.5h11v15.5L12 16l-5.5 4z" fill={filled ? 'currentColor' : 'none'} /></svg>
)
export const IconClose = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="m6 6 12 12M18 6 6 18" /></svg>
)
export const IconChevron = ({ size, dir = 'right', ...p }: P & { dir?: 'left' | 'right' | 'down' }) => (
  <svg {...base(size)} {...p} style={{ transform: dir === 'left' ? 'scaleX(-1)' : dir === 'down' ? 'rotate(90deg)' : undefined }}>
    <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
  </svg>
)
export const IconMotion = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M3 8c3 0 3-3 6-3s3 3 6 3 3-3 6-3M3 14c3 0 3-3 6-3s3 3 6 3 3-3 6-3" /><path d="M3 20c3 0 3-3 6-3s3 3 6 3" /></svg>
)
export const IconFlash = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z" /></svg>
)
export const IconCheck = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
)
export const IconDrag = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.6a5 5 0 0 1-4-2l-3-4.2a1.5 1.5 0 0 1 2.3-1.9L9 14.5" /></svg>
)

/* ---------- Format glyphs: field of view as geometry, not text ---------- */

export function FovGlyph({ v, size = 16 }: { v: Pick<Video, 'fov' | 'screen' | 'passthrough'>; size?: number }) {
  const s = size
  if (v.passthrough)
    return (
      <svg width={s * 1.5} height={s} viewBox="0 0 24 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M2 14 A10 10 0 0 1 22 14" strokeDasharray="2.2 2.2" />
        <circle cx="12" cy="10.5" r="2.4" fill="currentColor" stroke="none" />
      </svg>
    )
  if (v.screen === 'flat')
    return (
      <svg width={s * 1.5} height={s} viewBox="0 0 24 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M3 3.5q9 -2 18 0v9q-9 2 -18 0z" />
      </svg>
    )
  if (v.fov === 360)
    return (
      <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="8" cy="8" r="6.2" />
        <ellipse cx="8" cy="8" rx="6.2" ry="2.2" opacity=".55" />
      </svg>
    )
  return (
    <svg width={s * 1.5} height={s} viewBox="0 0 24 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2.5 13.5 A9.5 9.5 0 0 1 21.5 13.5" />
      <path d="M12 13.5V9.5" opacity=".55" />
    </svg>
  )
}

export function StereoGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg width={size * 1.4} height={size} viewBox="0 0 22 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="7.5" cy="8" r="5.2" />
      <circle cx="14.5" cy="8" r="5.2" />
    </svg>
  )
}

export function Wordmark({ height = 20 }: { height?: number }) {
  return (
    <svg height={height} viewBox="36 9 63 16" aria-label="DeoVR" role="img" fill="currentColor">
      <path d="M55.46 13.262q2.657.001 4.007 1.523 1.35 1.524 1.349 4.447v.491h-7.527q0 1.043.645 1.648.645.603 1.605.601 1.451-.001 1.86-1.061h3.334q-.451 1.655-1.79 2.587-1.338.93-3.487.931-1.677 0-2.902-.704v-.003a4.7 4.7 0 0 1-1.88-1.973q-.654-1.269-.653-2.903c0-1.09.21-1.977.633-2.823a4.83 4.83 0 0 1 1.871-2.014q1.238-.746 2.934-.747m11.647 0c1.144 0 2.116.234 2.954.697a4.74 4.74 0 0 1 1.93 1.954q.675 1.257.676 2.893c0 1.09-.224 2.082-.676 2.934a4.75 4.75 0 0 1-1.942 1.982c-.846.472-1.846.704-3.005.704s-2.115-.233-2.953-.696l-.003.003a4.74 4.74 0 0 1-1.932-1.953q-.673-1.258-.675-2.914 0-1.657.675-2.925a4.78 4.78 0 0 1 1.955-1.974q1.278-.706 2.996-.705m11.464 6.442h.04L81.394 9.46h3.885l-4.743 14.62h-3.885L71.784 9.46h4.028zM42.661 9.46q3.067 0 4.793 1.91 1.728 1.915 1.727 5.408c0 2.329-.545 4.146-1.636 5.407q-1.636 1.891-4.683 1.892H36.18V9.46zm50.462 0q2.454.001 3.834 1.093 1.38 1.094 1.38 3.078 0 1.493-.778 2.423t-2.187 1.239v.04q1.146.203 1.739.99.593.788.786 1.738t.275 2.238q.061.818.122 1.164.06.35.247.41v.204H94.72q-.144-.144-.194-.492a9 9 0 0 1-.07-1.022 13 13 0 0 0-.174-1.8 2.5 2.5 0 0 0-.613-1.247q-.48-.532-1.463-.531h-2.289v5.092h-3.68V9.46zm-26.039 6.26c-.721 0-1.3.27-1.698.806q-.593.809-.594 2.32.002 1.513.594 2.32.592.808 1.698.806c.739 0 1.281-.27 1.676-.806q.592-.809.594-2.32-.001-1.511-.594-2.32t-1.676-.807m-27.223 5.355h2.351q3.21 0 3.209-4.294c0-2.863-1.07-4.313-3.209-4.314H39.86zm15.595-5.438c-.642 0-1.13.176-1.514.53q-.572.533-.632 1.535h4.21q0-1.002-.55-1.535-.553-.53-1.514-.53m34.46.346h2.494q1.125 0 1.687-.429.562-.43.562-1.329t-.562-1.329q-.562-.43-1.687-.429h-2.494z" />
    </svg>
  )
}
