import { useState } from 'react'
import { getCloud } from '../lib/store'
import { Px } from '../ui/Px'

export function Auth({ error, onCloud, onLocal }: { error: string; onCloud: () => Promise<void>; onLocal: () => void }) {
  const [tab, setTab] = useState<'in' | 'up' | 'reset'>('in')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(error)
  const [ok, setOk] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setMsg(''); setOk('')
    const c = getCloud()
    try {
      if (tab === 'in') { await c.signIn(email.trim(), pw); await onCloud() }
      else if (tab === 'up') {
        const r = await c.signUp(email.trim(), pw, name.trim())
        if (r.needsConfirm) { setOk('Check your email for a confirmation link, then come back and sign in.'); setTab('in') }
        else await onCloud()
      } else { await c.resetPassword(email.trim()); setOk('If that email has an account, a reset link is on its way.') }
    } catch (e) { setMsg((e as Error).message) }
    setBusy(false)
  }

  return (
    <div className="auth">
      <div className="brand">
        <Px k="ship" h={72} />
        <h1>Arcade School</h1>
        <p>Arcade maths for Years 1 to 8. It adapts as your kids get better.</p>
      </div>
      <form className="card authcard" onSubmit={submit}>
        <div className="seg">
          <button type="button" className={tab === 'in' ? 'on' : ''} onClick={() => setTab('in')}>Sign in</button>
          <button type="button" className={tab === 'up' ? 'on' : ''} onClick={() => setTab('up')}>Create family account</button>
        </div>
        <p className="muted small">The parent signs in once on each device. Kids then pick their profile, no passwords needed.</p>
        {tab === 'up' && <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required /></label>}
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></label>
        {tab !== 'reset' && <label>Password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={tab === 'up' ? 'new-password' : 'current-password'} minLength={6} required /></label>}
        {msg && <p className="err">{msg}</p>}
        {ok && <p className="okmsg">{ok}</p>}
        <button className="btn big" disabled={busy}>{busy ? 'Please wait…' : tab === 'in' ? 'Sign in' : tab === 'up' ? 'Create account' : 'Send reset link'}</button>
        <div className="row between">
          {tab === 'in' ? <button type="button" className="link" onClick={() => setTab('reset')}>Forgot password?</button> : <button type="button" className="link" onClick={() => setTab('in')}>Back to sign in</button>}
          <button type="button" className="link" onClick={onLocal}>Try it without an account</button>
        </div>
      </form>
      <p className="muted small center-text">Without an account, progress is saved on this device only.</p>
    </div>
  )
}
