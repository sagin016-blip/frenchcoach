#!/usr/bin/env python3
"""
regen_audio.py — ייצור מחדש של כל קבצי הקריינות
================================================
מייצר את 101 קבצי האודיו של הפרק הראשון בקול נוירוני של Azure
(דרך edge-tts), במקום מנוע ה-TTS הישן שנשמע סינתטי.

שימוש:
    python3 tools/regen_audio.py                      # הקול שמוגדר כברירת מחדל
    python3 tools/regen_audio.py fr-FR-DeniseNeural   # קול אחר
    python3 tools/regen_audio.py --list               # הקולות הזמינים

הסקריפט קורא את רשימת הטקסטים ישירות מ-data/vocab.js, כך שאם
מוסיפים שם תוכן — מריצים שוב והקבצים החסרים נוצרים.
"""
import asyncio
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(ROOT, 'audio')
VOCAB = os.path.join(ROOT, 'data', 'vocab.js')
VOICE_FILE = os.path.join(ROOT, 'data', 'voice.json')

DEFAULT_VOICE = 'fr-FR-HenriNeural'

VOICES = {
    'fr-FR-HenriNeural':                'גבר, מבוגר. איזון בין טבעיות לבהירות — ברירת המחדל.',
    'fr-FR-DeniseNeural':               'אישה, מבוגרת. רגועה ומאוד ברורה, פחות הטעמה.',
    'fr-FR-RemyMultilingualNeural':     'גבר. ההטעמה הכי עשירה, הצליל מעט עמום יותר.',
    'fr-FR-VivienneMultilingualNeural': 'אישה. בהירה מאוד, הטעמה מתונה.',
    'fr-FR-EloiseNeural':               'קול צעיר מאוד (גובה חריג). פחות מתאים לקריינות לימוד.',
}


def load_voice():
    try:
        with open(VOICE_FILE, encoding='utf-8') as f:
            return json.load(f).get('voice', DEFAULT_VOICE)
    except Exception:
        return DEFAULT_VOICE


def save_voice(v):
    os.makedirs(os.path.dirname(VOICE_FILE), exist_ok=True)
    with open(VOICE_FILE, 'w', encoding='utf-8') as f:
        json.dump({'voice': v}, f, ensure_ascii=False, indent=2)


def manifest():
    """קורא את כל קובצי השיעורים ומחזיר [(filename, french_text), ...]"""
    node = subprocess.run(['node', '-e', f'''
      const fs=require('fs'), vm=require('vm');
      let src='';
      for (const f of ['data/vocab.js','data/lesson2.js','data/lesson3.js','data/lessons.js'])
        src += fs.readFileSync({json.dumps(ROOT)}+'/'+f,'utf8') + '\\n';
      const d = vm.runInNewContext(src+';({{LESSONS_DATA}})');
      const out=[];
      for (const L of d.LESSONS_DATA) {{
        for (const v of L.vocab) {{ out.push([v.id+'.mp3', v.fr]);
                                    if (v.ex) out.push([v.id+'-ex.mp3', v.ex.fr]); }}
        for (const l of (L.listening||[])) out.push([l.id+'.mp3', l.fr]);
        for (const c of (L.cloze||[]))     out.push([c.id+'.mp3', c.fr.replace('___', c.blank)]);
        if (L.dialogue) for (const x of L.dialogue.lines) out.push([x.id+'.mp3', x.fr]);
        if (L.presentation) for (const p of L.presentation.slides) out.push([p.id+'.mp3', p.fr]);
      }}
      console.log(JSON.stringify(out));
    '''], capture_output=True, text=True, cwd=ROOT)
    if node.returncode:
        sys.exit('לא הצלחתי לקרוא את קובצי השיעורים:\n' + node.stderr)
    return json.loads(node.stdout)


async def synth(edge_tts, text, path, voice, slow=False, provider=None, rate=None):
    """slow=True מייצר הקלטה איטית אמיתית, ולא האטה דיגיטלית של הקובץ הרגיל.
       ההבדל נשמע: האטה דיגיטלית מעוותת את הצליל ונשמעת מלאכותית.

       edge_tts מועבר לתאימות לאחור; הייצור עצמו עובר דרך providers,
       כך שהחלפת ספק (ElevenLabs / Google) לא דורשת שינוי כאן."""
    import providers
    data = await asyncio.get_event_loop().run_in_executor(
        None, lambda: providers.synthesize(text, provider, voice, slow, rate))
    tmp = path + '.part'
    with open(tmp, 'wb') as f:
        f.write(data)
    if os.path.getsize(tmp) < 1200:
        os.remove(tmp)
        raise ValueError('קובץ קטן מדי')
    os.replace(tmp, path)


