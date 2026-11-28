/* ============================================================
   store.js — זיכרון אישי וחזרה חכמה
   ------------------------------------------------------------
   לכל מילה מנוהלים שלושה מסלולי שליטה בנפרד:

     read    — אני מזהה את המילה כשאני קורא אותה
     listen  — אני מזהה אותה כשאני שומע אותה
     speak   — אני מצליח להגות אותה

   ההפרדה הזו היא העיקר: היא מאפשרת למערכת לזהות מילה שאתה
   מבין בעין אבל מפספס באוזן, ולבנות לה תרגילי האזנה ממוקדים.

   חישוב מרווחי החזרה הוא SM-2 מותאם: תשובה טובה מרחיקה את
   החזרה הבאה, תשובה גרועה מחזירה את המילה לתחילת התור ומורידה
   את "קלות" המילה, כך שהיא תחזור שוב ושוב עד שהיא נתפסת.

   הנתונים נשמרים ב-localStorage של הדפדפן ולא נעלמים כשסוגרים
   את האתר. יש גם גיבוי לקובץ וטעינה ממנו, כדי שלא יאבד כלום.
   ============================================================ */

const Store = (() => {
  const KEY = 'frenchcoach.v1';
  const TRACKS = ['read', 'listen', 'speak'];
  const DAY = 86400000;

  const blankTrack = () => ({
    ease: 2.3, interval: 0, due: 0, reps: 0, lapses: 0,
    last: null, scores: []
  });

  const defaults = () => ({
    version: 1,
    created: Date.now(),
    words: {},          // id -> { tracks, meta }
    custom: {},         // id -> מילה שהוספת
    lessons: [],        // אצווֹת שבועיות
    stats: { xp: 0, sessions: 0, byDay: {}, lastActive: null, streak: 0, bestStreak: 0 },
    materials: {},     // lessonId -> טקסט חופשי
    materialsDir: {},  // lessonId -> 'rtl' | 'ltr'
    log: [],            // 300 הפעולות האחרונות
    settings: { autoplay: true, slowFirst: false, dailyGoal: 15 }
  });

  let db = defaults();
  let saveTimer = null;
  const subs = new Set();

  /* ---------- העברת נתונים ממזהי שיעור ישנים ----------
     כששונה מבנה השיעורים, מזהה שיעור 1 השתנה. חומרים שנכתבו
     לפני השינוי נשמרו תחת המזהה הישן ולכן הפסיקו להופיע.
     הם לא נמחקו — כאן הם מועברים למזהה החדש. */
  const ID_MIGRATIONS = {
    'lesson-2026-11-21': 'lesson-1'
  };

  function migrate() {
    let moved = 0;
    for (const [oldId, newId] of Object.entries(ID_MIGRATIONS)) {
      if (db.materials && db.materials[oldId] !== undefined) {
        const incoming = db.materials[oldId];
        // לא דורסים טקסט שכבר קיים תחת המזהה החדש — מצרפים
        if (db.materials[newId]) {
          if (db.materials[newId] !== incoming) {
            db.materials[newId] = db.materials[newId] + '\n\n' + incoming;
          }
        } else {
          db.materials[newId] = incoming;
        }
        delete db.materials[oldId];
        moved++;
      }
      if (db.materialsDir && db.materialsDir[oldId] !== undefined) {
        if (!db.materialsDir[newId]) db.materialsDir[newId] = db.materialsDir[oldId];
        delete db.materialsDir[oldId];
      }
      db.lessons.forEach(l => { if (l.id === oldId) l.id = newId; });
    }
    if (moved) {
      try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) {}
      console.info('FrenchCoach: הועברו חומרים מ-' + moved + ' שיעורים למזהה החדש');
    }
    return moved;
  }

  /* חומרים ששמורים תחת מזהה שלא מוכר לאף שיעור קיים.
     לא נמחקים לעולם — מוצגים בהגדרות כדי שאפשר יהיה לשחזר. */
  function orphanMaterials(knownIds) {
    const known = new Set(knownIds);
    const out = [];
    for (const [id, text] of Object.entries(db.materials || {})) {
      if (!known.has(id) && text && text.trim()) out.push({ id, text });
    }
    return out;
  }

  /* ---------- קריאה וכתיבה ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        db = Object.assign(defaults(), parsed);
        db.stats = Object.assign(defaults().stats, parsed.stats || {});
        db.settings = Object.assign(defaults().settings, parsed.settings || {});
      }
    } catch (_) { db = defaults(); }
    migrate();
    return db;
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(db)); }
      catch (e) { console.warn('שמירה נכשלה', e); }
    }, 180);
    subs.forEach(fn => { try { fn(db); } catch (_) {} });
  }
  function onChange(fn) { subs.add(fn); return () => subs.delete(fn); }

  /* ---------- רשומת מילה ---------- */
  function word(id) {
    if (!db.words[id]) {
      db.words[id] = {
        id,
        tracks: { read: blankTrack(), listen: blankTrack(), speak: blankTrack() },
        firstSeen: Date.now(),
        seen: 0,
        earGapFlag: false
      };
    }
    const w = db.words[id];
    TRACKS.forEach(t => { if (!w.tracks[t]) w.tracks[t] = blankTrack(); });
    return w;
  }

  /* ---------- דיוק מתגלגל (5 התשובות האחרונות) ---------- */
  function acc(id, track) {
    const t = word(id).tracks[track];
    if (!t.scores.length) return null;
    const last = t.scores.slice(-5);
    return last.reduce((a, b) => a + b, 0) / last.length / 5;
  }

  /* ---------- שליטה 0..1 לפי המרווח שהושג ---------- */
  function strength(id, track) {
    const t = word(id).tracks[track];
    if (!t.reps) return 0;
    const a = acc(id, track);
    const iv = Math.min(1, t.interval / 30);
    return Math.max(0, Math.min(1, (a === null ? 0 : a) * 0.65 + iv * 0.35));
  }
  function overall(id) {
    const r = strength(id, 'read'), l = strength(id, 'listen'), s = strength(id, 'speak');
    return (r + l + s) / 3;
  }

  /* ---------- דירוג תשובה: הלב של החזרה החכמה ---------- */
  function grade(id, track, g, extra) {
    g = Math.max(0, Math.min(5, g));
    const w = word(id);
    const t = w.tracks[track];
    t.scores.push(g);
    if (t.scores.length > 20) t.scores.shift();
    t.last = Date.now();

    if (g < 3) {
      // טעות: המילה חוזרת מיד לתור, והמרווח מתאפס
      t.lapses += 1;
      t.reps = Math.max(0, t.reps - 1);
      t.ease = Math.max(1.3, t.ease - 0.22);
      t.interval = 0;
      t.due = Date.now() + 1000 * 60 * 3;   // שוב בעוד שלוש דקות
    } else {
      t.reps += 1;
      if (t.reps === 1) t.interval = 1;
      else if (t.reps === 2) t.interval = 3;
      else t.interval = Math.min(180, Math.round(t.interval * t.ease) || 4);
      t.ease = Math.max(1.3, Math.min(2.8, t.ease + (0.1 - (5 - g) * 0.08)));
      t.due = Date.now() + t.interval * DAY;
    }

    w.seen += 1;
    refreshEarGap(id);

    // נקודות — דלק למוטיבציה, לא מדד להצלחה
    const xp = g >= 4 ? 10 : g === 3 ? 6 : 2;
    bumpStats(xp);
    db.log.unshift({ t: Date.now(), id, track, g, xp, extra: extra || null });
    if (db.log.length > 300) db.log.length = 300;
    save();
    return t;
  }

  /* ---------- זיהוי "מבין בעין, מפספס באוזן" ---------- */
  function refreshEarGap(id) {
    const w = word(id);
    const r = acc(id, 'read'), l = acc(id, 'listen');
    const lt = w.tracks.listen;
    w.earGapFlag = !!(r !== null && l !== null && lt.scores.length >= 2 &&
                      r >= 0.6 && (r - l) >= 0.28);
    return w.earGapFlag;
  }
  function earGapWords() {
    return Object.values(db.words).filter(w => w.earGapFlag).map(w => w.id);
  }

  /* ---------- סטטיסטיקה ורצף ימים ---------- */
  function dayKey(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function bumpStats(xp) {
    const k = dayKey(Date.now());
    db.stats.xp += xp;
    db.stats.byDay[k] = (db.stats.byDay[k] || 0) + 1;
    const prev = db.stats.lastActive;
    if (prev !== k) {
      const y = dayKey(Date.now() - DAY);
      db.stats.streak = (prev === y) ? (db.stats.streak || 0) + 1 : 1;
      db.stats.bestStreak = Math.max(db.stats.bestStreak || 0, db.stats.streak);
      db.stats.lastActive = k;
    }
  }
  function todayCount() { return db.stats.byDay[dayKey(Date.now())] || 0; }
  function liveStreak() {
    const k = dayKey(Date.now()), y = dayKey(Date.now() - DAY);
    if (db.stats.lastActive === k) return db.stats.streak || 0;
    if (db.stats.lastActive === y) return db.stats.streak || 0;
    return 0;
  }

  /* ---------- תור החזרה ----------
     מחזיר מזהי מילים לפי דחיפות, למסלול מבוקש.
     מילה שלא נלמדה כלל נחשבת חדשה ונכנסת בסוף התור.
  */
  function dueQueue(allIds, track, limit = 20) {
    const now = Date.now();
    const scored = allIds.map(id => {
      const t = word(id).tracks[track];
      const isNew = t.reps === 0 && !t.scores.length;
      const overdue = t.due ? (now - t.due) / DAY : 0;
      let pri;
      if (isNew) pri = 0.5;                       // חדשות — אחרי מה שבאמת בפיגור
      else if (t.due <= now) pri = 10 + overdue;  // בפיגור — קודם כל
      else pri = -((t.due - now) / DAY);          // עוד לא בשלה
      if (word(id).earGapFlag && track === 'listen') pri += 6;
      return { id, pri, isNew };
    });
    scored.sort((a, b) => b.pri - a.pri);
    return scored.slice(0, limit).map(s => s.id);
  }

  function dueCount(allIds, track) {
    const now = Date.now();
    return allIds.filter(id => {
      const t = word(id).tracks[track];
      return t.scores.length ? t.due <= now : false;
    }).length;
  }
  function newCount(allIds, track) {
    return allIds.filter(id => !word(id).tracks[track].scores.length).length;
  }

  /* ---------- מילים שהוספת ואצוות שבועיות ---------- */
  /* ---------- חומרים נוספים לכל שיעור ----------
     טקסט חופשי: מה שהמורה שלחה, תרגילים, הערות, קישורים. */
  function materials(lessonId) {
    return (db.materials && db.materials[lessonId]) || '';
  }
  function setMaterials(lessonId, text) {
    if (!db.materials) db.materials = {};
    db.materials[lessonId] = text;
    save();
  }

  /* כיוון הכתיבה של החומרים: עברית מימין, צרפתית משמאל */
  function materialsDir(lessonId) {
    return (db.materialsDir && db.materialsDir[lessonId]) || 'rtl';
  }
  function setMaterialsDir(lessonId, dir) {
    if (!db.materialsDir) db.materialsDir = {};
    db.materialsDir[lessonId] = dir;
    save();
  }

  /* מספר השיעור הבא, לפי מה שכבר קיים */
  function nextLessonNum() {
    const nums = db.lessons.map(l => l.num || 0);
    return Math.max(1, ...nums) + 1;
  }

  function addCustomWords(items, lessonTitle, lessonDate) {
    const lessonId = 'les-' + Date.now().toString(36);
    const ids = [];
    items.forEach((it, i) => {
      const base = (it.fr || '').toLowerCase()
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 34) || 'mot';
      let id = 'u-' + base;
      let n = 2;
      while (db.custom[id] || ids.includes(id)) { id = 'u-' + base + '-' + n++; }
      db.custom[id] = {
        id, fr: it.fr, he: it.he || '',
        ipa: it.ipa || '', hetr: it.hetr || '',
        phonemes: it.phonemes || [],
        note: it.note || '', focus: it.focus || '',
        theme: 'perso', pos: it.pos || '', gender: it.gender || '',
        ex: it.ex || null,
        custom: true, lessonId, addedAt: Date.now()
      };
      ids.push(id);
    });
    const d = lessonDate ? new Date(lessonDate) : new Date();
    db.lessons.unshift({
      id: lessonId,
      num: nextLessonNum(),
      title: (lessonTitle || '').trim(),
      dateHe: String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'),
      date: d.getTime(),
      wordIds: ids
    });
    save();
    return { lessonId, ids };
  }

  function updateCustom(id, patch) {
    if (!db.custom[id]) return false;
    Object.assign(db.custom[id], patch);
    save();
    return true;
  }
  function removeCustom(id) {
    delete db.custom[id];
    delete db.words[id];
    db.lessons.forEach(l => { l.wordIds = l.wordIds.filter(x => x !== id); });
    db.lessons = db.lessons.filter(l => l.wordIds.length);
    save();
  }
  function customList() {
    return Object.values(db.custom).sort((a, b) => b.addedAt - a.addedAt);
  }

  /* ---------- הגדרות ---------- */
  function set(k, v) { db.settings[k] = v; save(); }
  function get(k) { return db.settings[k]; }

  /* ---------- גיבוי ---------- */
  function exportJson() {
    return JSON.stringify({ ...db, exportedAt: new Date().toISOString() }, null, 2);
  }
  function importJson(text) {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || !parsed.words) {
      throw new Error('הקובץ אינו גיבוי של FrenchCoach');
    }
    db = Object.assign(defaults(), parsed);
    db.stats = Object.assign(defaults().stats, parsed.stats || {});
    db.settings = Object.assign(defaults().settings, parsed.settings || {});
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) {}
    subs.forEach(fn => { try { fn(db); } catch (_) {} });
    return true;
  }
  function resetProgress() {
    const keepCustom = db.custom, keepLessons = db.lessons;
    db = defaults();
    db.custom = keepCustom;
    db.lessons = keepLessons;
    save();
  }

  function raw() { return db; }

  return { load, save, onChange, word, grade, acc, strength, overall,
           materials, setMaterials, materialsDir, setMaterialsDir, nextLessonNum,
           orphanMaterials,
           dueQueue, dueCount, newCount, earGapWords, refreshEarGap,
           addCustomWords, updateCustom, removeCustom, customList,
           todayCount, liveStreak, dayKey,
           set, get, exportJson, importJson, resetProgress, raw,
           TRACKS };
})();
