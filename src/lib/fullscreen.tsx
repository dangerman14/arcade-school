import { useEffect, useState } from 'react'

/**
 * Full screen for the whole app (home, lessons and games), so moving between screens stays full screen.
 * Older iPad Safari only has the webkit-prefixed calls; iPhones don't allow it at all (there, adding the
 * app to the Home Screen is the way to hide the browser bars).
 */
type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void; webkitFullscreenEnabled?: boolean }
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void }
const doc = () => document as FsDoc

export const isFull = () => !!(document.fullscreenElement || doc().webkitFullscreenElement)
/** Already without browser bars: installed as an app that opens full screen (browsers also report this while full screen) */
const installedFull = () => !isFull() && typeof matchMedia === 'function' && matchMedia('(display-mode: fullscreen)').matches
export const canFull = () => typeof document !== 'undefined' && !installedFull() && !!(document.fullscreenEnabled || doc().webkitFullscreenEnabled)

export function toggleFull() {
  try {
    if (isFull()) {
      if (document.exitFullscreen) void document.exitFullscreen().catch(() => {})
      else doc().webkitExitFullscreen?.()
      return
    }
    const el = document.documentElement as FsEl
    if (el.requestFullscreen) void el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})
    else el.webkitRequestFullscreen?.()
  } catch { /* not allowed here */ }
}

/** Whether the app is full screen now, kept up to date */
export function useFull(): boolean {
  const [full, setFull] = useState(isFull)
  useEffect(() => {
    const f = () => setFull(isFull())
    document.addEventListener('fullscreenchange', f)
    document.addEventListener('webkitfullscreenchange', f)
    return () => { document.removeEventListener('fullscreenchange', f); document.removeEventListener('webkitfullscreenchange', f) }
  }, [])
  return full
}

/** The button: nothing where full screen isn't possible */
export function FullButton({ short = false }: { short?: boolean }) {
  const full = useFull()
  if (!canFull()) return null
  return (
    <button className="chip" onClick={toggleFull} aria-pressed={full} title={full ? 'Leave full screen' : 'Full screen'}>
      {full ? (short ? '⤡' : '⤡ Exit full') : short ? '⛶' : '⛶ Full screen'}
    </button>
  )
}
