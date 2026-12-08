#!/usr/bin/env python3
"""Make the spelling audio with Inworld TTS: one clip per word (public/audio/w) and one per sentence (public/audio/s).

Run from the repo root:  npm run audio:spelling
Existing clips are kept, so only new or changed words are sent. Delete a clip to remake it
(or delete public/audio/w and public/audio/s to re-record everything after changing VOICE or MODEL).
Auth: set INWORLD_KEY to the "Basic (Base64)" key from the Inworld portal. (In a session whose network
proxy adds the key, leave it unset.) The key is only used here; it never goes into the site.
"""
import base64, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

VOICE, MODEL = 'Matilda', 'inworld-tts-1.5-mini'  # British voices are tagged 'british' in GET /tts/v1/voices
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'audio')
KEY = os.environ.get('INWORLD_KEY')


def name(w):
    return w.lower().replace("'", '-')


def tts(text, path):
    body = json.dumps({'text': text, 'voiceId': VOICE, 'modelId': MODEL,
                       'audioConfig': {'audioEncoding': 'MP3', 'sampleRateHertz': 22050, 'bitRate': 32000}}).encode()
    req = urllib.request.Request('https://api.inworld.ai/tts/v1/voice', body, {'Content-Type': 'application/json'})
    if KEY:
        req.add_header('Authorization', 'Basic ' + KEY)
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                audio = base64.b64decode(json.load(r)['audioContent'])
            with open(path, 'wb') as f:
                f.write(audio)
            return None
        except Exception as e:  # retry network hiccups and rate limits
            err = e
    return f'{path}: {err}'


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
