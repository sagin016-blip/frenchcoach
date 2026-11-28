const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

/* ============================================================
   audio.js — מנוע הקריינות
   ------------------------------------------------------------
   עקרון: קריינות צרפתית אמיתית, לא קולות מערכת רובוטיים.
   שלוש שכבות, בסדר עדיפות יורד:

   1. קבצי אולפן שהוכנו מראש (audio/<id>.mp3)
      — כל מילה, משפט דוגמה, דיאלוג ושקף מצגת בפרק הראשון.
   2. ייצור לפי דרישה דרך השרת (/api/tts)
      — לכל טקסט חדש שתוסיף. נשמר במאגר ומהפעם הבאה מוגש מקומית.
   3. קול הדפדפן (speechSynthesis) — רשת רזרבה בלבד, אם אין שרת/רשת.

   השמעה איטית נעשית בהאטת הקובץ עצמו (preservesPitch) ולא
   בקול אחר — כך הצליל נשאר אותו קריין.
   ============================================================ */

const Audio_ = (() => {
  const cache = new Map();      // url -> HTMLAudioElement
  const pcmCache = new Map();   // url -> Float32Array (לניתוח הגייה)
  let current = null;
  let ctx = null;
  const listeners = new Set();
  let serverTts = true;         // האם /api/tts זמין
  let voice = null;             // קול דפדפן נבחר

  /* ---------- הקשר אודיו (נדרש לניתוח) ---------- */
  function audioCtx() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* ---------- קולות דפדפן, לרזרבה ---------- */
  function pickVoice() {
    if (!window.speechSynthesis) return null;
    const all = speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang));
    if (!all.length) return null;
    // מעדיפים קולות מוגברים/פרמיום של צרפתית־צרפת
    const score = v => {
      let s = 0;
      if (/fr[-_]FR/i.test(v.lang)) s += 10;
      if (/premium|enhanced|siri|neural/i.test(v.name)) s += 8;
      if (/thomas|audrey|aur[eé]lie|marie|nicolas|amelie|am[eé]lie/i.test(v.name)) s += 4;
      if (v.localService) s += 1;
      return s;
    };
    all.sort((a, b) => score(b) - score(a));
    return all[0];
  }
  if (window.speechSynthesis) {
    voice = pickVoice();
    speechSynthesis.addEventListener('voiceschanged', () => { voice = pickVoice(); });
  }

  function voiceInfo() {
    return voice ? { name: voice.name, lang: voice.lang } : null;
  }

  /* ---------- מצב נגינה ---------- */
  function emit(state, key) {
    listeners.forEach(fn => { try { fn(state, key); } catch (_) {} });
  }
  function onState(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  function stop() {
    if (current) {
      try { current.pause(); current.currentTime = 0; } catch (_) {}
      current = null;
    }
    if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (_) {}
    emit('idle', null);
  }

  /* ---------- בניית URL ----------
     לקבצי האודיו יש קאשינג ארוך (הם לא משתנים ביום־יום), ולכן מצורפת
     להם חותמת שמתעדכנת בכל ייצור מחדש של הקריינות. בלי זה הדפדפן
     היה ממשיך להשמיע את הקבצים הישנים גם אחרי החלפת הקריין. */
  let audioVersion = '';
  function urlForId(id, slow) {
    const p = slow ? `audio/slow/${encodeURIComponent(id)}.mp3`
                   : `audio/${encodeURIComponent(id)}.mp3`;
    return p + (audioVersion ? `?v=${audioVersion}` : '');
  }
  function urlForText(text, slow) {
    return `/api/tts?text=${encodeURIComponent(text)}${slow ? '&slow=1' : ''}`;
  }

  function el(url) {
    let a = cache.get(url);
    if (!a) {
      a = new window.Audio(url);
      a.preload = 'auto';
      cache.set(url, a);
    }
    return a;
  }

  /* ---------- חיתוך שקט ----------
     מנוע הקריינות מרפד כל קובץ לאורך קבוע: מילה בודדת יוצאת קובץ
     של 1.87 שניות כשהדיבור עצמו נמשך כ-0.4. בלי חיתוך, כל לחיצה
     נגמרת בשנייה וחצי של אוויר — וזה מה שגורם למערכת להרגיש איטית
     ומכנית, במיוחד בתרגילים עם הרבה לחיצות ברצף.

     החישוב נעשה פעם אחת לכל קובץ ונשמר. אם הוא עוד לא מוכן,
     הקובץ מתנגן במלואו — בלי להוסיף שום השהיה ללחיצה. */
  const trims = new Map();     // url -> {start, end}
  const trimming = new Set();

  function computeTrim(samples, rate) {
    const hop = Math.max(1, Math.round(rate * 0.01));
    const env = [];
    for (let i = 0; i + hop <= samples.length; i += hop) {
      let s = 0;
      for (let k = i; k < i + hop; k++) s += samples[k] * samples[k];
      env.push(Math.sqrt(s / hop));
    }
    if (!env.length) return null;
    const peak = Math.max(...env);
    if (peak < 1e-4) return null;
    const th = peak * 0.035;
    let a = 0, b = env.length - 1;
    while (a < env.length && env[a] < th) a++;
    while (b > a && env[b] < th) b--;
    if (b <= a) return null;
    // מרווח קטן משני הצדדים, כדי לא לקטוע עיצור פותח או סוגר
    const start = Math.max(0, (a * 0.01) - 0.06);
    const end = Math.min(samples.length / rate, ((b + 1) * 0.01) + 0.12);
    return (end - start) > 0.15 ? { start, end } : null;
  }

  function warmTrim(url) {
    if (trims.has(url) || trimming.has(url)) return;
    trimming.add(url);
    fetch(url).then(r => r.arrayBuffer())
      .then(buf => audioCtx().decodeAudioData(buf))
      .then(ab => { trims.set(url, computeTrim(ab.getChannelData(0), ab.sampleRate)); })
      .catch(() => { trims.set(url, null); })
      .finally(() => trimming.delete(url));
  }

  /* ---------- בדיקה אם קובץ אולפן קיים ---------- */
  const existsCache = new Map();
  async function exists(url) {
    if (existsCache.has(url)) return existsCache.get(url);
    const p = fetch(url, { method: 'HEAD' })
      .then(r => r.ok && (r.headers.get('content-length') === null ||
                          +r.headers.get('content-length') > 1200))
      .catch(() => false);
    existsCache.set(url, p);
    return p;
  }

  /* ---------- הנגן המרכזי ----------
     opts: { id, text, slow, rate, key }
     id   — אם יש קובץ אולפן, הוא קודם לכל.
     text — טקסט צרפתי; ישמש לייצור בשרת או לקול הדפדפן.
  */
  async function play({ id, text, slow = false, rate = 1, key = null } = {}) {
    stop();
    const k = key || id || text || '';
    emit('loading', k);

    const tryUrl = async (url, digitalSlow) => {
      const a = el(url);
      // האטה דיגיטלית רק כשאין הקלטה איטית אמיתית — היא מעוותת את הצליל
      a.playbackRate = digitalSlow ? 0.68 : rate;
      if ('preservesPitch' in a) a.preservesPitch = true;
      if ('mozPreservesPitch' in a) a.mozPreservesPitch = true;
      current = a;
      const cut = trims.get(url);          // null או undefined = מנגנים הכל
      if (!trims.has(url)) warmTrim(url);  // לפעם הבאה, ברקע
      let stopTimer = null;
      await new Promise((res, rej) => {
        const ok = () => { cleanup(); res(); };
        const bad = () => { cleanup(); rej(new Error('audio error')); };
        const cleanup = () => {
          clearTimeout(stopTimer);
          a.removeEventListener('ended', ok);
          a.removeEventListener('error', bad);
        };
        a.addEventListener('ended', ok, { once: true });
        a.addEventListener('error', bad, { once: true });
        try { a.currentTime = cut ? cut.start : 0; } catch (_) { a.currentTime = 0; }
        a.play().then(() => {
          emit('playing', k);
          if (cut) {
            const span = (cut.end - cut.start) / (a.playbackRate || 1);
            stopTimer = setTimeout(() => {
              try { a.pause(); } catch (_) {}
              ok();
            }, Math.max(120, span * 1000 + 40));
          }
        }).catch(bad);
      });
      emit('idle', k);
    };

    // 1. קובץ אולפן. באיטי — מחפשים קודם הקלטה שהוקלטה איטית באמת,
    //    ורק אם אין כזו נופלים להאטה דיגיטלית של הקובץ הרגיל.
    if (id) {
      if (slow) {
        const slowUrl = urlForId(id, true);
        if (await exists(slowUrl)) {
          try { return await tryUrl(slowUrl, false); } catch (_) {}
        }
      }
      const url = urlForId(id);
      if (await exists(url)) {
        try { return await tryUrl(url, slow); } catch (_) {}
      }
    }
    // 2. ייצור בשרת — השרת מייצר איטי אמיתי, ולכן בלי האטה דיגיטלית
    if (text && serverTts) {
      try { return await tryUrl(urlForText(text, slow), false); }
      catch (_) { serverTts = false; }
    }
    // 3. קול דפדפן
    if (text && window.speechSynthesis) {
      return new Promise(res => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'fr-FR';
        if (voice) u.voice = voice;
        u.rate = slow ? 0.55 : 0.92;
        u.onend = () => { emit('idle', k); res(); };
        u.onerror = () => { emit('idle', k); res(); };
        emit('playing', k);
        speechSynthesis.speak(u);
      });
    }
    emit('idle', k);
    throw new Error('no-audio-available');
  }

  /* ---------- השמעת רצף (דיאלוג) ---------- */
  let seqToken = { cancelled: false };
  function startSequence(items, opts) {
    seqToken.cancelled = true;
    seqToken = { cancelled: false };
    const mine = seqToken;
    const guard = { get cancelled() { return mine.cancelled; } };
    return (async () => {
      for (let i = 0; i < items.length; i++) {
        if (guard.cancelled) return;
        if (opts && opts.onItem) opts.onItem(items[i], i);
        try { await play(items[i]); } catch (_) {}
        if (guard.cancelled) return;
        await new Promise(r => setTimeout(r, (opts && opts.gap) || 420));
      }
      if (opts && opts.onDone && !guard.cancelled) opts.onDone();
    })();
  }
  function cancelSequence() { seqToken.cancelled = true; stop(); }

  /* ---------- פענוח לדגימות, לצורך השוואת הגייה ---------- */
  async function pcm(urlOrOpts) {
    const o = typeof urlOrOpts === 'string' ? { id: urlOrOpts } : urlOrOpts;
    let url = null;
    if (o.id && await exists(urlForId(o.id))) url = urlForId(o.id);
    else if (o.text && serverTts) url = urlForText(o.text, false);
    if (!url) return null;
    if (pcmCache.has(url)) return pcmCache.get(url);
    try {
      const buf = await (await fetch(url)).arrayBuffer();
      const ab = await audioCtx().decodeAudioData(buf);
      const data = { samples: ab.getChannelData(0), rate: ab.sampleRate,
                     duration: ab.duration };
      pcmCache.set(url, data);
      return data;
    } catch (_) { return null; }
  }

  /* ---------- חימום: טוען מראש קבצים שיידרשו מיד ---------- */
  function warm(ids) {
    ids.slice(0, 24).forEach(id => {
      try { el(urlForId(id)).load(); } catch (_) {}
      try { warmTrim(urlForId(id)); } catch (_) {}
    });
  }

  let voiceName = null;
  async function serverAvailable() {
    // באתר המקוון אין שרת מקומי — לא מנסים לפנות אליו בכלל
    if (!IS_LOCAL) { serverTts = false; return false; }
    try {
      const r = await fetch('/api/health', { cache: 'no-store' });
      const j = await r.json();
      serverTts = !!j.ok;
      if (j.audio_version) audioVersion = String(j.audio_version);
      if (j.voice) voiceName = j.voice;
      return serverTts;
    } catch (_) { serverTts = false; return false; }
  }
  function narrator() { return voiceName; }

  return { play, stop, onState, pcm, warm, audioCtx, voiceInfo, narrator,
           startSequence, cancelSequence, serverAvailable,
           get hasServerTts() { return serverTts; } };
})();
