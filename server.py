#!/usr/bin/env python3
"""
FrenchCoach — שרת מקומי
=======================
למה צריך שרת ולא פתיחה של הקובץ ישירות?
הדפדפן נותן גישה למיקרופון רק מ"הקשר מאובטח". קובץ שנפתח ישירות (file://)
אינו כזה, ולכן המיקרופון היה חסום. http://localhost כן נחשב מאובטח.
לכן השרת הזה הוא התנאי לכך שתרגול ההגייה יעבוד.

מה השרת עושה:
1. מגיש את קבצי האתר (HTML/CSS/JS/MP3) — מקומית בלבד, 127.0.0.1.
2. /api/tts  — מייצר קריינות צרפתית אותנטית לכל טקסט חדש שתוסיף,
   שומר אותו ב-audio/custom/ ומגיש אותו מהמאגר בפעמים הבאות.
   כך כל מילה שתעלה בעתיד תישמע באיכות של מילות הפרק הראשון.
3. /api/health — בדיקת חיים.

השרת לא מאזין לאינטרנט החוצה, לא שומר הקלטות ולא שולח שום דבר
מההקלטות שלך לשום מקום. ההקלטות נשארות בדפדפן בלבד.
"""

import asyncio
import hashlib
import json
import os
import re
import socket
import sys
import threading
import time
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
CUSTOM_AUDIO = os.path.join(ROOT, 'audio', 'custom')
os.makedirs(CUSTOM_AUDIO, exist_ok=True)

PORT = int(os.environ.get('FRENCHCOACH_PORT', '8800'))
HOST = '127.0.0.1'

DEFAULT_VOICE = 'fr-FR-HenriNeural'


def current_voice():
    """הקול שנבחר ב-data/voice.json — כדי שמילים חדשות יישמעו כמו הפרק הראשון."""
    try:
        with open(os.path.join(ROOT, 'data', 'voice.json'), encoding='utf-8') as f:
            return json.load(f).get('voice', DEFAULT_VOICE)
    except Exception:
        return DEFAULT_VOICE


UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36')

_tts_lock = threading.Lock()
_last_call = [0.0]


VOICES = {
    'fr-FR-HenriNeural':                'אנרי — גבר. איזון בין הטעמה טבעית לעיצורים חדים.',
    'fr-FR-DeniseNeural':               'דניז — אישה. רגועה וברורה מאוד, פחות הטעמה.',
    'fr-FR-RemyMultilingualNeural':     'רמי — גבר. ההטעמה העשירה ביותר, צליל מעט עמום.',
    'fr-FR-VivienneMultilingualNeural': 'ויביאן — אישה. הכי בהירה, הטעמה מתונה.',
    'fr-FR-EloiseNeural':               'אלואיז — קול צעיר מאוד. פחות מתאים לקריינות לימוד.',
}

# מצב ייצור הקריינות מחדש, לדיווח התקדמות לדפדפן
_regen = {'lock': threading.Lock(), 'running': False, 'done': 0,
          'total': 0, 'failed': 0, 'voice': None, 'error': None}


def run_regen(voice):
    """מייצר מחדש את כל קבצי הפרק הראשון בקול שנבחר."""
    try:
        sys.path.insert(0, os.path.join(ROOT, 'tools'))
        import regen_audio as R

        base = R.manifest()
        # לכל פריט גרסה רגילה וגרסה שהוקלטה איטית באמת
        items = [(n, t, False) for n, t in base] + \
                [(os.path.join('slow', n), t, True) for n, t in base]
        os.makedirs(os.path.join(ROOT, 'audio', 'slow'), exist_ok=True)
        with _regen['lock']:
            _regen['total'] = len(items)

        import asyncio as aio
        import edge_tts

        async def go():
            for name, text, slow in items:
                path = os.path.join(ROOT, 'audio', name)
                for attempt in range(3):
                    try:
                        await R.synth(edge_tts, text, path, voice, slow)
                        break
                    except Exception:
                        if attempt == 2:
                            with _regen['lock']:
                                _regen['failed'] += 1
                        else:
                            await aio.sleep(1.0 * (attempt + 1))
                with _regen['lock']:
                    _regen['done'] += 1

        loop = aio.new_event_loop()
        try:
            loop.run_until_complete(go())
        finally:
            loop.close()

        R.save_voice(voice)
        # הקריינות של מילים שהוספת נוצרה בקול הקודם — מנקים כדי שתיווצר מחדש
        for f in os.listdir(CUSTOM_AUDIO):
            if f.endswith('.mp3'):
                try:
                    os.remove(os.path.join(CUSTOM_AUDIO, f))
                except OSError:
                    pass
    except Exception as e:
        with _regen['lock']:
            _regen['error'] = str(e)[:200]
    finally:
        with _regen['lock']:
            _regen['running'] = False


def audio_version() -> int:
    """חותמת זמן של תיקיית האודיו. משתנה בכל ייצור מחדש של הקריינות."""
    stamps = [0]
    for p in (os.path.join(ROOT, 'audio'),
              os.path.join(ROOT, 'audio', 'slow'),
              os.path.join(ROOT, 'data', 'voice.json')):
        try:
            stamps.append(int(os.path.getmtime(p)))
        except OSError:
            pass
    return max(stamps)


