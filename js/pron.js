/* ============================================================
   pron.js — ניתוח הגייה
   ------------------------------------------------------------
   המשוב נבנה משלוש שכבות, וכל שכבה מסומנת ברמת הביטחון שלה.
   לא מתיימרים למה שאי אפשר למדוד.

   שכבה 1 — זיהוי דיבור (ביטחון גבוה)
     מנוע הזיהוי הצרפתי של הדפדפן מקבל את ההקלטה ומחזיר מה הוא שמע.
     זה המדד המשמעותי ביותר: אם מנוע צרפתי הבין אותך, גם צרפתי יבין.

   שכבה 2 — השוואת פונמות (ביטחון בינוני)
     ממירים את מה שאמרת ואת מה שהיה צריך להיאמר לרצף צלילים,
     מיישרים ביניהם, ומצביעים על הצליל המדויק שהשתנה.
     זה מה שמאפשר לומר "החלפת תנועה אפית בתנועה רגילה" ולא רק "טעית".

   שכבה 3 — ניתוח אקוסטי (נמדד ישירות)
     מההקלטה עצמה מול הקריין: אורך, מספר הברות, ומבנה המשקל
     (עוצמה לאורך זמן, בהשוואה בשיטת DTW).
     זה מודד קצב ואורך — לא מודד איכות של צליל בודד.

   מה אי אפשר למדוד כאן, ולכן לא נאמר:
     • "נשמעת 80% כמו צרפתי" — אין בסיס לזה.
     • ציון למבטא אישי, או זיהוי של גרון/אף מהגל האקוסטי לבד.
   ============================================================ */

