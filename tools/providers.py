#!/usr/bin/env python3
"""
providers.py — ספקי הקריינות
=============================
מודול אחד שיודע לייצר קריינות צרפתית מכמה מקורות, כדי שהחלפה
של ספק תהיה שינוי של שורה אחת ולא כתיבה מחדש.

הספקים, לפי איכות:

  elevenlabs   הקרוב ביותר לדיבור אנושי. דורש מפתח בתשלום.
  google       קולות Studio/Neural2 של Google. דורש מפתח.
  edge         Azure Neural דרך edge-tts. חינם, בלי מפתח — ברירת המחדל.

הגדרה: data/tts.json
    { "provider": "edge", "voice": "fr-FR-HenriNeural" }

מפתחות לא נשמרים בקובץ הזה ולא בקוד. הם נקראים ממשתני סביבה:
    ELEVENLABS_API_KEY
    GOOGLE_TTS_API_KEY
כך שאפשר לשתף את התיקייה בלי לחשוף שום דבר פרטי.
"""
import asyncio
import base64
import json
import os
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONFIG = os.path.join(ROOT, 'data', 'tts.json')

DEFAULTS = {'provider': 'edge', 'voice': 'fr-FR-HenriNeural'}

# קולות צרפתיים מוצעים לכל ספק
# הקולות ה"רב־לשוניים" מזהים שפה לבד, ובמילה בודדת בלי הקשר הם עלולים
# לזהות לא נכון ולהגות אותה בפונטיקה זרה. באוצר מילים, שבו רוב הפריטים
# הם מילה אחת, זה פוסל אותם לשימוש כקריין ראשי.
MULTILINGUAL = {'fr-FR-RemyMultilingualNeural', 'fr-FR-VivienneMultilingualNeural'}

VOICES = {
    'edge': {
        'fr-FR-HenriNeural':                'אנרי — גבר, צרפתית בלבד. מומלץ.',
        'fr-FR-DeniseNeural':               'דניז — אישה, צרפתית בלבד. ברורה, שטוחה יחסית.',
        'fr-FR-RemyMultilingualNeural':     'רמי — רב־לשוני. מעוות מילים בודדות. לא מומלץ.',
        'fr-FR-VivienneMultilingualNeural': 'ויביאן — רב־לשוני. אותה בעיה.',
        'fr-FR-EloiseNeural':               'אלואיז — צרפתית בלבד, קול צעיר מאוד.',
    },
    'google': {
        'fr-FR-Studio-D': 'גבר. קול Studio — האיכות הגבוהה של Google.',
        'fr-FR-Studio-A': 'אישה. קול Studio.',
        'fr-FR-Neural2-B': 'גבר. Neural2.',
        'fr-FR-Neural2-A': 'אישה. Neural2.',
    },
    'elevenlabs': {
        # מזהי הקולות הרב-לשוניים הנפוצים. אפשר להחליף בכל מזהה מהחשבון.
        'ErXwobaYiN019PkySvjV': 'Antoni — גבר, חם.',
        'TxGEqnHWrfWFTfGW9XjX': 'Josh — גבר, עמוק.',
        'EXAVITQu4vr4xnSDxMaL': 'Bella — אישה, רכה.',
        'MF3mGyEYCl7XYWbV9V6O': 'Elli — אישה, צעירה.',
    },
}


def load_config():
    cfg = dict(DEFAULTS)
    try:
        with open(CONFIG, encoding='utf-8') as f:
            cfg.update(json.load(f))
    except Exception:
        # תאימות לאחור: הקובץ הישן שמר רק את שם הקול
        try:
            with open(os.path.join(ROOT, 'data', 'voice.json'), encoding='utf-8') as f:
                cfg['voice'] = json.load(f).get('voice', DEFAULTS['voice'])
        except Exception:
            pass
    return cfg


def save_config(provider, voice):
    os.makedirs(os.path.dirname(CONFIG), exist_ok=True)
    with open(CONFIG, 'w', encoding='utf-8') as f:
        json.dump({'provider': provider, 'voice': voice}, f,
                  ensure_ascii=False, indent=2)
    # נשמר גם בפורמט הישן, כדי שהשרת ימשיך לעבוד בלי שינוי
    with open(os.path.join(ROOT, 'data', 'voice.json'), 'w', encoding='utf-8') as f:
        json.dump({'voice': voice}, f, ensure_ascii=False, indent=2)


