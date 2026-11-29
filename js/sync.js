/* ============================================================
   sync.js — סנכרון Documents בין מכשירים, דרך Firebase
   ------------------------------------------------------------
   עיקרון: יש מקור אמת מרכזי אחד בענן. כל מכשיר קורא ממנו וכותב
   אליו. עריכה במכשיר אחד מופיעה מיד בכל השאר.

   עמיד מול כשל: אם הסנכרון לא מוגדר או לא נגיש, המערכת ממשיכה
   לעבוד עם הזיכרון המקומי בלבד — בלי שום שגיאה. הענן הוא שכבה
   מעל, לא תנאי לתפקוד.

   זרימת הנתונים:
     טעינה  → נרשמים לשינויים מהענן; כל ערך נכנס לזיכרון המקומי.
     עריכה  → נשמר מקומית מיד, ונדחף לענן (בהשהיה קצרה).
     התנגשות → המאוחר מנצח, לכל שיעור בנפרד (עריכות לשיעורים
                שונים לא מתנגשות כלל).
   ============================================================ */

const Sync = (() => {
  let database = null;
  let ready = false;
  let path = 'sagi-frenchcoach';
  const listeners = new Set();
  let pushTimers = {};

  function configured() {
    return typeof FIREBASE_CONFIG !== 'undefined' &&
           FIREBASE_CONFIG &&
           typeof FIREBASE_CONFIG.databaseURL === 'string' &&
           FIREBASE_CONFIG.databaseURL.indexOf('PASTE') === -1 &&
           FIREBASE_CONFIG.databaseURL.indexOf('http') === 0;
  }

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = res;
      s.onerror = () => rej(new Error('לא נטען: ' + src));
      document.head.appendChild(s);
    });
  }

  const SDK = 'https://www.gstatic.com/firebasejs/10.12.5/';

  async function init() {
    if (!configured()) return false;
    try {
      await loadScript(SDK + 'firebase-app-compat.js');
      await loadScript(SDK + 'firebase-database-compat.js');
      if (!window.firebase || !firebase.initializeApp) return false;
      firebase.initializeApp(FIREBASE_CONFIG);
      database = firebase.database();
      path = FIREBASE_CONFIG.syncKey || 'sagi-frenchcoach';
      ready = true;

      // מאזינים לשינויים מהענן — מכל מכשיר
      database.ref('materials/' + path).on('value', snap => {
        const val = snap.val() || {};
        listeners.forEach(fn => { try { fn(val); } catch (_) {} });
      }, err => { console.warn('sync: קריאה נכשלה', err && err.message); });

      return true;
    } catch (e) {
      console.warn('sync: אתחול נכשל —', e && e.message);
      ready = false;
      return false;
    }
  }

  /* נרשמים לעדכונים מהענן. fn מקבל מפה: { lessonId: {text, dir, updatedAt} } */
  function onMaterials(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  /* דחיפת עריכה לענן, בהשהיה קצרה כדי לא לכתוב על כל הקלדה */
  function pushMaterials(lessonId, text, dir) {
    if (!ready) return;
    clearTimeout(pushTimers[lessonId]);
    pushTimers[lessonId] = setTimeout(() => {
      try {
        database.ref('materials/' + path + '/' + lessonId).set({
          text: text, dir: dir || 'rtl', updatedAt: Date.now()
        });
      } catch (e) { console.warn('sync: כתיבה נכשלה', e && e.message); }
    }, 600);
  }

  function isReady() { return ready; }

  return { init, onMaterials, pushMaterials, isReady, configured };
})();
