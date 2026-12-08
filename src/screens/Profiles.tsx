import { useState } from 'react'
import type { Family, Store, Child } from '../lib/store'
import { sha256 } from '../lib/store'
import { Avatar } from '../ui/Px'
import { ChildForm } from './ChildForm'
import { levelOf, rankOf } from '../engine/rewards'

interface Props { fam: Family; store: Store; onPick: (id: string) => void; onParent: () => void; onSignOut: () => void; onChanged: () => Promise<void> }

export function Profiles({ fam, store, onPick, onParent, onSignOut, onChanged }: Props) {
  const first = fam.children.length === 0
  const [pin, setPin] = useState('')
  const [step, setStep] = useState<'pin' | 'child'>(fam.parent.pin_hash ? 'child' : 'pin')

  if (first) {
    return (
      <div className="page narrow">
        <h1 className="title">Welcome to Arcade School</h1>
        {step === 'pin' ? (
          <form className="card" onSubmit={async (e) => { e.preventDefault(); if (!/^\d{4}$/.test(pin)) return; await store.saveParent({ pin_hash: await sha256(pin) }); await onChanged(); setStep('child') }}>
            <h2>1. Choose a parent PIN</h2>
            <p className="muted">Four digits. It keeps the parent area (settings, goals, progress reports) away from little fingers.</p>
            <input className="pin" inputMode="numeric" pattern="\d{4}" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="••••" aria-label="Parent PIN" />
            <div className="row"><button className="btn" disabled={pin.length !== 4}>Next</button><button type="button" className="link" onClick={() => setStep('child')}>Skip for now</button></div>
          </form>
        ) : (
          <div className="card">
            <h2>Add your first child</h2>
            <p className="muted">They will start one year below their school year, so the first games feel easy. It adjusts as they play.</p>
            <ChildForm onSave={async (c) => { const ch = await store.addChild(c); await onChanged(); onPick(ch.id) }} />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="page">
      <h1 className="title center-text">Who's playing?</h1>
      <div className="profiles">
        {fam.children.map((c: Child) => {
          const L = levelOf(c.xp).level
          return (
            <button key={c.id} className="profile" onClick={() => onPick(c.id)}>
              <Avatar id={c.avatar} size={120} />
              <b>{c.name}</b>
              <span className="muted">Level {L} {rankOf(L)}</span>
            </button>
          )
        })}
      </div>
      <div className="row center">
        <button className="chip" onClick={onParent}>Parent area</button>
        <button className="chip" onClick={onSignOut}>{store.mode === 'cloud' ? 'Sign out' : 'Switch to a family account'}</button>
      </div>
    </div>
  )
}
