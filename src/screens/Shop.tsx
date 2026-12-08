import { useState } from 'react'
import type { Progress } from '../lib/progress'
import type { Screen } from '../App'
import { ITEMS, equippedItem, levelOf, type Item, type Slot } from '../engine/rewards'
import { Px } from '../ui/Px'
import { TopBar } from './Hub'

const SLOTS: { id: Slot; label: string; game?: string }[] = [
  { id: 'avatar', label: 'Avatars' },
  { id: 'ship', label: 'Ships', game: 'Star Blaster' },
  { id: 'laser', label: 'Lasers', game: 'Star Blaster' },
  { id: 'hero', label: 'Heroes', game: 'Sky Hopper' },
  { id: 'serpent', label: 'Serpents', game: 'Number Serpent' },
  { id: 'archer', label: 'Archers', game: 'Number Line Archer' },
  { id: 'theme', label: 'Themes' },
]

function Preview({ it }: { it: Item }) {
  if (it.sprite) return <Px k={it.sprite} h={it.slot === 'avatar' ? 72 : 64} hue={it.hue} sat={it.sat} />
  if (it.colours) return <span className="snake-prev">{it.colours.concat(it.colours).slice(0, 6).map((c, i) => <i key={i} style={{ background: c }} />)}</span>
  if (it.slot === 'laser') return <span className="laser-prev" style={{ background: it.colour }} />
  return <span className="theme-prev" style={{ background: it.colour }} />
}

export function Shop({ p, go }: { p: Progress; go: (s: Screen) => void }) {
  const [slot, setSlot] = useState<Slot>('avatar')
  const [msg, setMsg] = useState('')
  const lvl = levelOf(p.child.xp).level
  const cur = equippedItem(p.child.equipped, slot)
  const s = SLOTS.find((x) => x.id === slot)!

  return (
    <div className="page shop">
      <TopBar p={p} go={go} back />
      <h1 className="title">Locker</h1>
      <div className="seg wrap">{SLOTS.map((x) => <button key={x.id} className={slot === x.id ? 'on' : ''} onClick={() => { setSlot(x.id); setMsg('') }}>{x.label}</button>)}</div>
      {s.game && <p className="muted">Used in {s.game}.</p>}
      {msg && <p className="okmsg">{msg}</p>}
      <div className="items">
        {ITEMS.filter((i) => i.slot === slot).map((it) => {
          const owned = it.price === 0 || p.owns(it.id), on = cur.id === it.id, locked = (it.level ?? 0) > lvl
          return (
            <div key={it.id} className={`item ${on ? 'on' : ''}`}>
              <div className="ipv"><Preview it={it} /></div>
              <b>{it.name}</b>
              {on ? <span className="done">Equipped</span>
                : owned ? <button className="btn small" onClick={() => { p.equip(slot, it.id); setMsg(`${it.name} equipped!`) }}>Equip</button>
                : locked ? <span className="muted small">Unlocks at level {it.level}</span>
                : <button className="btn small" disabled={p.child.coins < it.price} onClick={async () => { if (await p.buy(it.id, it.price)) { p.equip(slot, it.id); setMsg(`You got ${it.name}!`) } }}>
                    <Px k="coin" h={16} /> {it.price}
                  </button>}
            </div>
          )
        })}
      </div>
      <p className="muted small">Earn coins by answering questions, getting stars and finishing daily quests.</p>
    </div>
  )
}
