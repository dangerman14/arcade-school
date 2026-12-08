import { useState } from 'react'
import type { Child } from '../lib/store'
import { ITEMS, DEFAULT_EQUIPPED } from '../engine/rewards'
import { startingYear } from '../engine/adaptive'
import { Avatar } from '../ui/Px'

const FREE_AVATARS = ITEMS.filter((i) => i.slot === 'avatar' && i.price === 0)

export function ChildForm({ initial, onSave, onCancel }: { initial?: Child; onSave: (c: Omit<Child, 'id'>) => Promise<void>; onCancel?: () => void }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [year, setYear] = useState(initial?.year_level ?? 3)
  const [wy, setWy] = useState<number | null>(initial ? initial.working_year : null)
  const [av, setAv] = useState(initial?.avatar ?? 'av_fox')
  const [relaxed, setRelaxed] = useState(initial?.settings.relaxed ?? false)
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
          equipped: initial?.equipped ?? { ...DEFAULT_EQUIPPED, avatar: av }, settings: { ...(initial?.settings ?? {}), relaxed }, stats: initial?.stats ?? {},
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
      <label className="check"><input type="checkbox" checked={relaxed} onChange={(e) => setRelaxed(e.target.checked)} /> Relaxed mode: slower games and no countdowns</label>
      {err && <p className="err">{err}</p>}
      <div className="row">
        <button className="btn" disabled={busy || !name.trim()}>{initial ? 'Save' : 'Add child'}</button>
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
