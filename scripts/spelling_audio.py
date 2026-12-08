#!/usr/bin/env python3
"""Make the spelling audio with Inworld TTS: one clip per word (public/audio/w) and one per sentence (public/audio/s).

Run from the repo root:  npm run audio:spelling            (Maisie, the default voice)
                         npm run audio:spelling -- Matilda inworld-tts-2   (another voice and model)
Each voice has its own folder, public/audio/<voice>/w and /s; a new voice also needs adding to VOICES in
src/english/audio.ts. Existing clips are kept, so only new or changed words are sent. Delete a clip to remake it.
Auth: set INWORLD_KEY to the "Basic (Base64)" key from the Inworld portal. (In a session whose network
proxy adds the key, leave it unset.) The key is only used here; it never goes into the site.
"""
import array, base64, json, math, os, shutil, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

# British voices are tagged 'british' in GET /tts/v1/voices
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'Maisie'
MODEL = sys.argv[2] if len(sys.argv) > 2 else 'inworld-tts-1.5-max'
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'audio', VOICE.lower())
KEY = os.environ.get('INWORLD_KEY')


def name(w):
    return w.lower().replace("'", '-')


def cut_off(audio):
    """How loud the last 60 ms is next to the peak. Clips the model cut short end loud; good ones end near 0.
    Needs ffmpeg; without it every clip passes."""
    if not shutil.which('ffmpeg'):
        return 0.0
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 's16le', '-ac', '1', '-ar', '22050', '-'],
                         input=audio, capture_output=True).stdout
    a = array.array('h', raw[: len(raw) // 2 * 2])
    if len(a) < 4000:
        return 1.0
    peak, end = max(abs(x) for x in a) or 1, a[-1323:]
    return math.sqrt(sum(x * x for x in end) / len(end)) / peak


def tts(text, path):
    body = json.dumps({'text': text, 'voiceId': VOICE, 'modelId': MODEL,
                       'audioConfig': {'audioEncoding': 'MP3', 'sampleRateHertz': 22050, 'bitRate': 32000}}).encode()
    req = urllib.request.Request('https://api.inworld.ai/tts/v1/voice', body, {'Content-Type': 'application/json'})
    if KEY:
        req.add_header('Authorization', 'Basic ' + KEY)
    best, err = None, None
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                audio = base64.b64decode(json.load(r)['audioContent'])
        except Exception as e:  # retry network hiccups and rate limits
            err = e
            continue
        score = cut_off(audio)
        if best is None or score < best[0]:
            best = (score, audio)
        if score < 0.003:  # ends in silence: not cut short
            break
    if best is None:
        return f'{path}: {err}'
    with open(path, 'wb') as f:
        f.write(best[1])
    return None if best[0] < 0.003 else f'{path}: may be cut short ({best[0]:.3f}); listen to it'


def main():
    words = json.load(sys.stdin)
    os.makedirs(os.path.join(OUT, 'w'), exist_ok=True)
    os.makedirs(os.path.join(OUT, 's'), exist_ok=True)
    jobs = []
    for x in words:
        for kind, text in (('w', x['w']), ('s', x['s'])):
            p = os.path.join(OUT, kind, name(x['w']) + '.mp3')
            if not os.path.exists(p):
                jobs.append((text, p))
    print(f'{len(jobs)} clips to make')
    with ThreadPoolExecutor(6) as ex:
        errs = [e for e in ex.map(lambda j: tts(*j), jobs) if e]
    for e in errs:
        print('failed', e)
    print(f'done: {len(jobs) - len(errs)} made, {len(errs)} failed')
    sys.exit(1 if errs else 0)


if __name__ == '__main__':
    main()
