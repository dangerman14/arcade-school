import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { LocalStore, cloudAvailable, getCloud, type Family, type Store } from './lib/store'
import { Progress, type Toast } from './lib/progress'
import { GAME, suggestGame } from './games'
import { equippedItem } from './engine/rewards'
import { Auth } from './screens/Auth'
import { Profiles } from './screens/Profiles'
import { Hub } from './screens/Hub'
import { GameHost } from './screens/GameHost'
import { Learn, type LearnMode } from './screens/Learn'
import { Shop } from './screens/Shop'
import { SkillMap } from './screens/SkillMap'
import { Trophies } from './screens/Trophies'
import { Parent } from './screens/Parent'
import { Spelling } from './screens/Spelling'
import { Reading } from './screens/Reading'
import { startPen } from './screens/SpellInput'
import { Toasts } from './ui/Toasts'

export type Screen =
  | { s: 'loading' } | { s: 'auth' } | { s: 'profiles' } | { s: 'hub' } | { s: 'play'; game: string }
  | { s: 'learn'; mode: LearnMode; skill?: string } | { s: 'shop' } | { s: 'spell' } | { s: 'map' } | { s: 'trophies' } | { s: 'parent'; tab?: string } | { s: 'read' }

const MODE_KEY = 'mq.mode'

