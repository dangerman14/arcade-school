import { useState } from 'react'
import type { Progress } from '../lib/progress'
import type { Screen } from '../App'
import { SKILLS, YEARS } from '../curriculum'
import { yearProgress, rightRate } from '../engine/adaptive'
import { TopBar } from './Hub'

const STRAND: Record<string, string> = { number: 'Number', algebra: 'Algebra', measurement: 'Measurement', space: 'Space', statistics: 'Statistics', probability: 'Probability' }

export function SkillMap({ p, go }: { p: Progress; go: (s: Screen) => void }) {
  const [year, setYear] = useState(p.wy)
  const st = p.states
  return (
    <div className="page map">
      <TopBar p={p} go={go} back />
      <h1 className="title">Skill map</h1>
      <div className="years">
        {YEARS.map((y) => {
          const yp = yearProgress(st, y)
          return (
            <button key={y} className={`yr ${y === year ? 'on' : ''} ${y === p.wy ? 'cur' : ''}`} onClick={() => setYear(y)}>
              <b>Year {y}</b>
              <span className="bar"><i style={{ width: `${yp.pct * 100}%` }} /></span>
              <span className="small">{yp.mastered}/{yp.total}{y === p.wy ? ' · you are here' : ''}</span>
            </button>
          )
        })}
      </div>
      <div className="skills">
        {SKILLS.filter((s) => s.year === year).map((s) => {
          const x = st[s.id]
          const status = x?.mastered ? (x.due && x.due <= Date.now() ? 'Review due' : 'Mastered') : x?.seen ? 'Learning' : year > p.wy ? 'Coming up' : 'New'
          return (
            <div key={s.id} className={`skill ${status.replace(' ', '').toLowerCase()}`}>
              <div className="srow">
                <span className="chiplabel">{STRAND[s.strand]}</span>
                <span className="stars">{[1, 2, 3].map((t) => <i key={t} className={x && (x.tier > t || x.mastered || (x.tier === t && x.m > 0.3 * t)) ? 'f' : ''}>★</i>)}</span>
              </div>
              <b>{s.title}</b>
              <span className="muted small">{s.blurb}</span>
              <span className="bar"><i style={{ width: `${(x?.m ?? 0) * 100}%` }} /></span>
              <div className="srow">
                <span className="small">{status}{x?.seen ? ` · ${rightRate(x.correct, x.seen, x.slow)}` : ''}</span>
                <button className="btn small ghost" onClick={() => go({ s: 'learn', mode: 'lesson', skill: s.id })}>Practise</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