def key_for(provider):
    return os.environ.get({'elevenlabs': 'ELEVENLABS_API_KEY',
                           'google': 'GOOGLE_TTS_API_KEY'}.get(provider, ''), '')


def available(provider):
    """האם הספק מוכן לשימוש כאן."""
    if provider == 'edge':
        try:
            import edge_tts  # noqa: F401
            return True, ''
        except ImportError:
            return False, 'חסרה החבילה edge-tts'
    if not key_for(provider):
        env = 'ELEVENLABS_API_KEY' if provider == 'elevenlabs' else 'GOOGLE_TTS_API_KEY'
        return False, f'לא הוגדר {env}'
    return True, ''


# ---------------------------------------------------------------- edge
def _edge(text, voice, slow, rate=None):
    import edge_tts

    async def run():
        kw = {'rate': rate or '-35%'} if slow else {}
        com = edge_tts.Communicate(text, voice, **kw)
        buf = bytearray()
        async for ch in com.stream():
            if ch['type'] == 'audio':
                buf.extend(ch['data'])
        return bytes(buf)

    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(run())
    finally:
        loop.close()


# ---------------------------------------------------------- elevenlabs
def _elevenlabs(text, voice, slow, rate=None):
    key = key_for('elevenlabs')
    if not key:
        raise RuntimeError('לא הוגדר ELEVENLABS_API_KEY')
    body = json.dumps({
        'text': text,
        'model_id': 'eleven_multilingual_v2',
        'voice_settings': {
            'stability': 0.55 if slow else 0.40,
            'similarity_boost': 0.80,
            'style': 0.0,
            'speed': 0.75 if slow else 1.0,
        },
    }).encode('utf-8')
    req = urllib.request.Request(
        f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128',
        data=body,
        headers={'xi-api-key': key, 'Content-Type': 'application/json',
                 'Accept': 'audio/mpeg'},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


# -------------------------------------------------------------- google
def _google(text, voice, slow, rate=None):
    key = key_for('google')
    if not key:
        raise RuntimeError('לא הוגדר GOOGLE_TTS_API_KEY')
    body = json.dumps({
        'input': {'text': text},
        'voice': {'languageCode': 'fr-FR', 'name': voice},
        'audioConfig': {'audioEncoding': 'MP3',
                        'speakingRate': 0.65 if slow else 1.0,
                        'sampleRateHertz': 24000},
    }).encode('utf-8')
    req = urllib.request.Request(
        f'https://texttospeech.googleapis.com/v1/text:synthesize?key={key}',
        data=body, headers={'Content-Type': 'application/json'},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return base64.b64decode(json.loads(r.read())['audioContent'])


ENGINES = {'edge': _edge, 'elevenlabs': _elevenlabs, 'google': _google}


def synthesize(text, provider=None, voice=None, slow=False, rate=None):
    """מחזיר MP3 כבייטים. זורק חריגה אם משהו נכשל."""
    cfg = load_config()
    provider = provider or cfg['provider']
    voice = voice or cfg['voice']
    fn = ENGINES.get(provider)
    if not fn:
        raise RuntimeError(f'ספק לא מוכר: {provider}')
    data = fn(text, voice, slow, rate)
    if not data or len(data) < 1200:
        raise ValueError('הקובץ שהתקבל קטן מדי')
    return data


def describe():
    cfg = load_config()
    lines = [f"ספק נוכחי:  {cfg['provider']}", f"קול נוכחי:  {cfg['voice']}", '']
    for p in ('elevenlabs', 'google', 'edge'):
        ok, why = available(p)
        mark = '✓ זמין' if ok else f'— {why}'
        lines.append(f'{p:<12} {mark}')
        if ok or p == 'edge':
            for v, d in VOICES[p].items():
                cur = '●' if (v == cfg['voice'] and p == cfg['provider']) else ' '
                lines.append(f'   {cur} {v:<34} {d}')
        lines.append('')
    return '\n'.join(lines)


if __name__ == '__main__':
    print(describe())
