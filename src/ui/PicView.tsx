import { useEffect, useRef } from 'react'
import { drawPic, PW, PH, type Pic } from '../curriculum/pic'

/** A question's picture, drawn sharp at the screen's pixel density. */
export function PicView({ pic, label }: { pic: Pic; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const draw = () => {
      const w = c.clientWidth || PW, dpr = window.devicePixelRatio || 1
      c.width = Math.round(w * dpr); c.height = Math.round(((w * PH) / PW) * dpr)
      const g = c.getContext('2d')!
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawPic(g, pic, 0, 0, w, (w * PH) / PW)
    }
    draw()
    // emoji and fonts can arrive a moment later
    const t = setTimeout(draw, 300)
    window.addEventListener('resize', draw)
    return () => { clearTimeout(t); window.removeEventListener('resize', draw) }
  }, [pic])
  return <canvas ref={ref} className="picq" role="img" aria-label={label ?? 'Picture for the question'} />
}