def _normal_path(slow_path):
    d, n = os.path.split(slow_path)
    return os.path.join(os.path.dirname(d), n)


async def ensure_slower(edge_tts, text, path, voice, provider):
    """מוודא שההקלטה האיטית באמת איטית מהרגילה.

       חלק מהקולות (במיוחד הרב-לשוניים) מתעלמים מבקשת ההאטה
       כשמדובר במילה בודדת. במקרה כזה מנסים האטה חזקה יותר, ואם
       גם זה לא עוזר — מוחקים את הקובץ האיטי, כך שהמערכת תיפול
       חזרה להאטה בנגן. עדיף צליל מעט מעוות מאשר כפתור שלא עושה כלום.

       שני הקבצים מגיעים מאותו שירות בקצב סיביות קבוע, ולכן
       היחס בין הגדלים שווה ליחס בין המשכים."""
    base = _normal_path(path)
    if not os.path.exists(base):
        return
    ref = os.path.getsize(base)
    if ref <= 0:
        return
    for rate in ('-50%', '-65%'):
        if os.path.getsize(path) / ref >= 1.15:
            return
        await synth(edge_tts, text, path, voice, True, provider, rate)
    if os.path.getsize(path) / ref < 1.15:
        os.remove(path)


async def main():
    args = [a for a in sys.argv[1:]]
    if '--list' in args:
        sys.path.insert(0, os.path.join(ROOT, 'tools'))
        import providers
        print(providers.describe())
        return

    force = '--force' in args
    args = [a for a in args if not a.startswith('--')]
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    import providers

    cfg = providers.load_config()
    voice = args[0] if args else cfg['voice']

    # מזהים אוטומטית לאיזה ספק שייך הקול שנבחר
    provider = cfg['provider']
    for p, vs in providers.VOICES.items():
        if voice in vs:
            provider = p
            break
    ok, why = providers.available(provider)
    if not ok:
        sys.exit(f'הספק {provider} אינו זמין: {why}')
    if voice in getattr(providers, 'MULTILINGUAL', set()) and '--allow-multilingual' not in sys.argv:
        sys.exit(
            f'{voice} הוא קול רב־לשוני.\n'
            'במילה בודדת בלי הקשר הוא עלול לזהות שפה לא נכונה ולהגות אותה\n'
            'בפונטיקה זרה — נבדק ואומת על Mourir, Déduire ו-Tu dois comparer.\n'
            'השתמש בקול צרפתי בלבד, למשל fr-FR-HenriNeural.\n'
            'להתעלם מהאזהרה: הוסף --allow-multilingual')
    edge_tts = None

    base = manifest()
    # לכל פריט שתי גרסאות: קצב טבעי, וקצב איטי שהוקלט איטי באמת
    items = [(n, t, False) for n, t in base] + \
            [('slow/' + n, t, True) for n, t in base]
    os.makedirs(AUDIO, exist_ok=True)
    os.makedirs(os.path.join(AUDIO, 'slow'), exist_ok=True)
    print(f'ספק: {provider}  |  קול: {voice}')
    print(f'{len(items)} קבצים ({len(base)} רגילים + {len(base)} איטיים). מתחיל…\n',
          flush=True)

    ok = skip = fail = 0
    bad = []
    for i, (name, text, slow) in enumerate(items, 1):
        path = os.path.join(AUDIO, name)
        if not force and os.path.exists(path) and os.path.getsize(path) > 1200:
            skip += 1
            continue
        for attempt in range(3):
            try:
                await synth(edge_tts, text, path, voice, slow, provider)
                if slow:
                    await ensure_slower(edge_tts, text, path, voice, provider)
                ok += 1
                break
            except Exception as e:
                if attempt == 2:
                    fail += 1
                    bad.append(name)
                    print(f'  נכשל: {name} ({e})')
                else:
                    await asyncio.sleep(1.2 * (attempt + 1))
        if i % 25 == 0:
            print(f'  …{i}/{len(items)}', flush=True)

    providers.save_config(provider, voice)
    print(f'\nסיום: {ok} נוצרו, {skip} היו קיימים, {fail} נכשלו')
    if bad:
        print('לא נוצרו:', ', '.join(bad))
        print('הרץ שוב כדי לנסות שוב רק את החסרים.')
    else:
        print('כל קבצי הקריינות מוכנים.')


if __name__ == '__main__':
    asyncio.run(main())
