import { useEffect } from 'react'
import type { Toast } from '../lib/progress'

const ICON: Record<Toast['kind'], string> = { level: '▲', mastered: '◆', tier: '↑', trophy: '♛', quest: '✓', goal: '★', year: '⚑', coins: '●' }

export function Toasts({ items, onDone }: { items: Toast[]; onDone: (id: number) => void }) {
  const t = items[0]
  useEffect(() => {
    if (!t) return
    const h = setTimeout(() => onDone(t.id), 2800)
    return () => clearTimeout(h)
  }, [t, onDone])
  if (!t) return null
  return (
    <div className={`toast k-${t.kind}`} role="status" aria-live="polite" onClick={() => onDone(t.id)}>
      <span className="ti">{ICON[t.kind]}</span>
      <div><b>{t.text}</b>{t.sub && <p>{t.sub}</p>}</div>
      {items.length > 1 && <span className="tn">+{items.length - 1}</span>}
    </div>
  )
}