export default function App() {
  const [store, setStore] = useState<Store | null>(null)
  const [fam, setFam] = useState<Family | null>(null)
  const [childId, setChildId] = useState<string | null>(() => sessionStorage.getItem('mq.child'))
  const [screen, setScreen] = useState<Screen>({ s: 'loading' })
  const [, bump] = useReducer((x: number) => x + 1, 0)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [muted, setMuted] = useState(() => localStorage.getItem('mq.muted') === '1')
  const [err, setErr] = useState('')
  const progRef = useRef<Progress | null>(null)

  const go = useCallback((sc: Screen) => { setScreen(sc); window.scrollTo(0, 0) }, [])

  /* ---- boot ---- */
  const open = useCallback(async (st: Store) => {
    setErr('')
    try {
      const f = await st.load()
      setStore(st); setFam(f)
      const keep = childId && f.children.some((c) => c.id === childId) ? childId : null
      setChildId(keep)
      go(keep ? { s: 'hub' } : { s: 'profiles' })
    } catch (e) {
      setErr((e as Error).message)
      go({ s: 'auth' })
    }
  }, [childId, go])

  useEffect(() => {
    void (async () => {
      const mode = localStorage.getItem(MODE_KEY)
      if (mode === 'local' || !cloudAvailable) return open(new LocalStore())
      const cloud = getCloud()
      if (await cloud.user()) return open(cloud)
      go({ s: 'auth' })
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---- active child ---- */
  const prog = useMemo(() => {
    progRef.current?.flush()
    if (!store || !fam || !childId || !fam.children.some((c) => c.id === childId)) return null
    return new Progress(store, fam, childId)
  }, [store, fam, childId])
  progRef.current = prog
  useEffect(() => {
    if (!prog) return
    const off = prog.on(() => { bump(); const t = prog.takeToasts(); if (t.length) setToasts((x) => [...x, ...t]) })
    return () => { off() }
  }, [prog])
  useEffect(() => { if (prog) { const t = prog.takeToasts(); if (t.length) setToasts((x) => [...x, ...t]) } }, [prog])
  useEffect(() => {
    const f = () => { void progRef.current?.flush() }
    window.addEventListener('pagehide', f)
    const v = () => { if (document.hidden) f() }
    document.addEventListener('visibilitychange', v)
    return () => { window.removeEventListener('pagehide', f); document.removeEventListener('visibilitychange', v) }
  }, [])
  useEffect(() => { localStorage.setItem('mq.muted', muted ? '1' : '0') }, [muted])

  const pickChild = (id: string | null) => {
    if (id) sessionStorage.setItem('mq.child', id); else sessionStorage.removeItem('mq.child')
    setChildId(id)
    go(id ? { s: 'hub' } : { s: 'profiles' })
  }
  const useLocal = () => { localStorage.setItem(MODE_KEY, 'local'); void open(new LocalStore()) }
  const useCloud = async () => { localStorage.setItem(MODE_KEY, 'cloud'); await open(getCloud()) }
  const signOut = async () => {
    await prog?.flush()
    await store?.signOut()
    localStorage.removeItem(MODE_KEY); sessionStorage.removeItem('mq.child')
    setStore(null); setFam(null); setChildId(null)
    go(cloudAvailable ? { s: 'auth' } : { s: 'loading' })
    if (!cloudAvailable) void open(new LocalStore())
  }
  const refresh = async () => { if (store) { const f = await store.load(); setFam(f) } }

  const theme = prog ? equippedItem(prog.child.equipped, 'theme').colour : undefined
  useEffect(() => { document.documentElement.style.setProperty('--bg', theme ?? '#141b2d') }, [theme])

  let body: React.ReactNode = null
  if (screen.s === 'loading') body = <div className="center"><div className="loader">Loading…</div></div>
  else if (screen.s === 'auth') body = <Auth error={err} onCloud={useCloud} onLocal={useLocal} />
  else if (!store || !fam) body = <div className="center"><div className="loader">Loading…</div></div>
  else if (screen.s === 'profiles' || !prog) {
    body = <Profiles fam={fam} store={store} onPick={pickChild} onParent={() => go({ s: 'parent' })} onSignOut={signOut} onChanged={refresh} />
    if (screen.s === 'parent') body = <Parent fam={fam} store={store} onBack={() => go(prog ? { s: 'hub' } : { s: 'profiles' })} onChanged={refresh} onSignOut={signOut} initialTab={screen.tab} />
  } else if (screen.s === 'parent') body = <Parent fam={fam} store={store} onBack={() => go({ s: 'hub' })} onChanged={refresh} onSignOut={signOut} initialTab={screen.tab} />
  else if (screen.s === 'hub') body = <Hub p={prog} go={go} onSwitch={() => pickChild(null)} />
  else if (screen.s === 'play') {
    const info = GAME[screen.game]
    body = (
      <GameHost
        key={screen.game}
        info={info}
        makeCtx={(end) => prog.gameCtx(screen.game, end)}
        onResult={(r) => prog.gameEnd(screen.game, r)}
        level={() => prog.playLevel(screen.game)}
        top={() => prog.gameLevel(screen.game)}
        pick={(l) => prog.setPlayLevel(screen.game, l)}
        other={suggestGame(prog.child.stats.gamesPlayed ?? {}, screen.game, (id) => !prog.planLocked(id))}
        locked={() => prog.planLocked(screen.game)}
        onSwitch={(id) => { void prog.flush(); go(prog.planLocked(id) ? { s: 'hub' } : { s: 'play', game: id }) }}
        onExit={() => { void prog.flush(); go({ s: 'hub' }) }}
        muted={muted}
        setMuted={setMuted}
        serpent={equippedItem(prog.child.equipped, 'serpent').colours!}
        who={{ name: prog.child.name, avatar: prog.child.avatar }}
        bonus={{ word: () => prog.bonusWord(), done: (w, right) => { if (right !== null) prog.bonusDone(w, right, screen.game) }, pen: () => startPen(prog.spell()), setPen: (v) => prog.setSpellPen(v) }}
      />
    )
  } else if (screen.s === 'learn') body = <Learn p={prog} mode={screen.mode} skillId={screen.skill} go={go} />
  else if (screen.s === 'shop') body = <Shop p={prog} go={go} />
  else if (screen.s === 'spell') body = <Spelling p={prog} go={go} />
  else if (screen.s === 'read') body = <Reading p={prog} go={go} />
  else if (screen.s === 'map') body = <SkillMap p={prog} go={go} />
  else if (screen.s === 'trophies') body = <Trophies p={prog} go={go} />

  return (
    <>
      {body}
      <Toasts items={toasts} onDone={(id) => setToasts((x) => x.filter((t) => t.id !== id))} />
    </>
  )
}
