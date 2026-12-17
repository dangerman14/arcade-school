/*
 * Read-aloud marking: a child's recording of reading a passage, turned into words with timings by Inworld
 * speech-to-text. The app marks the words itself (src/english/readAloud.ts); this only keeps the Inworld key
 * off the website.
 *
 * Signed-in parents only (the app's session token), at most DAY_LIMIT recordings a day per family and
 * MAX_BYTES each (about 3 minutes). The recording is passed on to Inworld and not stored here.
 *
 * Secret: INWORLD_API_KEY, the "Basic" key from the Inworld portal (the base64 text, with or without "Basic ").
 * Deploy with verify_jwt off: the user is checked below (the platform check doesn't know the new API keys).
 */
import { createClient } from 'npm:@supabase/supabase-js@2'

const MAX_BYTES = 3_000_000
const MIN_BYTES = 2_000
const DAY_LIMIT = 80
const STT = 'https://api.inworld.ai/stt/v1/transcribe'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const fail = (code: string, message: string, status: number) => json({ error: message, code }, status)

function publishableKey(): string {
  try { const k = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}'); if (k.default) return k.default } catch { /* use the legacy key */ }
  return Deno.env.get('SUPABASE_ANON_KEY') ?? ''
}

function base64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return fail('method', 'Send the recording with POST.', 405)

  const auth = req.headers.get('Authorization') ?? ''
  const token = auth.replace(/^Bearer\s+/i, '')
  if (!token) return fail('auth', 'Sign in to a family account first.', 401)
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, publishableKey(), { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } })
  const { data: who, error: authErr } = await sb.auth.getUser(token)
  if (authErr || !who.user) return fail('auth', 'Sign in to a family account first.', 401)

  const key = (Deno.env.get('INWORLD_API_KEY') ?? '').replace(/^Basic\s+/i, '').trim()
  if (!key) return fail('no_key', 'Read-aloud marking is not set up yet: the INWORLD_API_KEY secret is missing.', 503)

  const audio = new Uint8Array(await req.arrayBuffer())
  if (audio.length < MIN_BYTES) return fail('short', 'That recording is too short.', 400)
  if (audio.length > MAX_BYTES) return fail('long', 'That recording is too long.', 413)

  const since = new Date(Date.now() - 86_400_000).toISOString()
  const used = await sb.from('read_aloud_uses').select('id', { count: 'exact', head: true }).gte('created_at', since)
  if (used.error) return fail('db', 'Could not check today\'s recordings.', 500)
  if ((used.count ?? 0) >= DAY_LIMIT) return fail('limit', 'That\'s enough reading aloud for today. Try again tomorrow!', 429)
  const add = await sb.from('read_aloud_uses').insert({ bytes: audio.length })
  if (add.error) return fail('db', 'Could not save the recording count.', 500)

  const r = await fetch(STT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${key}` },
    body: JSON.stringify({
      transcribeConfig: { modelId: 'inworld/inworld-stt-1', language: 'en-US', audioEncoding: 'AUTO_DETECT', includeWordTimestamps: true },
      audioData: { content: base64(audio) },
    }),
  })
  if (!r.ok) {
    const detail = (await r.text()).slice(0, 300)
    console.error('inworld', r.status, detail)
    return fail(r.status === 401 || r.status === 403 ? 'key' : 'stt', r.status === 401 || r.status === 403 ? 'The Inworld key was refused. Check the INWORLD_API_KEY secret.' : 'The speech service could not listen to that one.', 502)
  }
  const out = await r.json()
  const t = out.transcription ?? out
  const words = (t.wordTimestamps ?? []).map((w: { word: string; startTimeMs?: number | string; endTimeMs?: number | string }) => ({ w: String(w.word), s: Number(w.startTimeMs ?? 0), e: Number(w.endTimeMs ?? 0) }))
  return json({ transcript: String(t.transcript ?? ''), words })
})
