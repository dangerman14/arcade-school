import { ITEM } from '../engine/rewards'

/** Pixel-art image from /art, optionally recoloured like an in-game skin. */
export function Px({ k, h, hue = 0, sat = 1, className = '', alt = '' }: { k: string; h: number; hue?: number; sat?: number; className?: string; alt?: string }) {
  const filter = hue || sat !== 1 ? `hue-rotate(${hue}deg) saturate(${sat})` : undefined
  return <img src={`./art/${k}.png`} alt={alt} className={'px ' + className} style={{ height: h, filter }} draggable={false} />
}

/** Avatar for a child: avatar item id like av_fox */
export function Avatar({ id, size = 56 }: { id: string; size?: number }) {
  const it = ITEM[id]
  return (
    <span className="avatar" style={{ width: size, height: size }}>
      <Px k={it?.sprite ?? 'av_fox'} h={size * 0.86} />
    </span>
  )
}