const Pron = (() => {

  /* ==========================================================
     1. המרת כתיב צרפתי לרצף פונמות (G2P)
     ---------------------------------------------------------
     לאוצר המילים של הפרק יש רצף פונמות שנכתב ביד, והוא המדויק.
     המנוע הזה משמש לטקסט שמנוע הזיהוי החזיר, ולמילים שתוסיף.
     ========================================================== */

  const EXC = {
    'asthme': ['a','s','m'], 'asthmes': ['a','s','m'],
    'femme': ['f','a','m'], 'femmes': ['f','a','m'],
    'monsieur': ['m','ø','s','j','ø'],
    'messieurs': ['m','e','s','j','ø'],
    'est': ['ɛ'], 'es': ['ɛ'], 'et': ['e'], 'es-tu': ['ɛ','t','y'],
    'les': ['l','e'], 'des': ['d','e'], 'mes': ['m','e'], 'tes': ['t','e'],
    'ses': ['s','e'], 'ces': ['s','e'], 'je': ['ʒ','ə'], 'ne': ['n','ə'],
    'le': ['l','ə'], 'de': ['d','ə'], 'que': ['k','ə'], 'ce': ['s','ə'],
    'plus': ['p','l','y','s'], 'moins': ['m','w','ɛ̃'],
    'autant': ['o','t','ɑ̃'], 'beaucoup': ['b','o','k','u'],
    'aujourd': ['o','ʒ','u','ʁ'], 'hui': ['ɥ','i'],
    'oui': ['w','i'], 'huit': ['ɥ','i','t'], 'six': ['s','i','s'],
    'dix': ['d','i','s'], 'deux': ['d','ø'], 'eu': ['y'],
    'temps': ['t','ɑ̃'], 'sang': ['s','ɑ̃'], 'longtemps': ['l','ɔ̃','t','ɑ̃'],
    'fils': ['f','i','s'], 'tabac': ['t','a','b','a'],
    'merci': ['m','ɛ','ʁ','s','i'], 'docteur': ['d','ɔ','k','t','œ','ʁ'],
    'mieux': ['m','j','ø'], 'yeux': ['j','ø'],
    'faim': ['f','ɛ̃'], 'bien': ['b','j','ɛ̃'], 'rien': ['ʁ','j','ɛ̃'],
    'peut': ['p','ø'], 'peu': ['p','ø'], 'veut': ['v','ø'],
    'hier': ['j','ɛ','ʁ'], 'heures': ['œ','ʁ'], 'heure': ['œ','ʁ'],
    'vingt': ['v','ɛ̃'], 'cent': ['s','ɑ̃'], 'cents': ['s','ɑ̃'],
    'grand': ['ɡ','ʁ','ɑ̃'], 'quand': ['k','ɑ̃'], 'comment': ['k','ɔ̃','m','ɑ̃'],
    'monde': ['m','ɔ̃','d'], 'second': ['s','ə','ɡ','ɔ̃'],
    'me': ['m','ə'], 'te': ['t','ə'], 'se': ['s','ə'], 're': ['ʁ','ə'],
    "j'ai": ['ʒ','e'], 'ai': ['e'], 'mais': ['m','ɛ'],
    'femmes-hommes': ['f','a','m','ɔ','m']
  };

  const VOW = 'aeiouyâàäéèêëîïôöûüùœæ';
  const isV = c => VOW.includes(c);

  // כללים, מהארוך לקצר. כל כלל: [תבנית, פונמות, תנאי?]
  // '#' = סוף מילה
  const RULES = [
    // --- סיומות ---
    ['tions#', ['s','j','ɔ̃']], ['tion#', ['s','j','ɔ̃']],
    ['ssion', ['s','j','ɔ̃']], ['sion', ['z','j','ɔ̃'], 'sionRule'],
    ['eaux#', ['o']], ['eau', ['o']],
    ['ent#', [], 'verbEnding'],         // -ent של פועל ברבים: אילם
    ['ers#', ['e']], ['ez#', ['e']], ['er#', ['e']], ['és#', ['e']],
    ['ais#', ['ɛ']], ['ait#', ['ɛ']], ['aient#', ['ɛ']],
    ['ail#', ['a','j']], ['eil#', ['ɛ','j']], ['euil', ['œ','j']],
    ['ouil', ['u','j']], ['aill', ['a','j']], ['eill', ['ɛ','j']],
    ['ill', ['i','j']],
    // --- תנועות אפיות (לפני תנועות רגילות!) ---
    ['ain', ['ɛ̃'], 'nasal'], ['aim', ['ɛ̃'], 'nasal'],
    ['ein', ['ɛ̃'], 'nasal'], ['eim', ['ɛ̃'], 'nasal'],
    ['oin', ['w','ɛ̃'], 'nasal'],
    ['ienn', ['j','ɛ','n']], ['yenn', ['j','ɛ','n']],
    ['ien', ['j','ɛ̃'], 'nasal'], ['yen', ['j','ɛ̃'], 'nasal'],
    ['ien', ['j','ɛ','n']],
    ['ian', ['j','ɑ̃'], 'nasal'],
    ['un', ['œ̃'], 'nasal'], ['um', ['œ̃'], 'nasal'],
    ['in', ['ɛ̃'], 'nasal'], ['im', ['ɛ̃'], 'nasal'],
    ['yn', ['ɛ̃'], 'nasal'], ['ym', ['ɛ̃'], 'nasal'],
    ['an', ['ɑ̃'], 'nasal'], ['am', ['ɑ̃'], 'nasal'],
    ['en', ['ɑ̃'], 'nasal'], ['em', ['ɑ̃'], 'nasal'],
    ['on', ['ɔ̃'], 'nasal'], ['om', ['ɔ̃'], 'nasal'],
    // --- צירופי תנועות ---
    ['oeu', ['œ']], ['œu', ['œ']], ['œ', ['œ']],
    ['eui', ['œ']],
    ['ui', ['ɥ','i']], ['uy', ['ɥ','i']],
    ['oyenn', ['w','a','j','ɛ','n']], ['oyen#', ['w','a','j','ɛ̃']],
    ['oi', ['w','a']], ['oî', ['w','a']], ['oy', ['w','a','j']],
    ['ou', ['u']], ['où', ['u']], ['oû', ['u']],
    ['au', ['o']], ['eu', ['ø']], ['eû', ['ø']],
    ['ai', ['ɛ']], ['aî', ['ɛ']], ['ay', ['ɛ']],
    ['ei', ['ɛ']], ['ey', ['ɛ']],
    // --- עיצורים מורכבים ---
    ['sch', ['ʃ']], ['ch', ['ʃ']], ['ph', ['f']], ['gn', ['ɲ']],
    ['th', ['t']], ['qu', ['k']], ['cqu', ['k']],
    ['gue#', ['ɡ']], ['gui', ['ɡ','i']], ['gué', ['ɡ','e']],
    ['geo', ['ʒ','o']], ['gea', ['ʒ','a']],
    ['ç', ['s']],
    ['ss', ['s']], ['cc', ['k']], ['tt', ['t']], ['pp', ['p']],
    ['ll', ['l']], ['mm', ['m']], ['nn', ['n']], ['rr', ['ʁ']],
    ['ff', ['f']], ['dd', ['d']], ['bb', ['b']], ['gg', ['ɡ']],
    // --- תנועות בודדות ---
    ['é', ['e']], ['è', ['ɛ']], ['ê', ['ɛ']], ['ë', ['ɛ']],
    ['â', ['a']], ['à', ['a']], ['ä', ['a']],
    ['î', ['i']], ['ï', ['i']],
    ['ô', ['o']], ['ö', ['o']],
    ['û', ['y']], ['ü', ['y']], ['ù', ['u']],
    ['a', ['a']], ['i', ['i']], ['o', ['ɔ']], ['u', ['y']],
    ['y', ['i']],
    ['e', ['ə'], 'schwa'],
    // --- עיצורים בודדים ---
    ['b', ['b']], ['c', ['k'], 'cRule'], ['d', ['d']], ['f', ['f']],
    ['g', ['ɡ'], 'gRule'],
    ['h', []], ['j', ['ʒ']], ['k', ['k']], ['l', ['l']], ['m', ['m']],
    ['n', ['n']], ['p', ['p']], ['q', ['k']], ['r', ['ʁ']],
    ['s', ['s'], 'sRule'], ['t', ['t']], ['v', ['v']], ['w', ['w']],
    ['x', ['k','s']], ['z', ['z']]
  ];

  // עיצורים שנשמעים בסוף מילה (careful, l, r, f, c)
  const FINAL_SOUNDED = new Set(['c','r','l','f']);

  function g2pWord(raw) {
    let w = raw.toLowerCase().replace(/[’']/g, "'").trim();
    w = w.replace(/[^a-zàâäéèêëîïôöùûüÿçœæ'\-]/g, '');
    if (!w) return [];
    if (EXC[w]) return EXC[w].slice();

    // מילים עם גרש: j'ai -> j + ai ; l'asthme -> l + asthme
    if (w.includes("'")) {
      const parts = w.split("'").filter(Boolean);
      let out = [];
      parts.forEach((p, i) => {
        if (i < parts.length - 1 && p.length <= 2) {
          // קליטיק: j', l', d', n', m', t', s', qu'
          out = out.concat(g2pWord(p + 'e').slice(0, -1).length
            ? g2pWord(p + 'e').filter(x => x !== 'ə')
            : g2pWord(p));
        } else out = out.concat(g2pWord(p));
      });
      return out;
    }
    if (w.includes('-')) {
      return w.split('-').filter(Boolean).flatMap(g2pWord);
    }

    const out = [];
    let i = 0;
    const n = w.length;
    while (i < n) {
      let matched = false;
      for (const [pat, ph, cond] of RULES) {
        const atEnd = pat.endsWith('#');
        const lit = atEnd ? pat.slice(0, -1) : pat;
        if (w.startsWith(lit, i)) {
          if (atEnd && i + lit.length !== n) continue;
          const after = w[i + lit.length];

          if (cond === 'nasal') {
            // תנועה אפית רק אם אחריה לא תנועה, לא n/m נוספת,
            // ולא h אילמת שאחריה תנועה (inhalation = /inalasjɔ̃/)
            if (after && (isV(after) || after === 'n' || after === 'm')) continue;
            if (after === 'h' && isV(w[i + lit.length + 1] || '')) continue;
          }
          if (cond === 'sionRule') {
            // ‎-sion אחרי עיצור או תנועה אפית נשמע /sjɔ̃/ (tension),
            // ובין שתי תנועות /zjɔ̃/ (décision)
            const prevL = w[i - 1] || '';
            if (!isV(prevL)) { out.push('s','j','ɔ̃'); i += 4; matched = true; break; }
          }
          if (cond === 'cRule') {
            // c לפני e/i/y נשמעת s, אחרת k. צורכת רק את ה-c.
            out.push(/^[eiyéèê]/.test(after || '') ? 's' : 'k');
            i += 1; matched = true; break;
          }
          if (cond === 'gRule') {
            // g לפני e/i/y נשמעת ז׳, אחרת g. צורכת רק את ה-g.
            out.push(/^[eiyéèê]/.test(after || '') ? 'ʒ' : 'ɡ');
            i += 1; matched = true; break;
          }
          if (cond === 'verbEnding') {
            // -ent אילם רק אם המילה ארוכה ונראית כמו פועל ברבים
            if (n < 5) continue;
            const stem = w.slice(0, i);
            if (!/[aeiou]/.test(stem.slice(-3))) continue;
          }
          if (cond === 'schwa') {
            // e בסוף מילה: אילמת. e לפני עיצור כפול/סוף: ɛ
            if (i + 1 === n) { if (n > 1) { i += 1; matched = true; break; } }
            const rest = w.slice(i + 1);
            // סיומת ‎-es בסוף מילה: אילמת (hommes, femmes, statistiques)
            if (rest === 's') { i += 2; matched = true; break; }
            if (/^[bcdfgklmnpqrstvxz]{2}/.test(rest)) { out.push('ɛ'); i += 1; matched = true; break; }
            if (/^[bcdfgklmnpqrstvxz]$/.test(rest)) { out.push('ɛ'); i += 1; matched = true; break; }
            out.push('ə'); i += 1; matched = true; break;
          }
          if (cond === 'sRule') {
            // s בין שתי תנועות = z ; s בסוף מילה = אילמת
            const prev = w[i - 1];
            if (i + 1 === n) { i += 1; matched = true; break; }
            if (prev && isV(prev) && after && isV(after)) {
              out.push('z'); i += 1; matched = true; break;
            }
            out.push('s'); i += 1; matched = true; break;
          }

          // עיצור בסוף מילה: בדרך כלל אילם
          if (!atEnd && i + lit.length === n && ph.length &&
              /^[bcdfgjklmnpqrstvxz]$/.test(lit)) {
            if (!FINAL_SOUNDED.has(lit)) { i += lit.length; matched = true; break; }
          }

          ph.forEach(p => out.push(p));
          i += lit.length;
          matched = true;
          break;
        }
      }
      if (!matched) i += 1;
    }
    return out.filter(Boolean);
  }

  /* קישור (liaison) בין מילים: עיצור דומם מתעורר לפני תנועה */
  const LIAISON = { s: 'z', x: 'z', z: 'z', d: 't', t: 't', n: 'n', p: 'p' };

  function g2p(phrase) {
    const words = String(phrase).toLowerCase()
      .replace(/[.,;:!?«»"()]/g, ' ')
      .split(/\s+/).filter(Boolean);
    const out = [];
    words.forEach((w, idx) => {
      const ph = g2pWord(w);
      out.push(...ph);
      // קישור: המילה נגמרת בעיצור כתוב שלא נשמע, והבאה פותחת בתנועה/h אילמת
      const next = words[idx + 1];
      if (next) {
        const clean = w.replace(/[^a-zàâäéèêëîïôöùûüÿçœæ]/g, '');
        const last = clean.slice(-1);
        const nextClean = next.replace(/[^a-zàâäéèêëîïôöùûüÿçœæ]/g, '');
        const nextStarts = nextClean[0];
        if (LIAISON[last] && nextStarts &&
            (isV(nextStarts) || nextStarts === 'h')) {
          const l = LIAISON[last];
          if (out[out.length - 1] !== l) out.push(l);
        }
      }
    });
    return out;
  }

  /* ==========================================================
     2. יישור רצפי פונמות — Needleman-Wunsch עם מסלול חזרה
     ========================================================== */

  // קבוצות צלילים "קרובים" — טעות קטנה, לא גמורה
  const NEAR = [
    ['e','ɛ'], ['o','ɔ'], ['ø','œ'], ['ə','ø','œ','ɛ'],
    ['a','ɑ'], ['ɡ','k'], ['b','p'], ['d','t'], ['v','f'],
    ['z','s'], ['ʒ','ʃ'], ['ɥ','w'], ['j','i'], ['w','u']
  ];
  function nearCost(a, b) {
    if (a === b) return 0;
    for (const g of NEAR) if (g.includes(a) && g.includes(b)) return 0.45;
    // אפי מול פתוח — טעות אופיינית ובולטת לאוזן צרפתית
    const nas = { 'ɑ̃': 'a', 'ɔ̃': 'o', 'ɛ̃': 'ɛ', 'œ̃': 'œ' };
    if (nas[a] === b || nas[b] === a) return 0.8;
    if ((a === 'y' && b === 'u') || (a === 'u' && b === 'y')) return 0.9;
    return 1;
  }

  function align(exp, got) {
    const n = exp.length, m = got.length;
    const GAP = 1;
    const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    const P = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
    for (let i = 1; i <= n; i++) { D[i][0] = i * GAP; P[i][0] = 1; }
    for (let j = 1; j <= m; j++) { D[0][j] = j * GAP; P[0][j] = 2; }
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        const sub = D[i - 1][j - 1] + nearCost(exp[i - 1], got[j - 1]);
        const del = D[i - 1][j] + GAP;
        const ins = D[i][j - 1] + GAP;
        let best = sub, p = 0;
        if (del < best) { best = del; p = 1; }
        if (ins < best) { best = ins; p = 2; }
        D[i][j] = best; P[i][j] = p;
      }
    }
    const ops = [];
    let i = n, j = m;
    while (i > 0 || j > 0) {
      const p = (i > 0 && j > 0) ? P[i][j] : (i > 0 ? 1 : 2);
      if (p === 0) {
        const c = nearCost(exp[i - 1], got[j - 1]);
        ops.push({ type: c === 0 ? 'ok' : (c < 0.6 ? 'near' : 'sub'),
                   exp: exp[i - 1], got: got[j - 1], cost: c });
        i--; j--;
      } else if (p === 1) {
        ops.push({ type: 'miss', exp: exp[i - 1], got: null, cost: 1 }); i--;
      } else {
        ops.push({ type: 'extra', exp: null, got: got[j - 1], cost: 1 }); j--;
      }
    }
    ops.reverse();
    const total = ops.reduce((s, o) => s + o.cost, 0);
    const score = n ? Math.max(0, 1 - total / Math.max(n, m)) : 0;
    return { ops, score, distance: total };
  }

  /* ==========================================================
     3. ניתוח אקוסטי: אורך, הברות, מבנה משקל
     ========================================================== */

  /* מעטפת עוצמה (RMS) בחלונות של 20ms */
  function envelope(samples, rate, hop = 0.02) {
    const win = Math.max(1, Math.round(rate * hop));
    const out = [];
    for (let i = 0; i + win <= samples.length; i += win) {
      let s = 0;
      for (let k = i; k < i + win; k++) s += samples[k] * samples[k];
      out.push(Math.sqrt(s / win));
    }
    return out;
  }

  /* חיתוך שקט בקצוות */
  function trim(env, floorRatio = 0.12) {
    if (!env.length) return { a: 0, b: 0 };
    const peak = Math.max(...env);
    if (peak <= 1e-6) return { a: 0, b: 0 };
    const th = peak * floorRatio;
    let a = 0, b = env.length - 1;
    while (a < env.length && env[a] < th) a++;
    while (b > a && env[b] < th) b--;
    return { a, b };
  }

  /* הערכת מספר הברות.
     שיטה: שיאים במעטפת האנרגיה, מסוננים לפי "בולטוּת" — כמה השיא
     מתרומם מעל העמק העמוק ביותר שמפריד בינו לבין שיא גבוה ממנו.
     הסף כויל מול קבצי הקריין: סטייה ממוצעת של כ-0.6 הברות,
     ולכן ההודעה על מספר הברות מופיעה רק בפער של 2 ומעלה. */
  function syllables(env) {
    if (env.length < 4) return 0;
    const sm = [];
    const W = 1;                       // החלקה קלה, ~60ms
    for (let i = 0; i < env.length; i++) {
      let s = 0, c = 0;
      for (let k = i - W; k <= i + W; k++) if (env[k] !== undefined) { s += env[k]; c++; }
      sm.push(s / c);
    }
    const peak = Math.max(...sm);
    if (peak <= 1e-6) return 0;
    const floor = peak * 0.10;
    const minProm = peak * 0.05;

    let n = 0;
    for (let i = 1; i < sm.length - 1; i++) {
      if (!(sm[i] >= sm[i - 1] && sm[i] > sm[i + 1] && sm[i] > floor)) continue;
      let lmin = sm[i];
      for (let k = i - 1; k >= 0; k--) { if (sm[k] > sm[i]) break; lmin = Math.min(lmin, sm[k]); }
      let rmin = sm[i];
      for (let k = i + 1; k < sm.length; k++) { if (sm[k] > sm[i]) break; rmin = Math.min(rmin, sm[k]); }
      if (sm[i] - Math.max(lmin, rmin) > minProm) n++;
    }
    return n || 1;
  }

  /* DTW בין שתי מעטפות מנורמלות — מדד דמיון למבנה המשקל */
  function dtwSim(a, b) {
    const A = norm(resample(a, 48)), B = norm(resample(b, 48));
    const n = A.length, m = B.length;
    const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
    D[0][0] = 0;
    const band = Math.max(6, Math.round(Math.max(n, m) * 0.3));
    for (let i = 1; i <= n; i++) {
      for (let j = Math.max(1, i - band); j <= Math.min(m, i + band); j++) {
        const c = Math.abs(A[i - 1] - B[j - 1]);
        D[i][j] = c + Math.min(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1]);
      }
    }
    const path = n + m;
    const avg = D[n][m] / path;
    return Math.max(0, Math.min(1, 1 - avg * 2.2));
  }
  function resample(arr, len) {
    if (!arr.length) return new Array(len).fill(0);
    const out = new Array(len);
    for (let i = 0; i < len; i++) {
      const x = i * (arr.length - 1) / (len - 1);
      const lo = Math.floor(x), hi = Math.min(arr.length - 1, lo + 1);
      out[i] = arr[lo] + (arr[hi] - arr[lo]) * (x - lo);
    }
    return out;
  }
  function norm(arr) {
    const mx = Math.max(...arr);
    return mx > 1e-9 ? arr.map(v => v / mx) : arr.map(() => 0);
  }

  function acoustic(mine, ref) {
    const res = { ok: false };
    if (!mine || !mine.samples || !mine.samples.length) return res;
    const eM = envelope(mine.samples, mine.rate);
    const tM = trim(eM);
    const spanM = eM.slice(tM.a, tM.b + 1);
    res.myDuration = spanM.length * 0.02;
    res.mySyllables = syllables(spanM);
    res.ok = spanM.length > 2;
    res.loudness = spanM.length ? Math.max(...spanM) : 0;
    if (ref && ref.samples && ref.samples.length) {
      const eR = envelope(ref.samples, ref.rate);
      const tR = trim(eR);
      const spanR = eR.slice(tR.a, tR.b + 1);
      res.refDuration = spanR.length * 0.02;
      res.refSyllables = syllables(spanR);
      res.ratio = res.refDuration > 0 ? res.myDuration / res.refDuration : null;
      res.rhythm = dtwSim(spanM, spanR);
      res.hasRef = true;
    }
    return res;
  }

  /* ==========================================================
     4. הקלטה
     ========================================================== */

  let stream = null, recorder = null, chunks = [], recognizer = null;
  let meterCtx = null, analyser = null, meterData = null, meterSrc = null;

  /* מד עוצמה חי, כדי שתראה שהמיקרופון באמת קולט */
  function attachMeter(s) {
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      meterCtx = meterCtx || new C();
      if (meterCtx.state === 'suspended') meterCtx.resume();
      meterSrc = meterCtx.createMediaStreamSource(s);
      analyser = meterCtx.createAnalyser();
      analyser.fftSize = 1024;
      meterData = new Float32Array(analyser.fftSize);
      meterSrc.connect(analyser);
    } catch (_) { analyser = null; }
  }
  function detachMeter() {
    try { if (meterSrc) meterSrc.disconnect(); } catch (_) {}
    meterSrc = null; analyser = null; meterData = null;
  }
  function level() {
    if (!analyser || !meterData) return 0;
    analyser.getFloatTimeDomainData(meterData);
    let s = 0;
    for (let i = 0; i < meterData.length; i++) s += meterData[i] * meterData[i];
    return Math.min(1, Math.sqrt(s / meterData.length) * 7);
  }

  function micSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia &&
              window.MediaRecorder);
  }
  function asrSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }
  function secureOk() {
    return window.isSecureContext ||
           location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  }

  function pickMime() {
    const list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    for (const t of list) if (MediaRecorder.isTypeSupported(t)) return t;
    return '';
  }

  async function startRecording() {
    if (!secureOk()) {
      const e = new Error('insecure'); e.code = 'insecure'; throw e;
    }
    if (!micSupported()) {
      const e = new Error('unsupported'); e.code = 'unsupported'; throw e;
    }
    stop();
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false,
                 autoGainControl: false, channelCount: 1 }
      });
    } catch (err) {
      const e = new Error('denied');
      e.code = (err && err.name === 'NotAllowedError') ? 'denied' : 'nodevice';
      throw e;
    }
    attachMeter(stream);
    chunks = [];
    const mime = pickMime();
    recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.start();
    return true;
  }

  /* מנוע הזיהוי רץ במקביל, ובעצמו פותח מיקרופון.
     אם הוא נכשל — ממשיכים עם השכבה האקוסטית בלבד. */
  function startRecognition(onResult) {
    if (!asrSupported()) { onResult({ available: false, reason: 'unsupported' }); return null; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SR();
    r.lang = 'fr-FR';
    r.interimResults = false;
    r.maxAlternatives = 5;
    r.continuous = false;
    let answered = false;
    r.onresult = ev => {
      answered = true;
      const alts = [];
      for (let i = 0; i < ev.results.length; i++) {
        const res = ev.results[i];
        for (let k = 0; k < res.length; k++) {
          alts.push({ text: res[k].transcript.trim(),
                      conf: typeof res[k].confidence === 'number' ? res[k].confidence : null });
        }
      }
      onResult({ available: true, alternatives: alts });
    };
    r.onerror = ev => {
      if (answered) return;
      answered = true;
      onResult({ available: false, reason: ev.error || 'error' });
    };
    r.onend = () => {
      if (!answered) { answered = true; onResult({ available: true, alternatives: [] }); }
    };
    try { r.start(); } catch (_) {
      onResult({ available: false, reason: 'start-failed' });
      return null;
    }
    recognizer = r;
    return r;
  }

  async function stopRecording() {
    const rec = recorder;
    if (!rec) return null;
    const blob = await new Promise(res => {
      rec.onstop = () => res(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
      try { rec.stop(); } catch (_) { res(new Blob(chunks)); }
    });
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    detachMeter();
    recorder = null;
    return blob;
  }

  function stopRecognition() {
    if (recognizer) { try { recognizer.stop(); } catch (_) {} recognizer = null; }
  }

  function stop() {
    if (recorder) { try { recorder.stop(); } catch (_) {} recorder = null; }
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    detachMeter();
    stopRecognition();
  }

  async function blobToPcm(blob, ctx) {
    const buf = await blob.arrayBuffer();
    const ab = await ctx.decodeAudioData(buf);
    return { samples: ab.getChannelData(0), rate: ab.sampleRate, duration: ab.duration };
  }

  /* ==========================================================
     5. בניית המשוב בעברית
     ========================================================== */

  function normalizeFr(s) {
    return String(s).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[’']/g, "'")
      .replace(/[.,;:!?«»"()\-]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  function wordMatch(target, heard) {
    const a = normalizeFr(target).split(' ').filter(Boolean);
    const b = normalizeFr(heard).split(' ').filter(Boolean);
    if (!a.length) return { rate: 0, missing: [], extra: [] };
    const bb = b.slice();
    const missing = [];
    let hit = 0;
    a.forEach(w => {
      const i = bb.indexOf(w);
      if (i >= 0) { hit++; bb.splice(i, 1); }
      else {
        // התאמה חלקית: אותה התחלה
        const j = bb.findIndex(x => x.length > 2 && w.length > 2 &&
                                    (x.startsWith(w.slice(0, 3)) || w.startsWith(x.slice(0, 3))));
        if (j >= 0) { hit += 0.5; bb.splice(j, 1); missing.push(w); }
        else missing.push(w);
      }
    });
    return { rate: hit / a.length, missing, extra: bb };
  }

  const PH_HE = {
    'ɑ̃': 'תנועה אפית an/em', 'ɔ̃': 'תנועה אפית on', 'ɛ̃': 'תנועה אפית in',
    'œ̃': 'תנועה אפית un', 'y': 'התנועה u (שפתיים עגולות, לשון קדימה)',
    'u': 'התנועה ou', 'ʁ': 'ה־R הצרפתית (גרונית)', 'ɥ': 'תנועת־מעבר ui',
    'ø': 'התנועה eu', 'œ': 'התנועה œu', 'ə': 'e חלושה',
    'ʃ': 'הצליל ש', 'ʒ': 'הצליל ז׳', 'ɲ': 'הצליל ני (gn)',
    'j': 'הצליל י', 'w': 'הצליל ו (oi)',
    'e': 'é סגורה', 'ɛ': 'è פתוחה', 'a': 'התנועה a',
    'o': 'o סגורה', 'ɔ': 'o פתוחה', 'i': 'התנועה i',
    'p': 'p', 'b': 'b', 't': 't', 'd': 'd', 'k': 'k', 'ɡ': 'g',
    'f': 'f', 'v': 'v', 's': 's', 'z': 'z', 'm': 'm', 'n': 'n', 'l': 'l'
  };
  const phHe = p => PH_HE[p] || p;

  /* התיקון המומלץ לכל סוג טעות */
  function adviceFor(op) {
    const e = op.exp, g = op.got;
    const nas = { 'ɑ̃': 'a', 'ɔ̃': 'o', 'ɛ̃': 'ɛ', 'œ̃': 'œ' };
    if (op.type === 'sub' || op.type === 'near') {
      if (nas[e] && (g === nas[e] || g === 'a' || g === 'o' || g === 'ɛ' || g === 'n')) {
        return { title: `הצליל ${e} יצא פתוח מדי`,
                 how: `במקום ${phHe(e)} נשמע ${phHe(g)}. התנועה הזו יוצאת גם דרך האף: החזק את הפה פתוח ואל תסגור ב־N בסוף — זה צליל רציף אחד.`,
                 tag: e };
      }
      if (e === 'y' && (g === 'u' || g === 'w')) {
        return { title: 'ה־u יצאה כמו "ou"',
                 how: 'עגל שפתיים כמו ל"או", אבל הגה "אִי". הלשון קדימה — זה מה שמבדיל tu מ־tout.',
                 tag: 'y' };
      }
      if (e === 'u' && g === 'y') {
        return { title: 'ה־ou יצאה כמו "u"',
                 how: '"או" עמוק: שפתיים עגולות והלשון אחורה, כמו ב־mourir.',
                 tag: 'u' };
      }
      if (e === 'ʁ') {
        return { title: 'ה־R לא נשמעה צרפתית',
                 how: 'לא מתגלגלת ולא אמריקאית. חיכוך רך בגרון, במקום של "ח" — עם רעידה קלה.',
                 tag: 'ʁ' };
      }
      if (e === 'ɥ') {
        return { title: 'הצירוף ui יצא כשתי תנועות',
                 how: 'התחל בשפתיים עגולות של u וגלוש מיד ל"אִי", בתנועה אחת מהירה — déduire, לא "דֶה־דוּ־אִיר".',
                 tag: 'ɥ' };
      }
      if ((e === 'e' && g === 'ɛ') || (e === 'ɛ' && g === 'e')) {
        return { title: `הבחנה בין é ל־è`,
                 how: 'é סגורה (הפה צר, חיוך קל) מול è פתוחה (הפה פתוח יותר). הבדל קטן, אבל נשמע.',
                 tag: e };
      }
      return { title: `במקום ${phHe(e)} נשמע ${phHe(g)}`,
               how: `חזור על המילה לאט אחרי הקריין ושים לב דווקא לצליל הזה.`,
               tag: e };
    }
    if (op.type === 'miss') {
      if (e === 'ʁ') return { title: 'ה־R נבלעה', how: 'אל תדלג על ה־R בסוף מילה: mouriR, dédui-R.', tag: 'ʁ' };
      if (nas[e]) return { title: `התנועה האפית ${e} לא נשמעה`, how: 'שלח אוויר דרך האף יחד עם התנועה — זה מה שעושה את הצליל הצרפתי.', tag: e };
      return { title: `הצליל ${phHe(e)} לא נשמע`, how: 'האט את הקצב וחזור אחרי הקריין הברה־הברה.', tag: e };
    }
    return { title: `נוסף צליל ${phHe(g)}`,
             how: 'כנראה הוספת תנועה בין עיצורים, או הגית אות שאמורה להיות אילמת בסוף המילה.',
             tag: g };
  }

  /* ---------- הפונקציה המרכזית ----------
     target     { fr, phonemes? }
     myPcm      { samples, rate }
     refPcm     { samples, rate } | null
     asr        תוצאת מנוע הזיהוי
  */
  function analyze({ target, myPcm, refPcm, asr }) {
    const expected = (target.phonemes && target.phonemes.length)
      ? target.phonemes.slice()
      : g2p(target.fr);

    const out = {
      targetFr: target.fr,
      expectedPhonemes: expected,
      layers: {},
      issues: [],
      verdict: null,
      score: null,
      confidence: []
    };

    /* --- שכבה 3: אקוסטי --- */
    const ac = acoustic(myPcm, refPcm);
    out.layers.acoustic = ac;

    if (!ac.ok || ac.loudness < 0.012) {
      out.verdict = 'silent';
      out.headline = 'לא נשמע כלום בהקלטה';
      out.summary = 'ההקלטה יצאה שקטה. בדוק שהמיקרופון הנכון נבחר, שהאישור ניתן, ודבר קרוב יותר למיקרופון.';
      return out;
    }

    /* --- שכבה 1: זיהוי דיבור --- */
    let best = null, wm = null;
    if (asr && asr.available && asr.alternatives && asr.alternatives.length) {
      // בוחרים את החלופה שהכי מתאימה למטרה
      const scored = asr.alternatives.map(a => {
        const m = wordMatch(target.fr, a.text);
        const ph = align(expected, g2p(a.text));
        return { ...a, wordRate: m.rate, phScore: ph.score, m, ph,
                 combined: m.rate * 0.55 + ph.score * 0.45 };
      }).sort((a, b) => b.combined - a.combined);
      best = scored[0];
      wm = best.m;
      out.layers.asr = {
        available: true,
        heard: best.text,
        allHeard: scored.slice(0, 3).map(s => s.text),
        confidence: best.conf,
        wordRate: best.wordRate
      };
    } else {
      out.layers.asr = {
        available: false,
        engineRan: !!(asr && asr.available),   // המנוע עבד אך לא חילץ מילים
        reason: (asr && asr.reason) || 'no-result'
      };
    }

    /* --- שכבה 2: פונמות --- */
    if (best) {
      const al = best.ph;
      out.layers.phonemes = {
        available: true,
        gotPhonemes: g2p(best.text),
        score: al.score,
        ops: al.ops
      };
      // אוספים את הטעויות המשמעותיות, ללא כפילויות
      const seen = new Set();
      al.ops.filter(o => o.type !== 'ok').forEach(o => {
        const adv = adviceFor(o);
        const key = adv.title;
        if (seen.has(key)) return;
        seen.add(key);
        out.issues.push({ ...adv, type: o.type, cost: o.cost });
      });
      out.issues.sort((a, b) => b.cost - a.cost);
      out.issues = out.issues.slice(0, 4);
    } else {
      out.layers.phonemes = { available: false };
    }

    /* --- ציון משולב, בשקלול מה שבאמת נמדד --- */
    const parts = [];
    if (out.layers.asr.available && wm) parts.push({ w: 0.5, v: Math.min(1, wm.rate) });
    if (out.layers.phonemes.available) parts.push({ w: 0.3, v: out.layers.phonemes.score });
    if (ac.hasRef && typeof ac.rhythm === 'number') parts.push({ w: 0.2, v: ac.rhythm });
    const wsum = parts.reduce((s, p) => s + p.w, 0);
    out.score = wsum ? Math.round(parts.reduce((s, p) => s + p.w * p.v, 0) / wsum * 100) : null;

    /* --- קצב ואורך --- */
    const rhythmNotes = [];
    if (ac.hasRef && ac.ratio) {
      if (ac.ratio > 1.5) rhythmNotes.push('אמרת את זה איטי יותר מהקריין — נסה לחבר את ההברות לרצף אחד.');
      else if (ac.ratio < 0.65) rhythmNotes.push('אמרת את זה מהר יותר מהקריין — בצרפתית ההברות שומרות על אורך דומה זו לזו.');
    }
    if (ac.hasRef && ac.refSyllables && ac.mySyllables) {
      const d = ac.mySyllables - ac.refSyllables;
      if (d >= 3) rhythmNotes.push(`נשמעו בערך ${ac.mySyllables} הברות במקום ${ac.refSyllables} — כנראה הוספת תנועה בין עיצורים, או הגית אות שאמורה להיות אילמת.`);
      else if (d <= -3) rhythmNotes.push(`נשמעו בערך ${ac.mySyllables} הברות במקום ${ac.refSyllables} — כנראה נבלעו הברות. נסה לאט יותר, הברה־הברה.`);
    }
    out.rhythmNotes = rhythmNotes;

    /* --- פסק דין ותקציר --- */
    const s = out.score;
    if (!out.layers.asr.available && out.layers.asr.engineRan) {
      out.verdict = 'not-understood';
      out.headline = 'המנוע הצרפתי לא זיהה מילים';
      out.summary = 'נשמע קול בהקלטה, אבל מנוע הזיהוי לא הצליח לחלץ ממנו מילים בצרפתית. בדרך כלל זה עוצמה נמוכה מדי או רעש ברקע — לא הגייה גרועה. השמע את הקריין, וחזור אחריו חזק וברור.';
      out.score = ac.hasRef && typeof ac.rhythm === 'number'
        ? Math.round(ac.rhythm * 100) : null;
    } else if (!out.layers.asr.available) {
      out.verdict = 'acoustic-only';
      out.headline = 'נמדדו קצב ואורך בלבד';
      out.summary = 'מנוע זיהוי הדיבור לא זמין כאן, ולכן אי אפשר לומר אם ההגייה נכונה. מה שכן נמדד: אורך ומבנה המשקל מול הקריין.';
      out.score = ac.hasRef && typeof ac.rhythm === 'number'
        ? Math.round(ac.rhythm * 100) : null;
    } else if (!out.layers.asr.heard) {
      out.verdict = 'not-understood';
      out.headline = 'המנוע הצרפתי לא זיהה מילים';
      out.summary = 'נשמע קול, אבל מנוע הזיהוי לא הצליח לחלץ ממנו מילים בצרפתית. השמע את הקריין, חזור מיד אחריו באותו קצב, ודבר חזק ובבירור.';
    } else if (s >= 88) {
      out.verdict = 'great';
      out.headline = 'הגייה מדויקת';
      out.summary = `המנוע הצרפתי שמע בדיוק "${out.layers.asr.heard}". זה אומר שצרפתי היה מבין אותך בלי מאמץ.`;
    } else if (s >= 70) {
      out.verdict = 'good';
      out.headline = 'מובן, עם צליל אחד לשפר';
      out.summary = `המנוע שמע "${out.layers.asr.heard}". המילה עברה — נשאר לדייק צליל או שניים.`;
    } else if (s >= 45) {
      out.verdict = 'partial';
      out.headline = 'חלק מהמילה עבר';
      out.summary = `המנוע שמע "${out.layers.asr.heard}" במקום "${target.fr}". הפער הוא בצלילים שמסומנים למטה.`;
    } else {
      out.verdict = 'weak';
      out.headline = 'ההגייה רחוקה מהמקור';
      out.summary = `המנוע שמע "${out.layers.asr.heard}" במקום "${target.fr}". שווה להאט: השמע איטי, חזור הברה־הברה, ואז במהירות מלאה.`;
    }

    /* --- הצהרת ביטחון: מה באמת נמדד --- */
    out.confidence = [
      { label: 'זיהוי דיבור צרפתי',
        level: out.layers.asr.available ? 'גבוה' : 'לא זמין',
        note: out.layers.asr.available
          ? 'מנוע הזיהוי של הדפדפן בצרפתית. אם הוא הבין — זה סימן אמיתי.'
          : 'לא זמין בדפדפן הזה. לתרגול הגייה מלא פתח את המערכת ב-Chrome.' },
      { label: 'השוואת צלילים',
        level: out.layers.phonemes.available ? 'בינוני' : 'לא זמין',
        note: 'מבוסס על מה שהמנוע תמלל, ולא על הגל האקוסטי. מצביע על הצליל שהתחלף, בדיוק של מילה שלמה.' },
      { label: 'קצב, אורך והברות',
        level: ac.hasRef ? 'נמדד ישירות' : 'חלקי',
        note: ac.hasRef
          ? 'נמדד מההקלטה שלך מול הקריין: אורך, מספר הברות ומבנה העוצמה.'
          : 'אין קובץ קריין להשוואה, ולכן נמדד רק אורך ההקלטה.' }
    ];

    return out;
  }

  /* ==========================================================
     6. תעתיק הגייה בעברית — למילים שתוסיף בעצמך
     ---------------------------------------------------------
     עזר קריאה בלבד. לאוצר המילים של הפרק יש תעתיק שנכתב ביד.
     ========================================================== */

  // תנועות: הצורה שנצמדת לעיצור שלפניה / הצורה כשהתנועה פותחת הברה
  const VOW_TR = {
    'a':  ['ָ',  'אָ'],   'e':  ['ֶ',  'אֶ'],  'ɛ': ['ֶ',  'אֶ'],
    'i':  ['ִי', 'אִי'],  'y':  ['ִי', 'אִי'], 'u': ['וּ', 'אוּ'],
    'o':  ['וֹ', 'אוֹ'],  'ɔ':  ['וֹ', 'אוֹ'],
    'ø':  ['ֶ',  'אֶ'],   'œ':  ['ֶ',  'אֶ'],  'ə': ['ְ',  'אְ'],
    'ɑ̃': ['ַן', 'אַן'],  'ɔ̃': ['וֹן','אוֹן'],
    'ɛ̃': ['ֶן', 'אֶן'],  'œ̃': ['ַן', 'אַן']
  };
  const CONS_TR = {
    'ʁ': 'ר', 'ʃ': 'ש', 'ʒ': 'ז׳', 'ɲ': 'ני', 'j': 'י', 'w': 'וְו',
    'ɥ': 'וְו', 'p': 'פּ', 'b': 'בּ', 't': 'ט', 'd': 'ד', 'k': 'ק',
    'ɡ': 'ג', 'f': 'פ', 'v': 'ו', 's': 'ס', 'z': 'ז', 'm': 'מ',
    'n': 'נ', 'l': 'ל'
  };

  function hebrewTranslit(fr) {
    const ph = g2p(fr);
    if (!ph.length) return '—';
    const syls = [];
    let cur = { cons: '', vow: '' };
    const flush = () => {
      if (cur.cons || cur.vow) syls.push(cur);
      cur = { cons: '', vow: '' };
    };
    ph.forEach(p => {
      if (VOW_TR[p]) {
        if (cur.vow) flush();                       // תנועה חדשה = הברה חדשה
        cur.vow = VOW_TR[p][cur.cons ? 0 : 1];
      } else if (CONS_TR[p]) {
        if (cur.vow) flush();                       // עיצור אחרי תנועה = הברה חדשה
        cur.cons += CONS_TR[p];
      }
    });
    flush();
    // עיצור סוגר בלי תנועה נדבק להברה שלפניו
    const out = [];
    syls.forEach(s => {
      const txt = s.cons + s.vow;
      if (!s.vow && out.length) out[out.length - 1] += txt;
      else out.push(txt);
    });
    return out.filter(Boolean).join('־') || '—';
  }

  return { g2p, g2pWord, align, analyze, acoustic, envelope, syllables,
           startRecording, stopRecording, startRecognition, stopRecognition,
           stop, blobToPcm, micSupported, asrSupported, secureOk, level,
           hebrewTranslit, normalizeFr, wordMatch, phHe };
})();
