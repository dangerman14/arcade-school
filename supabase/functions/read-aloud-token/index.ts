/*
 * Live read-aloud: a single-use Inworld token, so the child's tablet can stream the microphone straight to
 * Inworld live speech-to-text while they read (words light up as they're read). The Inworld key stays here.
 *
 * Signed-in parents only (the app's session token). Each token is one connection and counts as one use towards
 * the same daily limit as the read-aloud function (read_aloud_uses). Tokens expire unused after TTL.
 *
 * Secret: INWORLD_API_KEY, as for read-aloud. Deploy with verify_jwt off: the user is checked below.
 */
import { createClient } from 'npm:@supabase/supabase-js@2'

const DAY_LIMIT = 120
const TTL = '60s'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
const fail = (code: string, message: string, status: number) => json({ error: message, code }, status)

function publishableKey(): string {
  try { const k = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}'); if (k.default) return k.default } catch { /* use the legacy key */ }
  return Deno.env.get('SUPABASE_ANON_KEY') ?? ''
}

async function sha(s: string) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return fail('method', 'Use POST.', 405)

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return fail('auth', 'Sign in to a family account first.', 401)
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, publishableKey(), { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } })
  const { data: who, error: authErr } = await sb.auth.getUser(token)
  if (authErr || !who.user) return fail('auth', 'Sign in to a family account first.', 401)

  const key = (Deno.env.get('INWORLD_API_KEY') ?? '').replace(/^Basic\s+/i, '').trim()
  if (!key) return fail('no_key', 'Read-aloud marking is not set up yet: the INWORLD_API_KEY secret is missing.', 503)

  const since = new Date(Date.now() - 86_400_000).toISOString()
  const used = await sb.from('read_aloud_uses').select('id', { count: 'exact', head: true }).gte('created_at', since)
  if (used.error) return fail('db', 'Could not check today\'s readings.', 500)
  if ((used.count ?? 0) >= DAY_LIMIT) return fail('limit', 'That\'s enough reading aloud for today. Try again tomorrow!', 429)
  const add = await sb.from('read_aloud_uses').insert({ kind: 'live' })
  if (add.error) return fail('db', 'Could not save the reading count.', 500)

  const r = await fetch('https://api.inworld.ai/auth/v1/tokens', {
    method: 'POST',
    headers: { Authorization: `Basic ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ single_use: true, ttl: TTL, client_reference_id: await sha(who.user.id) }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null)
  if (!r || !r.ok) {
    console.error('inworld token', r?.status)
    const refused = r?.status === 401 || r?.status === 403
    return fail(refused ? 'key' : 'stt', refused ? 'The Inworld key was refused. Check the INWORLD_API_KEY secret.' : 'The speech service is busy. Try again in a moment.', 502)
  }
  const { accessToken, expireTime } = await r.json()
  return json({ accessToken, expireTime })
})
