import type { Progress } from '../lib/progress'
import type { Screen } from '../App'
import { TROPHIES } from '../engine/rewards'
import { TopBar } from './Hub'

export function Trophies({ p, go }: { p: Progress; go: (s: Screen) => void }) {
  const have = p.fam.trophies[p.childId] ?? []
  const s = p.child.stats
  return (
    <div className="page trophies">
      <TopBar p={p} go={go} back />
      <h1 className="title">Trophies</h1>
      <div className="statrow">
        <div><b>{s.correct ?? 0}</b><span>correct answers</span></div>
        <div><b>{s.stars ?? 0}</b><span>stars</span></div>
        <div><b>{s.mastered ?? 0}</b><span>skills mastered</span></div>
        <div><b>{s.words ?? 0}</b><span>word problems</span></div>
        <div><b>{p.child.best_streak}</b><span>best day streak</span></div>
      </div>
      <div className="tgrid">
        {TROPHIES.map((t) => (
          <div key={t.id} className={`trophy ${have.includes(t.id) ? 'got' : ''}`}>
            <span className="ticon">{t.icon}</span>
            <b>{t.name}</b>
            <span className="small">{t.desc}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
