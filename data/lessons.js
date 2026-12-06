/* ============================================================
   lessons.js — רישום השיעורים המובנים
   ------------------------------------------------------------
   כל שיעור מביא איתו את אוצר המילים שלו, משפטי ההאזנה,
   תרגילי ההשלמה, הדיאלוג והמצגת. שיעור שאין לו אחד מהם —
   הלשונית שלו תופיע ריקה, בלי לשבור כלום.

   להוספת שיעור חדש: צור data/lessonN.js, טען אותו ב-index.html
   לפני הקובץ הזה, והוסף כאן שורה.
   ============================================================ */

const LESSONS_DATA = [
  {
    meta: LESSON_1,
    vocab: VOCAB,
    listening: LISTENING,
    cloze: CLOZE,
    dialogue: DIALOGUE,
    presentation: PRESENTATION
  },
  {
    meta: LESSON_2,
    vocab: VOCAB_2,
    listening: LISTENING_2,
    cloze: CLOZE_2,
    dialogue: DIALOGUE_2,
    presentation: null        // לא ניתנה משימת מצגת בשיעור הזה
  },
  {
    meta: LESSON_3,
    vocab: VOCAB_3,
    listening: LISTENING_3,
    cloze: CLOZE_3,
    dialogue: DIALOGUE_3,
    presentation: null
  }
];

/* כל המילים המובנות, מכל השיעורים */
const ALL_VOCAB = LESSONS_DATA.flatMap(l => l.vocab);
const ALL_CLOZE = LESSONS_DATA.flatMap(l => l.cloze || []);
const ALL_LISTENING = LESSONS_DATA.flatMap(l => l.listening || []);

/* לאיזה שיעור שייכת מילה */
function lessonDataOf(wordId) {
  return LESSONS_DATA.find(l => l.vocab.some(w => w.id === wordId)) || null;
}
function lessonDataById(id) {
  return LESSONS_DATA.find(l => l.meta.id === id) || null;
}
