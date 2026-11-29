#!/usr/bin/env python3
"""
build_static.py — בונה גרסה שאפשר להעלות לאינטרנט
==================================================
יוצר תיקיית dist/ שאפשר לגרור לכל שירות אחסון חינמי
(Netlify, Cloudflare Pages, GitHub Pages) ולקבל כתובת אמיתית
שאפשר לשלוח לחברים.

מה עובד בגרסה הזו אצל כל מי שנכנס:
  • כל 144 קבצי הקריינות
  • כל התרגילים, הדיאלוג והמצגת
  • המיקרופון ומשוב ההגייה (כי אחסון כזה נותן HTTPS)
  • התקדמות אישית — נשמרת אצל כל אחד בדפדפן שלו בנפרד

מה לא עובד שם:
  • יצור קריינות למילים חדשות. מי שיוסיף מילה משלו יקבל
    קול דפדפן במקום קול אולפן. אצלך מקומית זה ממשיך לעבוד.

שימוש:   python3 tools/build_static.py
"""
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist')

COPY_DIRS = ['audio', 'css', 'js', 'data']
COPY_FILES = ['index.html']


def audio_version():
    stamps = [0]
    for p in (os.path.join(ROOT, 'audio'), os.path.join(ROOT, 'data', 'voice.json')):
        try:
            stamps.append(int(os.path.getmtime(p)))
        except OSError:
            pass
    return max(stamps)


def main():
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST)

    for d in COPY_DIRS:
        src = os.path.join(ROOT, d)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(DIST, d))
    for f in COPY_FILES:
        shutil.copy2(os.path.join(ROOT, f), os.path.join(DIST, f))

    # הקריינות של מילים שהוספת היא אישית — לא מעלים אותה לאינטרנט
    custom = os.path.join(DIST, 'audio', 'custom')
    if os.path.isdir(custom):
        shutil.rmtree(custom)

    # חותמת הגרסה משקפת את השינוי האחרון בכל קובצי המקור, לא רק באודיו
    def latest_source_mtime():
        stamps = [audio_version()]
        for d in ('data', 'js', 'css'):
            dd = os.path.join(ROOT, d)
            if os.path.isdir(dd):
                for f in os.listdir(dd):
                    try: stamps.append(int(os.path.getmtime(os.path.join(dd, f))))
                    except OSError: pass
        try: stamps.append(int(os.path.getmtime(os.path.join(ROOT, 'index.html'))))
        except OSError: pass
        return max(stamps)
    ver = latest_source_mtime()

    # בגרסה המקוונת אין שרת: מקבעים את חותמת הקאש ומכבים את הניסיון לפנות אליו
    audio_js = os.path.join(DIST, 'js', 'audio.js')
    with open(audio_js, encoding='utf-8') as f:
        s = f.read()
    s = s.replace("  let audioVersion = '';",
                  f"  let audioVersion = '{ver}';   /* נקבע בזמן הבנייה */")
    s = s.replace("  let serverTts = true;         // האם /api/tts זמין",
                  "  let serverTts = false;        // אין שרת בגרסה המקוונת")
    s = s.replace("""  async function serverAvailable() {
    try {
      const r = await fetch('/api/health', { cache: 'no-store' });""",
                  """  async function serverAvailable() {
    if (!IS_LOCAL) { serverTts = false; return false; }
    try {
      const r = await fetch('/api/health', { cache: 'no-store' });""")
    s = s.replace("const Audio_ = (() => {",
                  "const IS_LOCAL = /^(localhost|127\\.0\\.0\\.1|\\[::1\\])$/.test(location.hostname);\n\nconst Audio_ = (() => {")
    with open(audio_js, 'w', encoding='utf-8') as f:
        f.write(s)

    # מסך ההגדרות: מסתיר את החלפת הקריין, שדורשת שרת
    app_js = os.path.join(DIST, 'js', 'app.js')
    with open(app_js, encoding='utf-8') as f:
        a = f.read()
    a = a.replace("""          h('a', { class: 'btn primary', href: 'demo/', target: '_blank', rel: 'noopener',
                   text: '🔊 הקשב והחלף קריין' })))""",
                  """          IS_LOCAL
            ? h('a', { class: 'btn primary', href: 'demo/', target: '_blank',
                       rel: 'noopener', text: '🔊 הקשב והחלף קריין' })
            : null))""")
    a = a.replace("""        const r = await fetch('/api/tts?text=' + encodeURIComponent(it.fr), { cache: 'force-cache' });
        r.ok ? done++ : failed++;""",
                  """        if (!IS_LOCAL) { failed++; continue; }
        const r = await fetch('/api/tts?text=' + encodeURIComponent(it.fr), { cache: 'force-cache' });
        r.ok ? done++ : failed++;""")
    a = a.replace("""    toast(failed
      ? `קריינות הוכנה ל-${done} מילים. ל-${failed} לא הצלחתי — ינוסה שוב בהשמעה.`
      : `קריינות צרפתית מוכנה לכל ${done} המילים.`);""",
                  """    toast(IS_LOCAL
      ? (failed ? `קריינות הוכנה ל-${done} מילים. ל-${failed} לא הצלחתי — ינוסה שוב בהשמעה.`
                : `קריינות צרפתית מוכנה לכל ${done} המילים.`)
      : `${items.length} מילים נשמרו. הן יושמעו בקול הדפדפן.`);""")
    with open(app_js, 'w', encoding='utf-8') as f:
        f.write(a)

    # כותרות לשירותי האחסון: אודיו נשמר לאורך זמן, הקוד תמיד טרי
    with open(os.path.join(DIST, '_headers'), 'w', encoding='utf-8') as f:
        f.write("/audio/*\n  Cache-Control: public, max-age=31536000, immutable\n"
                "/*.html\n  Cache-Control: no-cache\n"
                "/js/*\n  Cache-Control: no-cache\n"
                "/css/*\n  Cache-Control: no-cache\n")


    # חותמת גרסה לכל קובצי הקוד, כדי שהדפדפן ימשוך גרסה טרייה בכל עדכון
    import re as _re
    idx_path = os.path.join(DIST, 'index.html')
    with open(idx_path, encoding='utf-8') as f:
        idx = f.read()
    def _ver(m):
        src = m.group(1)
        if src.startswith('http') or '?' in src:
            return m.group(0)
        return '<script src="' + src + '?v=' + str(ver) + '">'
    idx = _re.sub(r'<script src="([^"]+)">', _ver, idx)
    with open(idx_path, 'w', encoding='utf-8') as f:
        f.write(idx)

    n_audio = sum(len([x for x in files if x.endswith('.mp3')])
                  for _, _, files in os.walk(os.path.join(DIST, 'audio')))
    size = sum(os.path.getsize(os.path.join(dp, f))
               for dp, _, fs in os.walk(DIST) for f in fs) / 1048576

    print('הגרסה המקוונת מוכנה.\n')
    print(f'  תיקייה:        {DIST}')
    print(f'  קבצי קריינות:  {n_audio}')
    print(f'  גודל כולל:     {size:.1f} MB')
    print(f'  חותמת קאש:     {ver}')
    print('\nמה לעשות עכשיו:')
    print('  1. היכנס ל-https://app.netlify.com/drop')
    print(f'  2. גרור לשם את התיקייה dist')
    print('  3. תקבל כתובת שאפשר לשלוח לחברים')
    print('\nהרץ שוב אחרי כל שינוי בתוכן או בקריינות.')


if __name__ == '__main__':
    sys.exit(main())
