/* ============================================================
   app.js — הממשק והתרגילים
   ============================================================ */

const App = (() => {

  /* ---------- עזרי DOM ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(9).forEach(c => {
      if (c === null || c === undefined || c === false) return;
      e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return e;
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const pct = n => Math.round((n || 0) * 100);

  let toastTimer = null;
  function toast(msg) {
    $('#toast')?.remove();
    const t = h('div', { id: 'toast', class: 'toast', role: 'status', text: msg });
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), 2600);
  }

  function sheet(title, bodyNodes, actions) {
    const wrap = h('div', { class: 'sheet-wrap', onclick: e => { if (e.target === wrap) wrap.remove(); } },
      h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' },
        h('h2', { text: title }),
        ...[].concat(bodyNodes),
        h('div', { class: 'row', style: 'margin-top:18px;justify-content:flex-end' },
          ...(actions || [h('button', { class: 'btn', text: 'Fermer', onclick: () => wrap.remove() })]))
      ));
    document.body.appendChild(wrap);
    return wrap;
  }

  /* ---------- מאגר מאוחד: פרק 1 + מה שהוספת ---------- */
  function allWords() { return ALL_VOCAB.concat(Store.customList()); }
  function wordById(id) { return allWords().find(w => w.id === id) || null; }
  function allIds() { return allWords().map(w => w.id); }

  function phonemesOf(w) {
    if (w.phonemes && w.phonemes.length) return w.phonemes;
    return Pron.g2p(w.fr);
  }

  /* ============================================================
     כפתור השמעה — הרכיב שחוזר בכל המערכת
     ============================================================ */
  function speakBtn({ id, text, size = '', slow = false, label }) {
    const b = h('button', {
      class: 'speak ' + size + (slow ? ' slow' : ''),
      type: 'button',
      'aria-label': label || (slow ? 'השמע לאט' : 'השמע בצרפתית'),
      title: label || (slow ? 'השמע לאט (62%)' : 'השמע בצרפתית'),
      text: slow ? '0.6×' : '▶'
    });
    b.addEventListener('click', async e => {
      e.stopPropagation();
      b.dataset.state = 'loading';
      try { await Audio_.play({ id, text, slow, key: (id || text) + (slow ? '-s' : '') }); }
      catch (_) { toast('לא הצלחתי להשמיע את זה — בדוק שהשרת רץ'); }
      finally { delete b.dataset.state; }
    });
    Audio_.onState((state, key) => {
      if (key !== (id || text) + (slow ? '-s' : '')) return;
      if (state === 'idle') delete b.dataset.state;
      else b.dataset.state = state;
    });
    return b;
  }

  function audioPair(o) {
    return h('div', { class: 'row', style: 'gap:7px;flex-wrap:nowrap' },
      speakBtn(o), speakBtn({ ...o, slow: true, size: 'sm' }));
  }

  /* ============================================================
     ניווט
     ============================================================ */
  const VIEWS = [
    { id: 'lessons', label: 'Mes leçons' },
    { id: 'settings',label: 'Réglages' }
  ];

  /* ============================================================
     שיעורים
     ------------------------------------------------------------
     כל שיעור הוא יחידה: אוצר המילים שלו, והחומרים הנוספים שלו.
     שיעור 1 הוא המובנה; כל שאר השיעורים נוספים על ידך.
     ============================================================ */
  let openLesson = null;      // מזהה השיעור הפתוח
  let lessonTab = null;       // null = תפריט השיעור; אחרת שם הפעילות

  function lessonList() {
    const built = LESSONS_DATA.map(d => ({
      id: d.meta.id, num: d.meta.num, title: d.meta.title,
      dateHe: d.meta.dateHe, date: d.meta.dateSort,
      wordIds: d.vocab.map(w => w.id), builtin: true
    }));
    return [...built, ...Store.raw().lessons].sort((a, b) => (b.num || 0) - (a.num || 0));
  }
  function lessonById(id) { return lessonList().find(l => l.id === id) || null; }
  /* חומרי השיעור: מה שנכתב במכשיר גובר; אחרת ברירת המחדל המובְנית,
     שמגיעה עם הקוד ולכן מופיעה בכל מכשיר. */
  function builtinMaterials(id) {
    return (typeof LESSON_MATERIALS !== 'undefined' && LESSON_MATERIALS[id]) || null;
  }
  function materialsFor(id) {
    const stored = Store.materials(id);
    if (stored) return stored;
    const b = builtinMaterials(id);
    return b ? b.text : '';
  }
  function materialsDirFor(id) {
    if (Store.materials(id)) return Store.materialsDir(id);
    const b = builtinMaterials(id);
    return b ? b.dir : 'rtl';
  }
  function hasMaterials(id) {
    return !!(Store.materials(id) || builtinMaterials(id));
  }

  function lessonWords(l) {
    return l ? l.wordIds.map(wordById).filter(Boolean) : [];
  }

  let view = 'lessons';

  function go(v) {
    Audio_.cancelSequence();
    Pron.stop();
    // מעבר בתפריט תמיד יוצא מתרגיל פעיל, אחרת נתקעים במסך ריק
    session = null;
    if (v === 'lessons') { openLesson = null; lessonTab = null; }
    view = VIEWS.some(x => x.id === v) ? v : 'lessons';
    if (location.hash.slice(1) !== view) {
      history.replaceState(null, '', '#' + view);
    }
    render();
    const main = $('#main');
    if (main) main.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  /* ============================================================
     שורת מצב עליונה
     ============================================================ */
  function renderTop() {
    const ids = allIds();
    const dueR = Store.dueCount(ids, 'read');
    const dueL = Store.dueCount(ids, 'listen');
    const dueS = Store.dueCount(ids, 'speak');
    const ear = Store.earGapWords().length;
    const streak = Store.liveStreak();
    const today = Store.todayCount();

    return h('header', { class: 'topbar' },
      h('div', { class: 'topbar-in' },
        h('button', {
          class: 'brand', type: 'button',
          title: 'חזרה למסך הבית',
          'aria-label': 'FrenchCoach — חזרה למסך הבית',
          onclick: () => { session = null; go('home'); }
        },
          h('b', { text: 'FrenchCoach' }),
          h('span', { text: 'Le français de Sagi' })),
        h('div', { class: 'chips' },
          h('span', { class: 'chip' + (today > 0 ? ' hot' : '') },
            '🔥 ', h('b', { text: String(streak) }), ' j'),
          h('span', { class: 'chip' }, "aujourd'hui ", h('b', { text: String(today) })),
          (dueR + dueL + dueS) > 0
            ? h('span', { class: 'chip hot' }, 'à revoir ', h('b', { text: String(dueR + dueL + dueS) }))
            : null,
          ear > 0 ? h('span', { class: 'chip ear' }, '👂 ', h('b', { text: String(ear) })) : null
        ),
        h('button', {
          class: 'icon-btn', title: 'Clair / sombre', 'aria-label': 'Clair ou sombre',
          text: '◐',
          onclick: () => {
            const cur = document.documentElement.getAttribute('data-theme');
            const dark = cur ? cur === 'dark'
              : matchMedia('(prefers-color-scheme: dark)').matches;
            document.documentElement.setAttribute('data-theme', dark ? 'light' : 'dark');
            try { localStorage.setItem('frenchcoach.theme', dark ? 'light' : 'dark'); } catch (_) {}
          }
        })
      ));
  }

  function renderNav() {
    const ids = allIds();
    const counts = {
      listen: Store.dueCount(ids, 'listen') + Store.earGapWords().length,
      speak: Store.dueCount(ids, 'speak'),
      trans: Store.dueCount(ids, 'read')
    };
    return h('nav', { class: 'nav', 'aria-label': 'אזורי המערכת' },
      VIEWS.map(v => h('button', {
        type: 'button',
        'aria-current': v.id === view ? 'true' : null,
        onclick: () => go(v.id)
      }, v.label, counts[v.id] ? h('span', { class: 'n', text: String(counts[v.id]) }) : null)));
  }

  /* ============================================================
     בדיקת סביבה — מה עובד כאן ומה לא
     ============================================================ */
  function envBanners() {
    const out = [];
    if (!Pron.secureOk()) {
      out.push(h('div', { class: 'banner bad' },
        h('span', { class: 'bi', text: '🎙' }),
        h('div', {}, h('b', { text: 'המיקרופון חסום כאן. ' }),
          'הדפדפן נותן גישה למיקרופון רק מכתובת ', h('span', { class: 'kbd', text: 'http://localhost' }),
          '. פתח את המערכת דרך הכתובת הזו (ולא בלחיצה על הקובץ), ותרגול ההגייה יעבוד.')));
    } else if (!Pron.micSupported()) {
      out.push(h('div', { class: 'banner bad' },
        h('span', { class: 'bi', text: '🎙' }),
        h('div', {}, h('b', { text: 'הדפדפן הזה לא תומך בהקלטה. ' }), 'פתח את המערכת ב-Chrome.')));
    } else if (!Pron.asrSupported()) {
      out.push(h('div', { class: 'banner warn' },
        h('span', { class: 'bi', text: '👂' }),
        h('div', {}, h('b', { text: 'בדפדפן הזה אין מנוע זיהוי דיבור. ' }),
          'ההקלטה וההשוואה לקריין יעבדו, אבל לא אוכל לומר לך אם ההגייה נכונה. ',
          'ל-Chrome יש מנוע כזה — שם תקבל משוב מלא.')));
    }
    if (!Audio_.hasServerTts) {
      out.push(h('div', { class: 'banner info' },
        h('span', { class: 'bi', text: '🔊' }),
        h('div', {}, h('b', { text: 'קריינות למילים חדשות אינה זמינה כרגע. ' }),
          'מילות הפרק הראשון מושמעות מקבצים מקומיים ויעבדו תמיד. למילים שתוסיף דרוש חיבור לאינטרנט בפעם הראשונה.')));
    }
    return out;
  }

  /* ============================================================
     תצוגה: בית
     ============================================================ */
  /* ============================================================
     תצוגה: אוצר המילים
     ============================================================ */
  let openCards = new Set();

  function trackBar(id, track, labelHe) {
    const s = Store.strength(id, track);
    const t = Store.word(id).tracks[track];
    const due = t.scores.length ? (t.due <= Date.now() ? 'à revoir' : 'dans ' + Math.max(1, Math.round((t.due - Date.now()) / 86400000)) + ' j') : 'nouveau';
    return h('div', { class: 'track' },
      h('div', { class: 'tl' }, h('span', { text: labelHe }), h('span', { text: due })),
      h('div', { class: 'bar t-' + track }, h('i', { style: `width:${Math.max(3, pct(s))}%` })));
  }

  function wordCard(w) {
    const open = openCards.has(w.id);
    const ear = Store.word(w.id).earGapFlag;
    const ph = phonemesOf(w);

    const body = open ? h('div', { class: 'wcard-body' },
      w.note ? h('div', { class: 'note', html: '<b>הגייה ושימוש:</b> ' + esc(w.note) }) : null,
      w.ex ? h('div', { class: 'example' },
        audioPair({ id: w.id + '-ex', text: w.ex.fr, size: 'sm' }),
        h('div', { class: 'ex-text' },
          h('span', { class: 'ex-fr', lang: 'fr', text: w.ex.fr }),
          h('span', { class: 'ex-he', text: w.ex.he }))) : null,
      h('div', { class: 'phonemap' }, ph.map(p => h('span', { text: p }))),
      h('div', { class: 'tracks' },
        trackBar(w.id, 'read', 'Lecture'),
        trackBar(w.id, 'listen', 'Écoute'),
        trackBar(w.id, 'speak', 'Prononciation')),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', text: '🎙 Prononcer', onclick: () => micSheet(w) }),
        w.custom ? h('button', { class: 'btn danger', text: 'Supprimer', onclick: () => confirmDelete(w) }) : null)
    ) : null;

    return h('article', { class: 'wcard' },
      h('div', { class: 'wcard-head' },
        audioPair({ id: w.id, text: w.fr }),
        h('div', { class: 'wcard-main' },
          h('span', { class: 'fr-word', lang: 'fr', text: w.fr }),
          h('div', { class: 'he-word', text: w.he || '—' }),
          (w.hetr || w.custom) ? h('div', { class: 'hetr', text: w.hetr || Pron.hebrewTranslit(w.fr) }) : null,
          h('div', { class: 'meta' },
            w.ipa ? h('span', { class: 'tag ipa', text: w.ipa }) : null,
            w.gender ? h('span', { class: 'tag g-' + w.gender, text: w.gender === 'f' ? 'féminin' : 'masculin' }) : null,
            w.focus && FOCUS_LABEL[w.focus] ? h('span', { class: 'tag focus', text: FOCUS_LABEL[w.focus] }) : null,
            w.custom ? h('span', { class: 'tag pos', text: 'perso' }) : null,
            ear ? h('span', { class: 'tag ear', text: '👂 à l’oreille' }) : null)),
        h('button', {
          class: 'icon-btn', 'aria-expanded': open ? 'true' : 'false',
          'aria-label': open ? 'סגור פרטים' : 'פתח פרטים',
          text: open ? '▲' : '▼',
          onclick: () => { open ? openCards.delete(w.id) : openCards.add(w.id); render(); }
        })),
      body);
  }

  function confirmDelete(w) {
    const wrap = sheet('למחוק את המילה?', [
      h('p', {}, 'המילה ', h('b', { class: 'fr', text: w.fr }), ' והנתונים שלה יימחקו מהמאגר. אין ביטול לפעולה הזו.')
    ], [
      h('button', { class: 'btn', text: 'Annuler', onclick: () => wrap.remove() }),
      h('button', { class: 'btn danger', text: 'Supprimer', onclick: () => {
        Store.removeCustom(w.id); wrap.remove(); toast('המילה נמחקה'); render();
      } })
    ]);
  }

  /* ---------- רשימת השיעורים ---------- */
  function viewLessons() {
    if (openLesson) return viewLesson(openLesson);
    const lessons = lessonList();

    return [
      h('div', { class: 'eyebrow', text: 'Mon cours' }),
      h('h1', { text: 'Mes leçons' }),
      h('p', { class: 'lead' },
        'כל שיעור הוא יחידה בפני עצמה: אוצר המילים שלו, החומרים שקיבלת בו, וכל התרגילים עליו.'),


      h('div', { class: 'row', style: 'margin-bottom:18px' },
        h('button', { class: 'btn primary big', text: '+ Nouvelle leçon',
          onclick: () => { openLesson = '__new__'; render(); } })),

      h('div', { class: 'grid' }, lessons.map(l => {
        const words = lessonWords(l);
        const mastered = words.filter(w => Store.overall(w.id) >= 0.7).length;
        const mat = Store.materials(l.id);
        return h('button', { class: 'tile', type: 'button', style: 'text-align:start',
          onclick: () => { openLesson = l.id; lessonTab = null; render(); } },
          h('div', { class: 'row', style: 'align-items:baseline;gap:9px' },
            h('span', { class: 'tag focus', text: 'Leçon ' + (l.num || '—') }),
            h('span', { class: 'tag', text: l.dateHe || '' }),
            h('span', { class: 'spacer' }),
            h('span', { class: 'tiny muted', text: words.length + ' mots' })),
          h('b', { style: 'margin-top:8px', text: l.title || 'Sans titre' }),
          h('div', { class: 'row', style: 'gap:6px;margin-top:8px' },
            words.length
              ? h('span', { class: 'tiny muted', text: mastered + ' / ' + words.length + ' maîtrisés' })
              : null,
            mat ? h('span', { class: 'tag', text: '📄 Documents' }) : null),
          h('div', { class: 'row', style: 'gap:5px;margin-top:9px' },
            words.slice(0, 4).map(w => h('span', { class: 'tag' },
              h('span', { class: 'fr', text: w.fr.length > 20 ? w.fr.slice(0, 20) + '…' : w.fr }))),
            words.length > 4 ? h('span', { class: 'tiny muted', text: '+' + (words.length - 4) }) : null));
      }))
    ];
  }

  /* ---------- שיעור בודד: כל הפעילויות שלו ---------- */
  const LESSON_ACTIONS = [
    { k: 'vocab',     label: 'Vocabulaire' },
    { k: 'listen',    label: 'Écoute' },
    { k: 'speak',     label: 'Prononciation' },
    { k: 'trans',     label: 'Traduction' },
    { k: 'cloze',     label: 'À compléter' },
    { k: 'dialog',    label: 'Dialogue' },
    { k: 'present',   label: 'Présentation' },
    { k: 'materials', label: 'Documents' }
  ];

  /* כמה פריטים יש לכל פעילות בשיעור — 0 פירושו שאין עדיין תוכן */
  function lessonCounts(l) {
    const d = lessonDataById(l.id);
    const ids = new Set(l.wordIds);
    return {
      vocab: l.wordIds.length,
      materials: hasMaterials(l.id) ? 1 : 0,
      listen: l.wordIds.length,
      speak: l.wordIds.length,
      trans: l.wordIds.length,
      cloze: (d && d.cloze ? d.cloze : ALL_CLOZE).filter(c => ids.has(c.vocabId)).length,
      dialog: d && d.dialogue ? d.dialogue.lines.length : 0,
      present: d && d.presentation ? d.presentation.slides.length : 0
    };
  }

  function viewLesson(id) {
    if (id === '__new__') return viewAddLesson();
    const l = lessonById(id);
    if (!l) { openLesson = null; return viewLessons(); }
    const words = lessonWords(l);
    const counts = lessonCounts(l);

    const head = [
      h('div', { class: 'row', style: 'margin-bottom:12px' },
        h('button', { class: 'btn ghost', text: '← Mes leçons',
          onclick: () => { openLesson = null; lessonTab = null; render(); } })),
      h('div', { class: 'row', style: 'align-items:baseline;gap:9px' },
        h('span', { class: 'tag focus', text: 'Leçon ' + (l.num || '—') }),
        h('span', { class: 'tag', text: l.dateHe || '' }),
        h('span', { class: 'tag', text: words.length + ' mots' })),
      h('h1', { style: 'margin-top:7px', text: l.title || 'Sans titre' })
    ];

    /* שורת הפעילויות של השיעור */
    if (!lessonTab) lessonTab = 'vocab';
    const subnav = h('nav', { class: 'subnav', 'aria-label': 'פעילויות השיעור' },
      LESSON_ACTIONS.map(a => {
        const n = counts[a.k];
        return h('button', {
          type: 'button',
          class: n ? '' : 'is-empty',
          'aria-current': lessonTab === a.k ? 'true' : null,
          title: n ? '' : 'אין עדיין תוכן',
          onclick: () => { lessonTab = a.k; Audio_.cancelSequence(); render(); }
        }, a.label, n && a.k !== 'materials' ? h('span', { class: 'n', text: String(n) }) : null);
      }));

    const body =
      lessonTab === 'vocab'     ? lessonVocab(l, words) :
      lessonTab === 'materials' ? lessonMaterials(l) :
      lessonTab === 'dialog'    ? lessonDialog(l) :
      lessonTab === 'present'   ? lessonPresent(l) :
      lessonDrill(l, lessonTab, counts);

    return [...head, subnav, ...body];
  }

  /* ---------- כניסה לתרגיל, ממוקד לשיעור ---------- */
  function lessonDrill(l, kind, counts) {
    const meta = {
      listen: { ic: '👂', t: 'האזנה', track: 'listen',
        p: 'הקריין אומר מילה, ואתה בוחר את המשמעות. המילה הכתובה לא מוצגת — ככה האוזן לומדת.' },
      speak: { ic: '🎙', t: 'דיבור', track: 'speak',
        p: 'שמע את הקריין, חזור אחריו במיקרופון, וקבל משוב על הצליל שסטה.' },
      trans: { ic: '🔁', t: 'תרגום', track: 'read',
        p: 'חצי מהשאלות מעברית לצרפתית בהקלדה, וחצי מצרפתית לעברית בבחירה.' },
      cloze: { ic: '✏️', t: 'השלמה', track: 'read',
        p: 'משפט צרפתי עם מילה חסרה. בסוף המשפט המלא מושמע בקצב טבעי.' }
    }[kind];
    if (!meta) return [h('div', { class: 'empty', text: 'תרגיל לא מוכר' })];

    if (!counts[kind]) {
      return [
        h('div', { class: 'empty' }, h('span', { class: 'ic', text: '✏️' }),
          h('p', { text: 'אין עדיין משפטי השלמה לשיעור הזה.' }),
          h('p', { class: 'tiny muted',
            text: 'משפטי השלמה נבנים ממשפטי דוגמה. בקש ממני לבנות אותם לשיעור הזה.' }))
      ];
    }

    const ids = l.wordIds;
    const due = Store.dueCount(ids, meta.track);
    const nw = Store.newCount(ids, meta.track);

    return [
      h('p', { class: 'lead', text: meta.p }),
      h('div', { class: 'stats', style: 'max-width:460px;margin-bottom:20px' },
        h('div', { class: 'stat' + (due ? ' is-accent' : '') },
          h('div', { class: 'v', text: String(due) }), h('div', { class: 'k', text: 'À revoir' })),
        h('div', { class: 'stat' },
          h('div', { class: 'v', text: String(nw) }), h('div', { class: 'k', text: 'Jamais vus' })),
        h('div', { class: 'stat' },
          h('div', { class: 'v', text: String(counts[kind]) }), h('div', { class: 'k', text: 'Total' }))),
      h('button', { class: 'btn primary big', text: '▶ Commencer',
        onclick: () => startSession(kind, { lessonId: l.id }) }),
      kind === 'speak' ? h('div', { class: 'card', style: 'margin-top:22px' },
        h('h3', { text: 'Pour un bon retour' }),
        h('ul', { class: 'tiny muted', style: 'margin:7px 0 0;padding-inline-start:18px;line-height:1.85' },
          h('li', { text: 'דבר 20–30 ס״מ מהמיקרופון, בחדר שקט.' }),
          h('li', { text: 'אמור רק את המילה המבוקשת, בלי מילים נוספות.' }),
          h('li', { text: 'שמע את הקריין פעם אחת לפני ההקלטה.' }))) : null
    ];
  }

  function lessonDialog(l) {
    const d = lessonDataById(l.id);
    if (!d || !d.dialogue) {
      return [h('div', { class: 'empty' }, h('span', { class: 'ic', text: '💬' }),
          h('p', { text: 'אין עדיין דיאלוג לשיעור הזה.' }),
          h('p', { class: 'tiny muted',
            text: 'בקש ממני לבנות דיאלוג מאוצר המילים של השיעור, ואוסיף אותו כאן עם קריינות.' }))];
    }
    return viewDialog(d.dialogue);
  }

  function lessonPresent(l) {
    const d = lessonDataById(l.id);
    if (!d || !d.presentation) {
      return [h('div', { class: 'empty' }, h('span', { class: 'ic', text: '📊' }),
          h('p', { text: 'אין משימת מצגת בשיעור הזה.' }),
          h('p', { class: 'tiny muted',
            text: 'אם המורה נתנה משימה — כתוב אותה ב"חומרים נוספים", ובקש ממני לבנות שקפים.' }))];
    }
    return viewPresent(d.presentation);
  }

  function lessonVocab(l, words) {
    if (!words.length) {
      return [h('div', { class: 'empty' }, h('span', { class: 'ic', text: '🗂' }),
        h('p', { text: 'Aucun mot dans cette leçon.' }))];
    }
    return [
      h('p', { class: 'lead' },
        'כל מילה ניתנת להשמעה בלחיצה. הכפתור ', h('span', { class: 'kbd', text: '0.6×' }),
        ' משמיע לאט. פתח מילה כדי לראות את מלכודי ההגייה ולהקליט את עצמך.'),

      h('div', { class: 'row', style: 'margin-bottom:16px' },
        h('button', { class: 'btn primary', text: "▶ Écouter l'exercice",
          onclick: () => startSession('listen', { lessonId: l.id }) }),
        h('button', { class: 'btn ghost', text: '▶ Tout écouter',
          onclick: () => Audio_.startSequence(
            words.map(w => ({ id: w.id, text: w.fr, key: w.id })), { gap: 560 }) })),

      h('div', { class: 'row', style: 'margin-bottom:12px' },
        h('span', { class: 'muted tiny', text: words.length + ' mots' }),
        h('span', { class: 'spacer' }),
        h('button', { class: 'btn ghost', text: openCards.size ? 'Tout fermer' : 'Tout ouvrir',
          onclick: () => { openCards = openCards.size ? new Set() : new Set(words.map(w => w.id)); render(); } })),

      h('div', { class: 'wlist' }, words.map(wordCard))
    ];
  }

  /* ---------- חומרים נוספים: טקסט חופשי לכל שיעור ---------- */
  function lessonMaterials(l) {
    const saved = materialsFor(l.id);
    let dir = materialsDirFor(l.id);
    const isDefault = !Store.materials(l.id) && !!builtinMaterials(l.id);

    const ta = h('textarea', {
      class: 'paste-area', id: 'materials',
      style: 'min-height:340px;font-family:var(--he);font-size:15.5px',
      placeholder:
        'כאן אפשר לכתוב כל דבר שקשור לשיעור:\n\n' +
        '• טקסטים לקריאה\n' +
        '• כללי דקדוק שלמדת\n' +
        '• שיעורי בית ומשימות\n' +
        '• הערות משלך\n\n' +
        'הכל נשמר אוטומטית.'
    });
    ta.value = saved;

    const applyDir = () => {
      ta.style.direction = dir;
      ta.style.textAlign = dir === 'ltr' ? 'left' : 'right';
      ta.setAttribute('dir', dir);
    };
    applyDir();

    const status = h('span', { class: 'tiny muted',
      text: isDefault ? 'מתוך השיעור' : (saved ? 'נשמר' : '') });
    let t = null;
    ta.addEventListener('input', () => {
      status.textContent = 'שומר…';
      clearTimeout(t);
      t = setTimeout(() => {
        Store.setMaterials(l.id, ta.value);
        Store.setMaterialsDir(l.id, dir);
        if (Sync.isReady()) Sync.pushMaterials(l.id, ta.value, dir);
        status.textContent = (Sync.isReady() ? 'מסונכרן ' : 'נשמר ') +
          new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
      }, 500);
    });

    /* בורר כיוון: עברית מימין, צרפתית משמאל */
    const mk = (d, label) => h('button', {
      class: 'btn' + (dir === d ? ' primary' : ''),
      type: 'button',
      text: label,
      onclick: () => {
        dir = d;
        Store.setMaterialsDir(l.id, d);
        if (Sync.isReady() && Store.materials(l.id))
          Sync.pushMaterials(l.id, Store.materials(l.id), d);
        applyDir();
        [...bar.querySelectorAll('button')].forEach((b, i) => {
          const isOn = (i === 0 && d === 'rtl') || (i === 1 && d === 'ltr');
          b.className = 'btn' + (isOn ? ' primary' : '');
        });
        ta.focus();
      }
    });
    const bar = h('div', { class: 'row', style: 'gap:7px' },
      mk('rtl', '→ עברית'), mk('ltr', 'français ←'));

    return [
      h('p', { class: 'lead' },
        'הטקסטים, ההערות והמשימות של השיעור. נשמר אוטומטית ונשאר כאן גם אחרי סגירת האתר.'),
      h('div', { class: 'row', style: 'margin-bottom:11px;align-items:center' },
        h('span', { class: 'tiny muted', text: 'Direction :' }),
        bar,
        h('span', { class: 'spacer' }),
        status),
      ta
    ];
  }

  /* ---------- הוספת שיעור חדש ---------- */
  function viewAddLesson() {
    if (!newLessonDate) {
      const n = new Date();
      newLessonDate = n.getFullYear() + '-' +
        String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
    }
    const titleInput = h('input', { class: 'answer-field', id: 'l-title',
      style: 'font-size:16px;text-align:start;margin-top:0',
      placeholder: 'Titre — par exemple : Chez le médecin',
      oninput: e => { newLessonTitle = e.target.value; } });
    titleInput.value = newLessonTitle;
    const dateInput = h('input', { class: 'answer-field', id: 'l-date', type: 'date',
      style: 'font-size:16px;text-align:start;margin-top:0',
      oninput: e => { newLessonDate = e.target.value; } });
    dateInput.value = newLessonDate;

    const ta = h('textarea', { class: 'paste-area', id: 'paste',
      placeholder:
        "הדבק כאן את רשימת המילים מהשיעור. כל מילה בשורה נפרדת.\n\n" +
        "אפשר רק צרפתית:\nUne ordonnance\nLa tension\n\n" +
        "או צרפתית ועברית יחד, עם = או - או | ביניהן:\n" +
        "Une ordonnance = מרשם\nLa tension - לחץ דם" });
    ta.value = pasteText;
    ta.addEventListener('input', e => { pasteText = e.target.value; });

    const rows = h('div', { class: 'parse-tbl' },
      parsed.map((p, i) => h('div', { class: 'parse-row' + (!p.fr ? ' bad' : '') },
        h('input', { class: 'fr', value: p.fr, placeholder: 'français', lang: 'fr',
          oninput: e => { parsed[i].fr = e.target.value; } }),
        h('input', { value: p.he, placeholder: 'עברית',
          oninput: e => { parsed[i].he = e.target.value; } }),
        h('button', { class: 'rm', 'aria-label': 'הסר שורה', text: '✕',
          onclick: () => { parsed.splice(i, 1); render(); } }))));

    return [
      h('div', { class: 'row', style: 'margin-bottom:12px' },
        h('button', { class: 'btn ghost', text: '← Mes leçons',
          onclick: () => { openLesson = null; pasteText = ''; parsed = [];
                           newLessonTitle = ''; newLessonDate = ''; render(); } })),
      h('div', { class: 'eyebrow', text: 'Leçon ' + Store.nextLessonNum() }),
      h('h1', { text: 'Nouvelle leçon' }),

      h('div', { class: 'card', style: 'margin-bottom:18px' },
        h('h3', { text: 'La leçon' }),
        h('div', { class: 'grid', style: 'grid-template-columns:1fr 160px;gap:11px;margin-top:11px' },
          titleInput, dateInput)),

      h('div', { class: 'card', style: 'margin-bottom:18px' },
        h('h2', { text: 'Vocabulaire' }),
        h('p', { class: 'tiny muted', style: 'margin:0 0 11px',
          text: 'הדבק את הרשימה. מזוהים הפורמטים "français = עברית", "français - עברית", "français | עברית", או צרפתית בלבד.' }),
        ta,
        h('div', { class: 'row', style: 'margin-top:11px' },
          h('button', { class: 'btn primary', text: 'Analyser la liste', onclick: doParse }),
          h('button', { class: 'btn ghost', text: 'Effacer',
            onclick: () => { pasteText = ''; parsed = []; render(); } }),
          h('button', { class: 'btn ghost', text: '+ Ligne',
            onclick: () => { parsed.push({ fr: '', he: '' }); render(); } }))),

      parsed.length ? h('div', { class: 'card', style: 'margin-bottom:18px' },
        h('h3', {}, parsed.length + ' mots détectés'),
        h('p', { class: 'tiny muted', style: 'margin:0 0 11px',
          text: 'עבור על הזיהוי ותקן מה שצריך. שורה בלי צרפתית לא תישמר.' }),
        rows,
        h('div', { class: 'row', style: 'margin-top:14px' },
          h('button', { class: 'btn primary big', text: '✓ Enregistrer la leçon',
            onclick: () => saveLesson(titleInput, dateInput) }))) : null
    ];
  }

  async function saveLesson(titleInput, dateInput) {
    const items = parsed.filter(p => p.fr && p.fr.trim()).map(p => ({
      fr: p.fr.trim(), he: (p.he || '').trim(),
      phonemes: Pron.g2p(p.fr.trim()), hetr: Pron.hebrewTranslit(p.fr.trim())
    }));
    if (!items.length) { toast('אין מילים לשמירה — חסרה הצרפתית'); return; }

    const dv = (dateInput.value || newLessonDate || '').split('-').map(Number);
    const when = dv.length === 3 ? new Date(dv[0], dv[1] - 1, dv[2]).getTime() : null;
    const { lessonId } = Store.addCustomWords(
      items, (titleInput.value || newLessonTitle || '').trim(), when);
    pasteText = ''; parsed = []; newLessonTitle = ''; newLessonDate = '';
    openLesson = lessonId; lessonTab = null;
    toast(items.length + ' מילים נשמרו. מכין קריינות…');
    render();

    let done = 0, failed = 0;
    for (const it of items) {
      try {
        if (!IS_LOCAL) { failed++; continue; }
        const r = await fetch('/api/tts?text=' + encodeURIComponent(it.fr), { cache: 'force-cache' });
        r.ok ? done++ : failed++;
      } catch (_) { failed++; }
    }
    toast(IS_LOCAL
      ? (failed ? `קריינות הוכנה ל-${done} מילים. ל-${failed} ינוסה שוב בהשמעה.`
                : `קריינות מוכנה לכל ${done} המילים.`)
      : `${items.length} מילים נשמרו.`);
    render();
  }

  /* ============================================================
     מנוע התרגילים
     ============================================================ */
  let session = null;

  function startSession(kind, opts = {}) {
    const o = opts || {};
    let items = [];
    const ids = allIds();

    if (kind === 'listen' || kind === 'speak' || kind === 'trans') {
      const track = kind === 'trans' ? 'read' : kind;
      const scope = o.lessonId
        ? (lessonById(o.lessonId)?.wordIds || []).filter(id => wordById(id))
        : ids;
      let pool = o.onlyEarGap ? Store.earGapWords()
                              : Store.dueQueue(scope, track, o.lessonId ? scope.length : 14);
      if (o.wordId) pool = [o.wordId];
      pool = pool.filter(id => wordById(id));
      if (!pool.length) pool = shuffle(o.lessonId ? scope : ids).slice(0, 10);
      items = pool.map(id => ({ kind, wordId: id }));
      if (kind === 'trans') {
        items = items.map((it, i) => ({ ...it, dir: i % 2 === 0 ? 'he2fr' : 'fr2he' }));
      }
    } else if (kind === 'cloze') {
      const scopeIds = o.lessonId
        ? new Set(lessonById(o.lessonId)?.wordIds || [])
        : null;
      const ld = o.lessonId ? lessonDataById(o.lessonId) : null;
      const src = ld && ld.cloze ? ld.cloze : ALL_CLOZE;
      const pool = scopeIds ? src.filter(c => scopeIds.has(c.vocabId)) : src;
      items = shuffle(pool).slice(0, 12).map(c => ({ kind, cloze: c }));
    }

    if (!items.length) { toast('אין כרגע פריטים לתרגול'); return; }

    session = { kind, items, i: 0, right: 0, wrong: 0, startedAt: Date.now(),
                answered: false, opts: o };
    view = o.lessonId ? 'lessons' : kind;
    render();
  }

  function endSessionCard() {
    const s = session;
    const total = s.right + s.wrong;
    const acc = total ? Math.round(s.right / total * 100) : 0;
    const secs = Math.round((Date.now() - s.startedAt) / 1000);
    const kindHe = { listen: 'Écoute', speak: 'Prononciation', trans: 'Traduction', cloze: 'À compléter' }[s.kind];
    return h('div', { class: 'ex-shell' },
      h('div', { class: 'qcard' },
        h('div', { class: 'eyebrow', text: 'Terminé — ' + kindHe }),
        h('h1', { style: 'margin-bottom:4px', text: acc >= 80 ? 'Excellent' : acc >= 55 ? 'Bien' : 'À retravailler' }),
        h('p', { class: 'lead', style: 'margin:0 auto 18px' },
          `${s.right} מתוך ${total} נכון · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} דקות`),
        h('div', { class: 'stats', style: 'margin-top:0' },
          h('div', { class: 'stat is-accent' }, h('div', { class: 'v', text: acc + '%' }), h('div', { class: 'k', text: 'Précision' })),
          h('div', { class: 'stat' }, h('div', { class: 'v', text: String(s.right) }), h('div', { class: 'k', text: 'Correct' })),
          h('div', { class: 'stat' }, h('div', { class: 'v', text: String(s.wrong) }), h('div', { class: 'k', text: 'À revoir' }))),
        h('div', { class: 'row', style: 'margin-top:20px;justify-content:center' },
          h('button', { class: 'btn primary', text: 'Encore', onclick: () => startSession(s.kind, s.opts) }),
          h('button', { class: 'btn',
            text: s.opts && s.opts.lessonId ? 'Retour à la leçon' : 'Mes leçons',
            onclick: () => { const lid = s.opts && s.opts.lessonId;
                             session = null;
                             if (lid) { openLesson = lid; lessonTab = null; render(); }
                             else go('lessons'); } }))));
  }

  function nextItem() {
    session.answered = false;
    session.i += 1;
    render();
  }

  function sessionBar() {
    const s = session;
    return h('div', { class: 'ex-bar' },
      h('button', { class: 'icon-btn', 'aria-label': 'צא מהתרגול', text: '✕',
        onclick: () => { const lid = session.opts && session.opts.lessonId;
                         session = null;
                         if (lid) { openLesson = lid; lessonTab = null; render(); }
                         else go('lessons'); } }),
      h('div', { class: 'prog' }, h('i', { style: `width:${s.i / s.items.length * 100}%` })),
      h('span', { class: 'cnt', text: `${Math.min(s.i + 1, s.items.length)} / ${s.items.length}` }));
  }

  /* ---------- תרגיל האזנה ---------- */
  function exListen(item) {
    const w = wordById(item.wordId);
    const others = shuffle(allWords().filter(x => x.id !== w.id && x.he)).slice(0, 3);
    const opts = shuffle([w, ...others]);
    const card = h('div', { class: 'qcard' });

    card.append(
      h('div', { class: 'prompt-he', text: 'Écoutez — quel est le sens ?' }),
      h('p', { class: 'hint', style: 'margin:2px 0 0', text: 'המילה לא מוצגת. אפשר להשמיע שוב, ובאיטי.' }),
      h('div', { class: 'audio-stage' },
        speakBtn({ id: w.id, text: w.fr, size: 'lg', label: 'השמע את המילה' }),
        speakBtn({ id: w.id, text: w.fr, slow: true, label: 'השמע לאט' })));

    const list = h('div', { class: 'opts' });
    opts.forEach((o, idx) => {
      const b = h('button', { class: 'opt', type: 'button' },
        h('span', { class: 'k', text: String(idx + 1) }),
        h('span', { text: o.he || o.fr }));
      b.addEventListener('click', () => {
        if (session.answered) return;
        session.answered = true;
        const ok = o.id === w.id;
        [...list.children].forEach((c, j) => {
          c.disabled = true;
          if (opts[j].id === w.id) c.classList.add('ok');
          else if (c === b) c.classList.add('no');
        });
        Store.grade(w.id, 'listen', ok ? 5 : 1);
        ok ? session.right++ : session.wrong++;
        card.append(revealBox(w, ok));
        if (!ok) Audio_.play({ id: w.id, text: w.fr, slow: true, key: w.id + '-s' }).catch(() => {});
      });
      list.appendChild(b);
    });
    card.appendChild(list);

    // השמעה אוטומטית בהצגת השאלה
    if (Store.get('autoplay')) {
      setTimeout(() => Audio_.play({ id: w.id, text: w.fr, slow: Store.get('slowFirst'), key: w.id }).catch(() => {}), 220);
    }
    return card;
  }

  function revealBox(w, ok, extraNodes) {
    return h('div', { class: 'verdict ' + (ok ? 'ok' : 'no') },
      h('h3', { text: ok ? '✓ Correct' : '✗ Pas tout à fait' }),
      h('div', { class: 'row', style: 'gap:9px;margin:6px 0' },
        speakBtn({ id: w.id, text: w.fr, size: 'sm' }),
        h('div', {}, h('span', { class: 'fr', lang: 'fr', text: w.fr }),
          h('span', { class: 'muted', text: '  ·  ' + (w.he || '') }))),
      w.hetr ? h('div', { class: 'tiny muted', text: w.hetr }) : null,
      w.note ? h('p', { class: 'tiny', style: 'margin:7px 0 0', text: w.note }) : null,
      ...[].concat(extraNodes || []),
      h('button', { class: 'btn primary wide', style: 'margin-top:13px',
        text: 'Suivant ←', onclick: nextItem }));
  }

  /* ---------- תרגיל תרגום ---------- */
  function exTrans(item) {
    const w = wordById(item.wordId);
    const card = h('div', { class: 'qcard' });

    if (item.dir === 'fr2he') {
      const others = shuffle(allWords().filter(x => x.id !== w.id && x.he)).slice(0, 3);
      const opts = shuffle([w, ...others]);
      card.append(
        h('div', { class: 'prompt-he', text: 'Que veut dire ce mot ?' }),
        h('div', { class: 'prompt-fr', lang: 'fr', text: w.fr }),
        w.hetr ? h('div', { class: 'hint', text: w.hetr }) : null,
        h('div', { class: 'audio-stage' }, audioPair({ id: w.id, text: w.fr })));
      const list = h('div', { class: 'opts' });
      opts.forEach((o, idx) => {
        const b = h('button', { class: 'opt', type: 'button' },
          h('span', { class: 'k', text: String(idx + 1) }), h('span', { text: o.he || o.fr }));
        b.addEventListener('click', () => {
          if (session.answered) return;
          session.answered = true;
          const ok = o.id === w.id;
          [...list.children].forEach((c, j) => {
            c.disabled = true;
            if (opts[j].id === w.id) c.classList.add('ok');
            else if (c === b) c.classList.add('no');
          });
          Store.grade(w.id, 'read', ok ? 5 : 1);
          ok ? session.right++ : session.wrong++;
          card.append(revealBox(w, ok));
        });
        list.appendChild(b);
      });
      card.appendChild(list);
    } else {
      card.append(
        h('div', { class: 'prompt-he', text: 'Comment dit-on en français ?' }),
        h('div', { class: 'prompt-big', text: w.he || w.fr }));
      const input = h('input', {
        class: 'answer-field fr', type: 'text', lang: 'fr',
        placeholder: 'Écrivez en français…', autocomplete: 'off',
        autocapitalize: 'off', spellcheck: 'false', id: 'trans-input'
      });
      const hintBtn = h('button', { class: 'btn ghost tiny', text: '💡 רמז: ' + (w.fr.replace(/[^\s]/g, '•').slice(0, 1) ? w.fr[0] + '…' : ''),
        onclick: () => { input.value = w.fr.split(' ')[0]; input.focus(); } });
      const check = () => {
        if (session.answered) return;
        session.answered = true;
        const a = Pron.normalizeFr(input.value);
        const b = Pron.normalizeFr(w.fr);
        const ok = a === b;
        const near = !ok && a.length > 2 &&
          (b.includes(a) || a.includes(b) ||
           Pron.align(Pron.g2p(w.fr), Pron.g2p(input.value)).score > 0.82);
        input.disabled = true;
        Store.grade(w.id, 'read', ok ? 5 : near ? 3 : 1);
        (ok || near) ? session.right++ : session.wrong++;
        card.append(revealBox(w, ok || near,
          near && !ok ? h('p', { class: 'tiny', style: 'margin:7px 0 0',
            text: 'כתבת "' + input.value.trim() + '" — קרוב מאוד. הכתיב המדויק חשוב כדי שההגייה תהיה נכונה.' }) : null));
      };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
      card.append(input,
        h('div', { class: 'row', style: 'justify-content:center;margin-top:13px' },
          h('button', { class: 'btn primary', text: 'Vérifier', onclick: check }), hintBtn));
      setTimeout(() => input.focus(), 60);
    }
    return card;
  }

  /* ---------- תרגיל השלמת משפטים ---------- */
  function exCloze(item) {
    const c = item.cloze;
    const w = wordById(c.vocabId);
    const card = h('div', { class: 'qcard' });
    const [before, after] = c.fr.split('___');
    const gap = h('span', { class: 'gap', text: '?' });

    const pool = shuffle([c.blank, ...shuffle(ALL_CLOZE.filter(x => x.id !== c.id)).slice(0, 3).map(x => x.blank)]);

    card.append(
      h('div', { class: 'prompt-he', text: 'Quel mot manque ?' }),
      h('div', { class: 'cloze', lang: 'fr' }, before, gap, after),
      h('div', { class: 'hint', text: c.he }));

    const list = h('div', { class: 'opts' });
    pool.forEach((o, idx) => {
      const b = h('button', { class: 'opt', type: 'button' },
        h('span', { class: 'k', text: String(idx + 1) }),
        h('span', { class: 'fr-opt', lang: 'fr', text: o }));
      b.addEventListener('click', () => {
        if (session.answered) return;
        session.answered = true;
        const ok = o === c.blank;
        gap.textContent = o;
        gap.classList.add('filled', ok ? 'ok' : 'no');
        [...list.children].forEach((x, j) => {
          x.disabled = true;
          if (pool[j] === c.blank) x.classList.add('ok');
          else if (x === b) x.classList.add('no');
        });
        if (w) Store.grade(w.id, 'read', ok ? 5 : 1);
        ok ? session.right++ : session.wrong++;

        const full = c.fr.replace('___', c.blank);
        card.append(h('div', { class: 'verdict ' + (ok ? 'ok' : 'no') },
          h('h3', { text: ok ? '✓ Correct' : '✗ ' + c.blank }),
          h('div', { class: 'row', style: 'gap:9px;margin:7px 0' },
            audioPair({ id: c.id, text: full, size: 'sm' }),
            h('div', {}, h('span', { class: 'fr', lang: 'fr', text: full }),
              h('div', { class: 'tiny muted', text: c.he }))),
          h('p', { class: 'tiny', style: 'margin:4px 0 0', text: 'הקשב למשפט המלא — ככה הוא נשמע בקצב טבעי, עם הקישורים בין המילים.' }),
          h('button', { class: 'btn primary wide', style: 'margin-top:13px', text: 'Suivant ←', onclick: nextItem })));
        setTimeout(() => Audio_.play({ id: c.id, text: full, key: c.id }).catch(() => {}), 260);
      });
      list.appendChild(b);
    });
    card.appendChild(list);
    return card;
  }

  /* ============================================================
     תרגיל דיבור — הקלטה, ניתוח ומשוב
     ============================================================ */

  function drawWave(canvas, pcm, color) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 200, hh = canvas.clientHeight || 38;
    canvas.width = w * dpr; canvas.height = hh * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, hh);
    if (!pcm || !pcm.samples) return;
    const env = Pron.envelope(pcm.samples, pcm.rate, 0.012);
    const mx = Math.max(...env) || 1;
    const bars = Math.min(64, env.length);
    const bw = w / bars;
    ctx.fillStyle = color;
    for (let i = 0; i < bars; i++) {
      const idx = Math.floor(i * env.length / bars);
      const v = (env[idx] / mx) * (hh / 2 - 2);
      ctx.fillRect(i * bw + bw * 0.22, hh / 2 - v, Math.max(1.2, bw * 0.56), v * 2);
    }
  }

  function ring(score) {
    const r = 30, C = 2 * Math.PI * r;
    const v = score === null ? 0 : Math.max(0, Math.min(100, score));
    const col = v >= 85 ? 'var(--good)' : v >= 65 ? 'var(--accent)' : v >= 45 ? 'var(--warn)' : 'var(--bad)';
    return h('div', { class: 'ring' },
      h('div', { html:
        `<svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
           <circle cx="36" cy="36" r="${r}" fill="none" stroke="var(--line)" stroke-width="7"/>
           <circle cx="36" cy="36" r="${r}" fill="none" stroke="${col}" stroke-width="7"
                   stroke-linecap="round" stroke-dasharray="${C}"
                   stroke-dashoffset="${C * (1 - v / 100)}"/>
         </svg>` }),
      h('div', { class: 'num', text: score === null ? '—' : String(score) }));
  }

  /* הלוח שמוצג אחרי הקלטה */
  function feedbackPanel(result, myPcm, refPcm, w, myBlobUrl) {
    const box = h('div', { class: 'feedback' });

    box.appendChild(h('div', { class: 'score-head v-' + (result.verdict || 'weak') },
      ring(result.score),
      h('div', { class: 'txt' },
        h('h3', { text: result.headline }),
        h('p', { html: result.summary.replace(/"([^"]+)"/g, (m, g) => `<span class="fr">${esc(g)}</span>`) }))));

    // השוואה: אני מול הקריין
    const myCanvas = h('canvas', { class: 'wave' });
    const refCanvas = h('canvas', { class: 'wave' });
    const ac = result.layers.acoustic || {};
    box.appendChild(h('div', { class: 'ab' },
      h('div', { class: 'ab-side me' },
        h('div', { class: 'lbl', text: '🎙 Moi' }),
        myCanvas,
        h('div', { class: 'dur', text: ac.myDuration ? ac.myDuration.toFixed(2) + ' שנ׳ · ' + (ac.mySyllables || '?') + ' הברות' : '' }),
        h('button', { class: 'btn', text: '▶ M’écouter', onclick: () => {
          if (!myBlobUrl) return;
          const a = new window.Audio(myBlobUrl); a.play().catch(() => {});
        } })),
      h('div', { class: 'ab-side ref' },
        h('div', { class: 'lbl', text: '🔊 La voix' }),
        refCanvas,
        h('div', { class: 'dur', text: ac.refDuration ? ac.refDuration.toFixed(2) + ' שנ׳ · ' + (ac.refSyllables || '?') + ' הברות' : 'אין קובץ להשוואה' }),
        audioPair({ id: w.id, text: w.fr, size: 'sm' }))));
    setTimeout(() => {
      drawWave(myCanvas, myPcm, getComputedStyle(document.body).getPropertyValue('--mark').trim() || '#c0392b');
      drawWave(refCanvas, refPcm, getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#1f3a93');
    }, 30);

    // מה בדיוק לתקן
    if (result.issues && result.issues.length) {
      box.appendChild(h('div', {},
        h('div', { class: 'eyebrow', text: 'מה לתקן, לפי סדר חשיבות' }),
        h('div', { class: 'issues' }, result.issues.map(is => {
          const g = PHONEME_GUIDE[is.tag];
          return h('div', { class: 'issue' },
            h('h4', { text: is.title }),
            h('p', { text: is.how }),
            g && g.words ? h('div', { class: 'row', style: 'margin-top:8px;gap:6px' },
              h('span', { class: 'tiny muted', text: 'תרגל על:' }),
              g.words.slice(0, 3).map(word => h('button', {
                class: 'btn ghost tiny', style: 'padding:3px 9px',
                onclick: () => Audio_.play({ text: word, key: 'ex-' + word }).catch(() => toast('אין קריינות למילה הזו כרגע'))
              }, h('span', { class: 'fr', text: word }), ' 🔊'))) : null);
        }))));
    } else if (result.verdict === 'great') {
      box.appendChild(h('div', { class: 'issue', style: 'border-inline-start-color:var(--good)' },
        h('h4', { text: 'לא נמצאו צלילים לתיקון' }),
        h('p', { text: 'רצף הצלילים שזוהה תאם את הצפוי. שווה לחזור על המילה בתוך משפט שלם, כי שם נכנסים הקישורים בין המילים.' })));
    }

    // קצב ואורך
    if (result.rhythmNotes && result.rhythmNotes.length) {
      box.appendChild(h('div', {},
        h('div', { class: 'eyebrow', text: 'קצב ואורך' }),
        h('div', { class: 'issues' }, result.rhythmNotes.map(n =>
          h('div', { class: 'issue', style: 'border-inline-start-color:var(--accent)' }, h('p', { text: n }))))));
    }

    // מפת הצלילים: צפוי מול מה שזוהה
    if (result.layers.phonemes && result.layers.phonemes.available) {
      const ops = result.layers.phonemes.ops;
      box.appendChild(h('details', { class: 'conf' },
        h('summary', { text: 'מפת הצלילים — צפוי מול מה שזוהה' }),
        h('div', { style: 'margin-top:11px;display:grid;gap:9px' },
          h('div', {}, h('div', { class: 'tiny muted', style: 'margin-bottom:5px', text: 'כל ריבוע הוא צליל. ירוק = תאם, כתום = קרוב, אדום = שונה או חסר.' }),
            h('div', { class: 'phonemap' }, ops.map(o => h('span', {
              class: o.type,
              title: o.type === 'ok' ? 'תאם' : o.type === 'near' ? 'קרוב' :
                     o.type === 'miss' ? 'לא נשמע' : o.type === 'extra' ? 'נוסף' : 'הוחלף',
              text: o.exp || o.got
            })))),
          result.layers.asr.allHeard && result.layers.asr.allHeard.length > 1
            ? h('div', { class: 'tiny muted' }, 'המנוע שקל גם: ',
                result.layers.asr.allHeard.slice(1).map(t => h('span', { class: 'fr', text: ' "' + t + '" ' })))
            : null)));
    }

    // הצהרת ביטחון
    box.appendChild(h('details', { class: 'conf' },
      h('summary', { text: 'מה נמדד כאן בפועל, ומה לא' }),
      h('div', { class: 'conf-grid' },
        result.confidence.map(c => h('div', { class: 'conf-item' },
          h('span', { class: 'lv ' + (c.level === 'גבוה' || c.level === 'נמדד ישירות' ? 'hi' : c.level === 'לא זמין' ? 'off' : 'mid'), text: c.level }),
          h('b', { text: c.label }),
          h('p', { text: c.note }))),
        h('p', { class: 'tiny', style: 'margin-top:4px;color:var(--fg-faint)' },
          'מה שאי אפשר למדוד כאן, ולכן לא מוצג: ציון למבטא האישי שלך, או זיהוי של נשימה וגרון מתוך הגל האקוסטי בלבד. ' +
          'המשוב מבוסס על מה שמנוע צרפתי תמלל, על השוואת רצף הצלילים, ועל מדידת אורך וקצב מול הקריין.'))));

    return box;
  }

  /* רכיב ההקלטה — משמש גם בתרגיל וגם בכרטיס מילה */
  function micWidget(w, { onGraded } = {}) {
    const stage = h('div', { class: 'mic-stage' });
    const btn = h('button', { class: 'mic-btn', type: 'button', 'aria-label': 'הקלט את עצמך', text: '🎙' });
    const label = h('div', { class: 'mic-label', text: Pron.secureOk() ? 'לחץ, אמור את המילה, ולחץ שוב' : 'המיקרופון חסום — ראה ההסבר למעלה' });
    const meter = h('div', { class: 'level' }, h('i', {}));
    const out = h('div', {});
    let recording = false, asrResult = null, meterRaf = null, autoStop = null;

    if (!Pron.secureOk() || !Pron.micSupported()) btn.disabled = true;

    async function begin() {
      out.innerHTML = '';
      asrResult = null;
      try { await Pron.startRecording(); }
      catch (e) {
        const msg = {
          insecure: 'המיקרופון חסום כי הדף לא נפתח מ-http://localhost.',
          unsupported: 'הדפדפן הזה לא תומך בהקלטה. נסה ב-Chrome.',
          denied: 'לא ניתן אישור למיקרופון. אשר אותו בשורת הכתובת של הדפדפן ונסה שוב.',
          nodevice: 'לא נמצא מיקרופון פעיל.'
        }[e.code] || 'ההקלטה לא התחילה.';
        label.textContent = msg;
        return;
      }
      recording = true;
      btn.dataset.rec = '1';
      btn.textContent = '■';
      label.textContent = 'מקליט… אמור את המילה ולחץ לעצירה';
      Pron.startRecognition(r => { asrResult = r; });
      const tick = () => {
        if (!recording) return;
        meter.firstChild.style.width = (Pron.level() * 100) + '%';
        meterRaf = requestAnimationFrame(tick);
      };
      tick();
      autoStop = setTimeout(() => { if (recording) finish(); }, 9000);
    }

    async function finish() {
      recording = false;
      clearTimeout(autoStop);
      cancelAnimationFrame(meterRaf);
      meter.firstChild.style.width = '0%';
      delete btn.dataset.rec;
      btn.textContent = '🎙';
      btn.disabled = true;
      label.textContent = 'מנתח…';
      Pron.stopRecognition();

      const blob = await Pron.stopRecording();
      // נותנים למנוע הזיהוי רגע לסיים
      await new Promise(r => setTimeout(r, 950));

      let myPcm = null, refPcm = null, blobUrl = null;
      try { myPcm = await Pron.blobToPcm(blob, Audio_.audioCtx()); } catch (_) {}
      try { blobUrl = URL.createObjectURL(blob); } catch (_) {}
      try { refPcm = await Audio_.pcm({ id: w.id, text: w.fr }); } catch (_) {}

      const result = Pron.analyze({
        target: { fr: w.fr, phonemes: phonemesOf(w) },
        myPcm, refPcm, asr: asrResult
      });

      // דירוג: רק כשיש בסיס אמיתי לשיפוט
      let g = null;
      if (result.verdict === 'silent') g = null;
      else if (result.score === null) g = null;
      else if (result.score >= 88) g = 5;
      else if (result.score >= 70) g = 4;
      else if (result.score >= 50) g = 3;
      else if (result.score >= 30) g = 2;
      else g = 1;
      if (g !== null && result.layers.asr.available) {
        Store.grade(w.id, 'speak', g, { score: result.score, heard: result.layers.asr.heard || null });
      }

      btn.disabled = false;
      label.textContent = 'לחץ כדי להקליט שוב';
      out.innerHTML = '';
      out.appendChild(feedbackPanel(result, myPcm, refPcm, w, blobUrl));
      if (onGraded) onGraded(g, result);
    }

    btn.addEventListener('click', () => { recording ? finish() : begin(); });

    stage.append(
      h('div', { class: 'row', style: 'justify-content:center;gap:11px' },
        speakBtn({ id: w.id, text: w.fr, size: 'lg', label: 'שמע את הקריין' }),
        speakBtn({ id: w.id, text: w.fr, slow: true, label: 'שמע לאט' })),
      h('p', { class: 'tiny muted center', style: 'margin:0', text: 'שמע קודם את הקריין, ואז חזור אחריו' }),
      btn, meter, label, out);
    return stage;
  }

  function micSheet(w) {
    sheet('תרגול הגייה', [
      h('div', { class: 'center', style: 'margin-bottom:6px' },
        h('span', { class: 'fr', style: 'font-size:25px;font-weight:600', lang: 'fr', text: w.fr }),
        h('div', { class: 'muted', text: w.he || '' }),
        w.hetr ? h('div', { class: 'tiny muted', text: w.hetr }) : null),
      micWidget(w, { onGraded: () => {} })
    ], [h('button', { class: 'btn', text: 'Fermer', onclick: e => { Pron.stop(); e.target.closest('.sheet-wrap').remove(); render(); } })]);
  }

  function exSpeak(item) {
    const w = wordById(item.wordId);
    const card = h('div', { class: 'qcard' });
    card.append(
      h('div', { class: 'prompt-he', text: 'Répétez après la voix' }),
      h('div', { class: 'prompt-fr', lang: 'fr', text: w.fr }),
      h('div', { class: 'hint', text: (w.he || '') + (w.hetr ? '  ·  ' + w.hetr : '') }),
      w.focus && FOCUS_LABEL[w.focus]
        ? h('div', { class: 'row', style: 'justify-content:center;margin-top:9px' },
            h('span', { class: 'tag focus', text: 'שים לב: ' + FOCUS_LABEL[w.focus] }))
        : null,
      micWidget(w, {
        onGraded: (g, res) => {
          if (!session || session.answered) return;
          session.answered = true;
          if (g !== null && g >= 3) session.right++; else session.wrong++;
          card.appendChild(h('button', {
            class: 'btn primary wide', style: 'margin-top:16px',
            text: 'Suivant ←', onclick: () => { Pron.stop(); nextItem(); }
          }));
        }
      }),
      h('button', { class: 'btn ghost wide', style: 'margin-top:13px', text: 'דלג על המילה הזו',
        onclick: () => { Pron.stop(); nextItem(); } }));
    return card;
  }

  /* ---------- מסגרת התרגיל ---------- */
  function viewSession() {
    const s = session;
    if (!s) { return viewLessons(); }
    if (s.i >= s.items.length) return endSessionCard();
    const item = s.items[s.i];
    const body =
      item.kind === 'listen' ? exListen(item) :
      item.kind === 'speak'  ? exSpeak(item)  :
      item.kind === 'trans'  ? exTrans(item)  :
      exCloze(item);
    return h('div', { class: 'ex-shell' }, sessionBar(), body);
  }

  /* ============================================================
     תצוגות פתיחה לתרגילים
     ============================================================ */
  function exerciseIntro(kind) {
    const ids = allIds();
    const meta = {
      listen: { ic: '👂', t: 'תרגול האזנה', track: 'listen',
        p: 'הקריין אומר מילה או משפט, ואתה בוחר את המשמעות. המילה הכתובה לא מוצגת — זה בכוונה. ככה האוזן לומדת לזהות.',
        extra: 'מילים שסומנו "חלשות באוזן" מקבלות עדיפות בתור.' },
      speak: { ic: '🎙', t: 'תרגול דיבור', track: 'speak',
        p: 'שמע את הקריין, לחץ על המיקרופון וחזור אחריו. המערכת תקליט, תנתח, ותראה לך גם את גל הקול שלך מול שלו.',
        extra: 'המשוב מצביע על הצליל המדויק שסטה, ומסביר בעברית איך לתקן אותו.' },
      trans: { ic: '🔁', t: 'תרגול תרגום', track: 'read',
        p: 'חצי מהשאלות מעברית לצרפתית בהקלדה, וחצי מצרפתית לעברית בבחירה. בכל תשובה אפשר לשמוע את המילה.',
        extra: 'ההקלדה חשובה: כתיב נכון הוא מה שמאפשר הגייה נכונה.' },
      cloze: { ic: '✏️', t: 'השלמת משפטים', track: 'read',
        p: 'משפט צרפתי עם מילה חסרה. אחרי כל תשובה המשפט המלא מושמע בקצב טבעי, עם הקישורים בין המילים.',
        extra: null }
    }[kind];

    const due = Store.dueCount(ids, meta.track);
    const nw = Store.newCount(ids, meta.track);
    const ear = Store.earGapWords().length;

    return [
      h('div', { class: 'eyebrow', text: 'Exercice' }),
      h('h1', {}, meta.ic + ' ' + meta.t),
      h('p', { class: 'lead' }, meta.p, meta.extra ? h('span', {}, ' ', meta.extra) : null),
      h('div', { class: 'stats', style: 'max-width:520px;margin-bottom:22px' },
        h('div', { class: 'stat' + (due ? ' is-accent' : '') }, h('div', { class: 'v', text: String(due) }), h('div', { class: 'k', text: 'הגיע הזמן לחזור' })),
        h('div', { class: 'stat' }, h('div', { class: 'v', text: String(nw) }), h('div', { class: 'k', text: 'Jamais vus' })),
        kind === 'listen' ? h('div', { class: 'stat' + (ear ? ' is-ear' : '') }, h('div', { class: 'v', text: String(ear) }), h('div', { class: 'k', text: 'חלשות באוזן' })) : null),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary big', text: '▶ Commencer', onclick: () => startSession(kind) }),
        kind === 'listen' && ear
          ? h('button', { class: 'btn big', text: '👂 רק החלשות באוזן', onclick: () => startSession('listen', { onlyEarGap: true }) })
          : null),
      kind === 'speak' ? h('div', { class: 'card', style: 'margin-top:22px' },
        h('h3', { text: 'Pour un bon retour' }),
        h('ul', { class: 'tiny muted', style: 'margin:7px 0 0;padding-inline-start:18px;line-height:1.85' },
          h('li', { text: 'דבר 20–30 ס״מ מהמיקרופון, בחדר שקט.' }),
          h('li', { text: 'אמור רק את המילה או המשפט המבוקש, בלי מילים נוספות לפני ואחרי.' }),
          h('li', { text: 'שמע את הקריין פעם אחת לפני ההקלטה — החזרה מיד אחרי השמיעה מדויקת יותר.' }),
          h('li', { text: 'אם המשוב אומר שלא זוהו מילים, זה כמעט תמיד עוצמה נמוכה מדי, לא הגייה גרועה.' }))) : null
    ];
  }

  /* ============================================================
     תצוגה: דיאלוג
     ============================================================ */
  let dlgPlaying = false;
  function viewDialog(DLG) {
    DLG = DLG || DIALOGUE;
    const lines = DLG.lines;
    const wrap = h('div', { class: 'dlg' });

    const nodes = lines.map(l => {
      const n = h('div', { class: 'dline' + (l.who === 'médecin' ? ' is-doc' : ''), 'data-id': l.id },
        audioPair({ id: l.id, text: l.fr, size: 'sm' }),
        h('div', { class: 'd-text' },
          h('div', { class: 'who', text: l.whoHe }),
          h('span', { class: 'd-fr', lang: 'fr', text: l.fr }),
          h('div', { class: 'd-he', text: l.he })),
        h('button', { class: 'icon-btn', title: 'תרגל את השורה הזאת בקול', 'aria-label': 'תרגל בקול', text: '🎙',
          onclick: () => micSheet({ id: l.id, fr: l.fr, he: l.he, phonemes: Pron.g2p(l.fr), hetr: Pron.hebrewTranslit(l.fr) }) }));
      wrap.appendChild(n);
      return n;
    });

    const playAll = h('button', { class: 'btn primary big', text: '▶ Écouter le dialogue' });
    playAll.addEventListener('click', () => {
      if (dlgPlaying) {
        Audio_.cancelSequence(); dlgPlaying = false;
        playAll.textContent = '▶ Écouter le dialogue';
        nodes.forEach(n => n.classList.remove('active'));
        return;
      }
      dlgPlaying = true;
      playAll.textContent = '■ Arrêter';
      Audio_.startSequence(lines.map(l => ({ id: l.id, text: l.fr, key: l.id })), {
        gap: 520,
        onItem: (it, i) => {
          nodes.forEach(n => n.classList.remove('active'));
          nodes[i].classList.add('active');
          nodes[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
        },
        onDone: () => {
          dlgPlaying = false;
          playAll.textContent = '▶ Écouter le dialogue';
          nodes.forEach(n => n.classList.remove('active'));
        }
      });
    });

    return [
      h('h2', { style: 'margin-bottom:4px', text: DLG.title }),
      h('p', { class: 'lead', text: DLG.subtitle }),
      h('div', { class: 'row', style: 'margin-bottom:18px' }, playAll,
        h('span', { class: 'tiny muted', text: 'כל שורה — לחיצה אחת להשמעה, 0.6× לאיטי, מיקרופון לתרגול בקול.' })),
      wrap
    ];
  }

  /* ============================================================
     תצוגה: שלד המצגת
     ============================================================ */
  function viewPresent(PR) {
    PR = PR || PRESENTATION;
    return [
      h('h2', { style: 'margin-bottom:4px', text: PR.titleHe }),
      h('p', { class: 'lead', text: PR.intro }),
      h('div', { class: 'card', style: 'margin-bottom:18px;background:var(--accent-sv);border-color:transparent' },
        h('div', { class: 'row' },
          h('div', { style: 'flex:1 1 240px;min-width:0' },
            h('h3', { style: 'color:var(--accent)', text: PR.title }),
            h('p', { class: 'tiny', style: 'margin:0;color:var(--accent)',
              text: 'תשעה שקפים. כל משפט ניתן להשמעה, לאיטי, ולתרגול בקול — כדי שתוכל להציג אותו בביטחון ולא לקרוא ממסך.' })),
          h('button', { class: 'btn primary', text: '▶ Écouter la présentation', onclick: () => {
            Audio_.startSequence(PR.slides.map(s => ({ id: s.id, text: s.fr, key: s.id })), { gap: 620 });
          } }))),
      h('div', { class: 'dlg' }, PR.slides.map(s =>
        h('div', { class: 'dline' },
          audioPair({ id: s.id, text: s.fr, size: 'sm' }),
          h('div', { class: 'd-text' },
            h('div', { class: 'who', text: s.nHe }),
            h('span', { class: 'd-fr', lang: 'fr', text: s.fr }),
            h('div', { class: 'd-he', text: s.he })),
          h('button', { class: 'icon-btn', title: 'תרגל בקול', 'aria-label': 'תרגל בקול', text: '🎙',
            onclick: () => micSheet({ id: s.id, fr: s.fr, he: s.he, phonemes: Pron.g2p(s.fr), hetr: Pron.hebrewTranslit(s.fr) }) })))),
      h('div', { class: 'card', style: 'margin-top:18px' },
        h('h3', { text: 'Le vocabulaire de la leçon' }),
        h('p', { class: 'tiny muted', text: 'המילים מהשיעור שלך שחוזרות במצגת:' }),
        h('div', { class: 'row', style: 'gap:7px;margin-top:9px' },
          VOCAB.filter(w => ['hommes-femmes-travail', 'tu-dois-comparer', 'grossesse',
                             'moyen', 'deduire'].includes(w.id))
            .map(w => h('button', { class: 'btn ghost tiny', style: 'padding:4px 10px',
              onclick: () => Audio_.play({ id: w.id, text: w.fr, key: w.id }).catch(() => {}) },
              h('span', { class: 'fr', text: w.fr }), ' 🔊'))))
    ];
  }

  /* ============================================================
     תצוגה: המילים מהשיעור שלי
     ============================================================ */
  let parsed = [];
  let pasteText = '';
  let newLessonTitle = '';
  let newLessonDate = '';

  /* מפרק שורה אחת לצרפתית + עברית, בכמה פורמטים נפוצים */
  function parseLine(line) {
    let s = line.trim().replace(/^[-–—•*\d.)\s]+/, '').trim();
    if (!s) return null;
    const hasHe = /[֐-׿]/;
    // מפרידים נפוצים
    const seps = [' = ', '=', ' — ', ' – ', ' - ', '\t', ' | ', '|', ' : ', ': ', ';'];
    for (const sep of seps) {
      const i = s.indexOf(sep);
      if (i > 0) {
        const a = s.slice(0, i).trim(), b = s.slice(i + sep.length).trim();
        if (a && b) {
          return hasHe.test(a) ? { fr: b, he: a } : { fr: a, he: b };
        }
      }
    }
    // אין מפריד: אם יש גם עברית וגם לטינית באותה שורה, חותכים ביניהן
    if (hasHe.test(s) && /[A-Za-zÀ-ÿ]/.test(s)) {
      const m = s.match(/^([^֐-׿]+)([֐-׿].*)$/);
      if (m) return { fr: m[1].trim().replace(/[-–—:|]\s*$/, '').trim(), he: m[2].trim() };
      const m2 = s.match(/^([֐-׿][^A-Za-zÀ-ÿ]*)(.+)$/);
      if (m2) return { fr: m2[2].trim(), he: m2[1].trim().replace(/[-–—:|]\s*$/, '').trim() };
    }
    if (hasHe.test(s)) return { fr: '', he: s };
    return { fr: s, he: '' };
  }

  function doParse() {
    const lines = pasteText.split(/\r?\n/).map(parseLine).filter(Boolean);
    parsed = lines.filter(x => x.fr || x.he);
    render();
  }

  /* ============================================================
     תצוגה: מדריך הצלילים
     ============================================================ */
  function viewSounds() {
    const keys = Object.keys(PHONEME_GUIDE);
    return [
      h('div', { class: 'eyebrow', text: 'Phonétique' }),
      h('h1', { text: '🗣 הצלילים שעושים את ההבדל' }),
      h('p', { class: 'lead',
        text: 'אלה הצלילים שחוזרים באוצר המילים שלך, ושעליהם המשוב בתרגול הדיבור מצביע. כל צליל עם הסבר בעברית ושלוש מילים להשמעה ולתרגול.' }),
      h('div', { class: 'grid' }, keys.map(k => {
        const g = PHONEME_GUIDE[k];
        return h('div', { class: 'card' },
          h('div', { class: 'row', style: 'align-items:baseline' },
            h('span', { class: 'tag ipa', style: 'font-size:16px;font-weight:700', text: k }),
            h('h3', { style: 'margin:0', text: g.nameHe })),
          h('p', { style: 'margin:9px 0 0;font-size:14.5px', text: g.how }),
          h('div', { class: 'row', style: 'margin-top:11px;gap:7px' },
            g.words.map(word => {
              const vb = ALL_VOCAB.find(v => v.fr.toLowerCase() === word.toLowerCase());
              return h('div', { class: 'row', style: 'gap:5px;flex-wrap:nowrap' },
                speakBtn({ id: vb ? vb.id : null, text: word, size: 'sm' }),
                h('span', { class: 'fr', text: word }));
            })));
      }))
    ];
  }

  /* ============================================================
     תצוגה: הגדרות וגיבוי
     ============================================================ */
  let slowReady = false;
  fetch('audio/slow/mourir.mp3', { method: 'HEAD' })
    .then(r => { slowReady = r.ok; }).catch(() => {});

  function viewSettings() {
    const v = Audio_.voiceInfo();
    const db = Store.raw();
    const words = Object.keys(db.words).length;

    const toggle = (key, label, note) => h('div', { class: 'card', style: 'padding:14px' },
      h('div', { class: 'row' },
        h('div', { style: 'flex:1 1 200px;min-width:0' },
          h('b', { text: label }), h('p', { class: 'tiny muted', style: 'margin:3px 0 0', text: note })),
        h('button', {
          class: 'btn' + (Store.get(key) ? ' primary' : ''),
          text: Store.get(key) ? 'Activé' : 'Désactivé',
          onclick: () => { Store.set(key, !Store.get(key)); render(); }
        })));

    const fileInput = h('input', { type: 'file', accept: '.json', class: 'sr-only', id: 'imp' });
    fileInput.addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        Store.importJson(await f.text());
        toast('הגיבוי נטען בהצלחה'); render();
      } catch (err) { toast('טעינת הגיבוי נכשלה: ' + err.message); }
    });

    return [
      h('div', { class: 'eyebrow', text: 'Réglages' }),
      h('h1', { text: 'Réglages' }),

      h('h2', { style: 'margin-top:22px', text: 'Exercices' }),
      h('div', { class: 'grid', style: 'margin-bottom:22px' },
        toggle('autoplay', 'השמעה אוטומטית בתרגילי האזנה', 'המילה מושמעת מיד כשהשאלה מוצגת, בלי לחיצה.'),
        toggle('slowFirst', 'השמעה ראשונה תמיד איטית', 'שימושי בשבועות הראשונים. אחר כך כדאי לכבות, כדי להתרגל לקצב אמיתי.')),

      (() => {
        const orphans = Store.orphanMaterials(lessonList().map(l => l.id));
        if (!orphans.length) return null;
        return h('div', { class: 'card', style: 'margin-bottom:22px;border-color:var(--warn)' },
          h('div', { class: 'eyebrow', style: 'color:var(--warn)', text: 'שחזור' }),
          h('h3', {}, 'נמצאו חומרים מ-' + orphans.length + ' שיעורים שאינם קיימים יותר'),
          h('p', { class: 'tiny muted', style: 'margin:5px 0 13px' },
            'טקסט שנכתב תחת מזהה שיעור ישן. הוא לא נמחק. בחר לאיזה שיעור להעביר אותו.'),
          h('div', { class: 'grid' }, orphans.map(o =>
            h('div', { class: 'card', style: 'background:var(--surface-2)' },
              h('div', { class: 'tiny muted', text: 'מזהה ישן: ' + o.id }),
              h('pre', { style: 'white-space:pre-wrap;font-family:var(--he);font-size:14px;margin:8px 0;max-height:170px;overflow:auto',
                         text: o.text }),
              h('div', { class: 'row' },
                lessonList().map(l => h('button', {
                  class: 'btn', text: '→ ' + (l.title || ('Leçon ' + l.num)),
                  onclick: () => {
                    const cur = Store.materials(l.id);
                    Store.setMaterials(l.id, cur ? cur + '\n\n' + o.text : o.text);
                    const raw = Store.raw();
                    delete raw.materials[o.id];
                    Store.save();
                    toast('החומרים הועברו אל ' + (l.title || ('Leçon ' + l.num)));
                    render();
                  }
                })),
                h('button', { class: 'btn danger', text: 'מחק',
                  onclick: () => {
                    const raw = Store.raw();
                    delete raw.materials[o.id];
                    Store.save(); toast('נמחק'); render();
                  } }))))));
      })(),

      h('h2', { text: 'Sauvegarde' }),
      h('p', { class: 'lead' },
        'כל ההתקדמות נשמרת בדפדפן הזה ולא נעלמת כשסוגרים את האתר. עם זאת, היא שמורה רק כאן — ',
        'אם תנקה את נתוני הדפדפן או תעבור למחשב אחר, היא תאבד. שמור קובץ גיבוי מדי פעם.'),
      h('div', { class: 'row', style: 'margin-bottom:9px' },
        h('button', { class: 'btn primary', text: '⬇ Sauvegarder', onclick: () => {
          const blob = new Blob([Store.exportJson()], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `frenchcoach-backup-${Store.dayKey(Date.now())}.json`;
          document.body.appendChild(a); a.click(); a.remove();
          toast('הגיבוי נשמר בתיקיית ההורדות');
        } }),
        h('button', { class: 'btn', text: '⬆ Restaurer', onclick: () => fileInput.click() }),
        fileInput),
      h('p', { class: 'tiny muted', text: `כרגע במאגר: ${words} מילים עם היסטוריית תרגול, ${Store.customList().length} מילים שהוספת, ${db.lessons.length} שיעורים.` }),

      h('h2', { style: 'margin-top:22px', text: 'Diagnostic' }),
      h('div', { class: 'card' },
        h('div', { class: 'conf-grid' },
          diagRow('קריינות מקבצים מקומיים', true, '101 קבצי אודיו לפרק הראשון — עובדים תמיד, גם בלי אינטרנט.'),
          diagRow('הקלטות איטיות אמיתיות', slowReady,
            slowReady
              ? 'כפתור 0.6× מנגן הקלטה שבה הקריין באמת מדבר לאט, בלי עיוות דיגיטלי.'
              : 'עדיין לא נוצרו. כרגע ההאטה דיגיטלית, והצליל מעט מעוות. הרץ שוב את ייצור הקריינות.'),
          diagRow('קריינות למילים חדשות', Audio_.hasServerTts, Audio_.hasServerTts
            ? 'השרת המקומי זמין ומייצר קריינות לכל מילה שתוסיף.'
            : 'השרת לא נגיש כרגע. מילים חדשות יושמעו בקול הדפדפן עד שהשרת יחזור.'),
          diagRow('מיקרופון', Pron.secureOk() && Pron.micSupported(), Pron.secureOk()
            ? (Pron.micSupported() ? 'זמין. האישור נדרש פעם אחת בלחיצה הראשונה.' : 'הדפדפן לא תומך בהקלטה.')
            : 'חסום כי הדף לא נפתח מ-http://localhost.'),
          diagRow('זיהוי דיבור צרפתי', Pron.asrSupported(), Pron.asrSupported()
            ? 'זמין. זו השכבה שמאפשרת לומר אם ההגייה נכונה.'
            : 'לא זמין בדפדפן הזה. ב-Chrome יש מנוע כזה.'),
          diagRow('קול דפדפן (רזרבה)', !!v, v ? `${v.name} (${v.lang})` : 'לא נמצא קול צרפתי מותקן.'))),

      h('h2', { style: 'margin-top:22px', text: 'Réinitialisation' }),
      h('p', { class: 'tiny muted', text: 'מאפס את היסטוריית התרגול, הנקודות והרצף. המילים שהעלית נשמרות.' }),
      h('button', { class: 'btn danger', text: 'Réinitialiser', onclick: () => {
        const wrap = sheet('לאפס את ההתקדמות?', [
          h('p', { text: 'כל היסטוריית התרגול, הנקודות ומרווחי החזרה יימחקו. המילים שהעלית יישארו. אין ביטול.' }),
          h('p', { class: 'tiny muted', text: 'כדאי לשמור קובץ גיבוי לפני כן.' })
        ], [
          h('button', { class: 'btn', text: 'Annuler', onclick: () => wrap.remove() }),
          h('button', { class: 'btn danger', text: 'Réinitialiser', onclick: () => { Store.resetProgress(); wrap.remove(); toast('ההתקדמות אופסה'); render(); } })
        ]);
      } })
    ];
  }

  function diagRow(label, ok, note) {
    return h('div', { class: 'conf-item' },
      h('span', { class: 'lv ' + (ok ? 'hi' : 'off'), text: ok ? 'עובד' : 'לא זמין' }),
      h('b', { text: label }),
      h('p', { text: note }));
  }

  /* ============================================================
     רינדור
     ============================================================ */
  function render() {
    const root = $('#root');
    if (!root) return;
    root.innerHTML = '';
    root.appendChild(renderTop());

    const app = h('div', { class: 'app' });
    app.appendChild(renderNav());
    const main = h('main', { id: 'main' });

    let content;
    const isSession = session &&
      ((['listen', 'speak', 'trans', 'cloze'].includes(view) && session.kind === view) ||
       (view === 'lessons' && session.opts && session.opts.lessonId));
    if (isSession) content = viewSession();
    else switch (view) {
      case 'lessons':  content = viewLessons(); break;
      case 'listen':
      case 'speak':
      case 'trans':
      case 'cloze':    content = exerciseIntro(view); break;
      case 'dialog':   content = viewDialog(); break;
      case 'present':  content = viewPresent(); break;
      case 'sounds':   content = viewSounds(); break;
      case 'settings': content = viewSettings(); break;
      default:         content = viewLessons();
    }
    [].concat(content).forEach(n => n && main.appendChild(n));
    app.appendChild(main);
    root.appendChild(app);
  }

  /* ---------- קיצורי מקלדת ---------- */
  function keys(e) {
    if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
    if (e.key >= '1' && e.key <= '4') {
      const opts = document.querySelectorAll('.opt:not(:disabled)');
      if (opts[+e.key - 1]) { opts[+e.key - 1].click(); e.preventDefault(); }
    }
    if (e.key === ' ') {
      const b = document.querySelector('.speak.lg, .audio-stage .speak, .speak');
      if (b) { b.click(); e.preventDefault(); }
    }
    if (e.key === 'Enter') {
      const n = [...document.querySelectorAll('.btn.primary.wide')].pop();
      if (n) { n.click(); e.preventDefault(); }
    }
  }

  /* ---------- עלייה ---------- */
  async function init() {
    try {
      const t = localStorage.getItem('frenchcoach.theme');
      if (t) document.documentElement.setAttribute('data-theme', t);
    } catch (_) {}

    Store.load();
    await Audio_.serverAvailable();
    Audio_.warm(ALL_VOCAB.map(w => w.id));

    // סנכרון ענן: עדכון מכל מכשיר נכנס לזיכרון המקומי ומתרענן על המסך
    Sync.onMaterials(cloud => {
      let changed = false;
      for (const [lid, rec] of Object.entries(cloud || {})) {
        if (!rec || typeof rec.text !== 'string') continue;
        if (Store.materials(lid) !== rec.text) { Store.setMaterials(lid, rec.text); changed = true; }
        if (rec.dir) Store.setMaterialsDir(lid, rec.dir);
      }
      if (!changed) return;
      // רענון עדין: אם Documents פתוח ואינו בעריכה פעילה, מציג את הגרסה החדשה
      const ta = $('#materials');
      if (ta && document.activeElement !== ta && openLesson && lessonTab === 'materials') {
        ta.value = materialsFor(openLesson);
      } else if (!ta) {
        // המונה/התגית עשויים להשתנות
      }
    });
    Sync.init();

    view = (location.hash.slice(1) || 'lessons');
    if (!VIEWS.some(v => v.id === view)) view = 'lessons';
    render();

    window.addEventListener('hashchange', () => {
      const v = location.hash.slice(1) || 'lessons';
      if (v !== view) { session = null; go(v); }
    });
    document.addEventListener('keydown', keys);
    Store.onChange(() => {
      // מרענן רק את שורת המצב, כדי לא לקטוע תרגיל פעיל
      const top = $('.topbar');
      if (top) top.replaceWith(renderTop());
    });
  }

  return { init, go, toast };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
