#!/usr/bin/env python3
"""Make the Read to me audio for the reading passages with Inworld TTS: one clip per passage, and the time each of
its words starts, so the Reading screen can light up the word being read.

Run from the repo root:  npm run audio:passages            (Maisie, the default voice)
                         npm run audio:passages -- Matilda (another voice)
Writes public/audio/<voice>/p/<id>.mp3 and <id>.json ({"h": hash of the text, "t": [start of each word in ms]}).
The words are the passage's title, headings and sentences in order, split at spaces, as the screen shows them.
A passage whose text changed is made again; the others are kept.
Auth: as for scripts/spelling_audio.py (INWORLD_KEY, or a session whose network proxy adds the key).
"""
import base64, hashlib, json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__))
from spelling_audio import cut_off  # noqa: E402

VOICE = sys.argv[1] if len(sys.argv) > 1 else 'Maisie'
MODEL = sys.argv[2] if len(sys.argv) > 2 else 'inworld-tts-1.5-max'
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'audio', VOICE.lower(), 'p')
KEY = os.environ.get('INWORLD_KEY')


def norm(w):
    return re.sub(r'[^a-z0-9]', '', w.lower())


def speech_text(chunks):
    """Title and headings get a full stop so the voice pauses after them; each piece goes on its own line."""
    return '\n'.join(c if re.search(r'[.!?,:;"]$', c) else c + '.' for c in chunks)


def align(mine, said, starts):
    """Start time (ms) for each of our words, matched in order to the words the voice reported."""
    spoken = [(norm(w), t) for w, t in zip(said, starts) if norm(w)]
    out, j, last, missed = [], 0, 0, 0
    for w in mine:
        n = norm(w)
        hit = next((k for k in range(j, min(j + 4, len(spoken))) if n and (spoken[k][0] == n or spoken[k][0].startswith(n) or n.startswith(spoken[k][0]))), None)
        if hit is None:
            missed += n != ''
            out.append(last)
            continue
        last = round(spoken[hit][1] * 1000)
        out.append(last)
        j = hit + 1
    return out, missed


def make(p):
    chunks = p['chunks']
    text = speech_text(chunks)
    h = hashlib.sha1((VOICE + MODEL + text).encode()).hexdigest()[:12]
    jpath, mpath = os.path.join(OUT, p['id'] + '.json'), os.path.join(OUT, p['id'] + '.mp3')
    if os.path.exists(jpath) and os.path.exists(mpath) and json.load(open(jpath)).get('h') == h:
        return None
    body = json.dumps({'text': text, 'voiceId': VOICE, 'modelId': MODEL, 'timestampType': 'WORD',
                       'audioConfig': {'audioEncoding': 'MP3', 'sampleRateHertz': 22050, 'bitRate': 32000}}).encode()
    req = urllib.request.Request('https://api.inworld.ai/tts/v1/voice', body, {'Content-Type': 'application/json'})
    if KEY:
        req.add_header('Authorization', 'Basic ' + KEY)
    best, err = None, None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                d = json.load(r)
        except Exception as e:  # retry network hiccups and rate limits
            err = e
            continue
        audio = base64.b64decode(d['audioContent'])
        score = cut_off(audio)
        if best is None or score < best[0]:
            best = (score, audio, d['timestampInfo']['wordAlignment'])
        if score < 0.003:
            break
    if best is None:
        return f"{p['id']}: {err}"
    mine = [w for c in chunks for w in c.split()]
    t, missed = align(mine, best[2]['words'], best[2]['wordStartTimeSeconds'])
    with open(mpath, 'wb') as f:
        f.write(best[1])
    with open(jpath, 'w') as f:
        json.dump({'h': h, 't': t}, f, separators=(',', ':'))
    notes = []
    if missed:
        notes.append(f'{missed} of {len(mine)} words not matched to the audio')
    if best[0] >= 0.003:
        notes.append(f'may be cut short ({best[0]:.3f}); listen to it')
    return f"{p['id']}: " + '; '.join(notes) if notes else None


def main():
    passages = json.load(sys.stdin)
    os.makedirs(OUT, exist_ok=True)
    with ThreadPoolExecutor(4) as ex:
        notes = [n for n in ex.map(make, passages) if n]
    for n in notes:
        print(n)
    print(f'{len(passages)} passages checked, {len(notes)} with notes')


if __name__ == '__main__':
    main()
