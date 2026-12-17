import { useState } from 'react'
import type { Child } from '../lib/store'
import { ITEMS, DEFAULT_EQUIPPED, MAX_GAME_LEVEL, type ChildStats } from '../engine/rewards'
import { GAMES } from '../games'
import { startingYear } from '../engine/adaptive'
import { Avatar } from '../ui/Px'

const FREE_AVATARS = ITEMS.filter((i) => i.slot === 'avatar' && i.price === 0)

export function ChildForm({ initial, onSave, onCancel, cloud }: { initial?: Child; onSave: (c: Omit<Child, 'id'>) => Promise<void>; onCancel?: () => void; /** a family account: read-aloud marking can be turned on */ cloud?: boolean }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [year, setYear] = useState(initial?.year_level ?? 3)
  const [wy, setWy] = useState<number | null>(initial ? initial.working_year : null)
  const [av, setAv] = useState(initial?.avatar ?? 'av_fox')
  const [relaxed, setRelaxed] = useState(initial?.settings.relaxed ?? false)
  const [plan, setPlan] = useState(initial?.settings.plan ?? true)
  const [mic, setMic] = useState(initial?.settings.micReading ?? false)
  const [levels, setLevels] = useState<Record<string, number>>(() => ({ ...(initial?.stats.gameLevel ?? {}) }))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const avatars = initial ? ITEMS.filter((i) => i.slot === 'avatar') : FREE_AVATARS

  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault()
      if (!name.trim()) return
      setBusy(true); setErr('')
      try {
        await onSave({
          name: name.trim(), year_level: year, working_year: wy ?? startingYear(year), avatar: av,
          coins: initial?.coins ?? 0, xp: initial?.xp ?? 0, streak: initial?.streak ?? 0, best_streak: initial?.best_streak ?? 0, last_active: initial?.last_active ?? null,
          equipped: initial?.equipped ?? { ...DEFAULT_EQUIPPED, avatar: av }, settings: { ...(initial?.settings ?? {}), relaxed, plan, micReading: mic }, stats: withLevels(initial?.stats ?? {}, levels),
        })
      } catch (e) { setErr((e as Error).message) }
      setBusy(false)
    }}>
      <label>Name<input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} required /></label>
      <div>
        <span className="lab">School year</span>
        <div className="seg wrap">{[1, 2, 3, 4, 5, 6, 7, 8].map((y) => <button type="button" key={y} className={y === year ? 'on' : ''} onClick={() => setYear(y)}>Year {y}</button>)}</div>
      </div>
      {initial && (
        <div>
          <span className="lab">Working level (questions come from this year's skills)</span>
          <div className="seg wrap">{[1, 2, 3, 4, 5, 6, 7, 8].map((y) => <button type="button" key={y} className={y === (wy ?? startingYear(year)) ? 'on' : ''} onClick={() => setWy(y)}>Y{y}</button>)}</div>
          <p className="muted small">This moves up by itself when they master most of a year. Change it if it feels too easy or too hard.</p>
        </div>
      )}
      <div>
        <span className="lab">Avatar</span>
        <div className="avpick">
          {avatars.map((a) => (
            <button type="button" key={a.id} className={a.id === av ? 'on' : ''} onClick={() => setAv(a.id)} aria-label={a.name}><Avatar id={a.id} size={56} /></button>
          ))}
        </div>
      </div>
      {initial && (
        <div>
          <span className="lab">Game levels</span>
          <div className="glevels">
            {GAMES.map((g) => (
              <label key={g.id}>{g.name}
                <select value={levels[g.id] ?? 1} onChange={(e) => setLevels({ ...levels, [g.id]: +e.target.value })}>
                  {Array.from({ length: MAX_GAME_LEVEL }, (_, i) => <option key={i} value={i + 1}>Level {i + 1}</option>)}
                </select>
              </label>
            ))}
          </div>
          <p className="muted small">Levels go up by themselves after good runs. Lower one if a game is too hard, or raise it if it's too easy. They can still choose any level up to this one.</p>
        </div>
      )}
      <label className="check"><input type="checkbox" checked={relaxed} onChange={(e) => setRelaxed(e.target.checked)} /> Relaxed mode: slower games and no countdowns</label>
      <label className="check"><input type="checkbox" checked={plan} onChange={(e) => setPlan(e.target.checked)} /> Daily plan: three short steps on what needs work most (maths, spelling, and one more), before the other games open</label>
      {cloud && (
        <label className="check"><input type="checkbox" checked={mic} onChange={(e) => setMic(e.target.checked)} /> <span>Reading aloud: on the Reading screen they can record themselves reading a passage, and see which words they read right and how fast. <span className="muted small">The recording goes to Inworld, a speech-to-text service, to be turned into words. Arcade School doesn't keep the recording, only the marks.</span></span></label>
      )}
      {err && <p className="err">{err}</p>}
      <div className="row">
        <button className="btn" disabled={busy || !name.trim()}>{initial ? 'Save' : 'Add child'}</button>
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}

/** Applies parent-set game levels: a changed level also becomes the level played, with an empty level bar. */
function withLevels(st: ChildStats, levels: Record<string, number>): ChildStats {
  const was = st.gameLevel ?? {}
  const changed = Object.keys(levels).filter((g) => (was[g] ?? 1) !== levels[g])
  if (!changed.length) return st
  const play = { ...(st.gamePlay ?? {}) }, stars = { ...(st.gameStars ?? {}) }
  for (const g of changed) { play[g] = levels[g]; stars[g] = 0 }
  return { ...st, gameLevel: { ...was, ...levels }, gamePlay: play, gameStars: stars }
}