def slug(text: str) -> str:
    h = hashlib.sha1(text.encode('utf-8')).hexdigest()[:16]
    return h + '.mp3'


def _edge_tts(text: str, slow: bool) -> bytes:
    """מייצר קריינות דרך הספק שמוגדר ב-data/tts.json.
       כך שמילים חדשות נשמעות בדיוק כמו קבצי הפרק הראשון,
       גם אם הוחלף ספק (ElevenLabs / Google)."""
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    import providers
    return providers.synthesize(text, slow=slow)


def _legacy_tts(text: str) -> bytes:
    """רשת רזרבה אם edge-tts לא מותקן. איכות נמוכה — נשמע סינתטי."""
    q = urllib.parse.quote(text)
    url = ('https://translate.google.com/translate_tts'
           f'?ie=UTF-8&q={q}&tl=fr&client=tw-ob')
    req = urllib.request.Request(url, headers={
        'User-Agent': UA,
        'Referer': 'https://translate.google.com/',
        'Accept': 'audio/mpeg,*/*',
    })
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read()


def fetch_tts(text: str, slow: bool = False) -> bytes:
    """מביא קריינות צרפתית לטקסט, עם מרווח קטן בין קריאות."""
    with _tts_lock:
        gap = time.time() - _last_call[0]
        if gap < 0.3:
            time.sleep(0.3 - gap)
        try:
            try:
                data = _edge_tts(text, slow)
            except ImportError:
                data = _legacy_tts(text)
        finally:
            _last_call[0] = time.time()
    if not data or len(data) < 1200:
        raise ValueError('audio too small')
    return data


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    # ---- שקט בלוג: לא מציפים את הטרמינל בכל בקשה לקובץ ----
    def log_message(self, fmt, *args):
        msg = fmt % args
        if '/api/' in msg and ' 200 ' not in msg:
            sys.stderr.write('[FrenchCoach] %s\n' % msg)

    def end_headers(self):
        # מונע קאשינג של קבצי הקוד כדי שעדכונים ייראו מיד
        p = self.path.split('?')[0]
        if p.endswith(('.js', '.css', '.html', '/')):
            self.send_header('Cache-Control', 'no-store')
        elif p.endswith('.mp3'):
            self.send_header('Cache-Control', 'public, max-age=31536000')
        super().end_headers()

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)

        if parsed.path == '/api/health':
            return self._json(200, {
                'ok': True,
                'port': PORT,
                'cached': len(os.listdir(CUSTOM_AUDIO)),
                'voice': current_voice(),
                # חותמת שמשתנה בכל פעם שהקריינות נוצרת מחדש. הדפדפן מוסיף
                # אותה לכתובות האודיו, וכך הקבצים הישנים לא נתקעים בזיכרון.
                'audio_version': audio_version(),
            })

        if parsed.path == '/api/tts':
            qs = urllib.parse.parse_qs(parsed.query)
            text = (qs.get('text') or [''])[0].strip()
            slow = (qs.get('slow') or ['0'])[0] == '1'
            if not text:
                return self._json(400, {'error': 'missing text'})
            if len(text) > 190:
                return self._json(400, {'error': 'text too long', 'max': 190})
            # מנקה תווי בקרה, משאיר תווים צרפתיים
            text = re.sub(r'[\x00-\x1f\x7f]', ' ', text).strip()
            name = ('slow-' if slow else '') + slug(text)
            path = os.path.join(CUSTOM_AUDIO, name)

            if not (os.path.exists(path) and os.path.getsize(path) > 1200):
                try:
                    data = fetch_tts(text, slow)
                    tmp = path + '.part'
                    with open(tmp, 'wb') as f:
                        f.write(data)
                    os.replace(tmp, path)
                except Exception as e:  # אין רשת / השירות חסם
                    return self._json(503, {'error': 'tts_unavailable',
                                            'detail': str(e)[:160]})
            self.path = '/audio/custom/' + name
            return SimpleHTTPRequestHandler.do_GET(self)

        return SimpleHTTPRequestHandler.do_GET(self)


def port_free(p):
    """האם אפשר לתפוס את הפורט. משתמש באותן הגדרות כמו השרת עצמו,
       אחרת פורט שרק עכשיו שוחרר נראה בטעות כתפוס."""
    with socket.socket() as s:
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            s.bind((HOST, p))
            return True
        except OSError:
            return False


def main():
    global PORT
    if not port_free(PORT):
        # אם הפורט תפוס, כנראה שהשרת כבר רץ
        print(f'FrenchCoach כבר רץ בכתובת http://localhost:{PORT}')
        return 0
    srv = ThreadingHTTPServer((HOST, PORT), Handler)
    url = f'http://localhost:{PORT}/'
    print('━' * 52)
    print('  FrenchCoach פעיל')
    print(f'  כתובת:  {url}')
    print('  לעצירה: Ctrl+C')
    print('━' * 52, flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print('\nFrenchCoach נעצר.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
