/* ============================================================
   FrenchCoach — מאגר התוכן
   פרק 1: אוצר המילים מהשיעור (רפואה) + מילות עזר למשימת המצגת
   ============================================================
   מבנה פריט:
   id         מזהה קבוע (משמש גם לשם קובץ האודיו)
   fr         הצרפתית
   he         העברית
   ipa        תעתיק פונטי בינלאומי
   hetr       תעתיק הגייה בעברית (עזר בלבד)
   pos        סוג (nom / verbe / phrase / expression)
   gender     m / f / — (לשמות עצם)
   theme      santé | stats
   focus      הצליל/הקושי המרכזי במילה — מניע את משוב ההגייה
   phonemes   רצף פונמות ידני (מדויק, לא נגזר מכלל אוטומטי)
   note       הערה בעברית: מלכוד הגייה, שימוש, או דקדוק
   ex         { fr, he }  משפט דוגמה אמיתי
   ============================================================ */

const LESSON_1 = {
  id: 'lesson-1',
  num: 1,
  title: 'רפואה והשוואות',
  dateHe: '18/11',
  dateSort: new Date(2026, 10, 18).getTime(),
  intro: 'אוצר המילים מהשיעור, והמשימה: מצגת על סטטיסטיקות גברים/נשים באותו פורמט של מסמך France.',
  teacherNote: 'Bonjour Sagi,\nJ’espère que tu vas mieux.\n\nVoici le vocabulaire…\n\nPréparer une présentation sur les statistiques hommes/femmes, en utilisant le même format que le document sur la France et en réutilisant le vocabulaire appris.'
};

const VOCAB = [
  /* ---------- Thème : la santé ---------- */
  {
    id: 'temperature-jai',
    fr: "J'ai de la température",
    he: 'יש לי חום',
    ipa: '/ʒe d(ə) la tɑ̃.pe.ʁa.tyʁ/',
    hetr: "ז'ֶה דְּלָה טַנְ־פֶּ־רָה־טוּר",
    pos: 'phrase', gender: '', theme: 'sante',
    focus: 'ɑ̃',
    phonemes: ['ʒ','e','d','l','a','t','ɑ̃','p','e','ʁ','a','t','y','ʁ'],
    note: 'שים לב: ה־em ב־température הוא תנועה אפית (ɑ̃) — לא "אם" אלא צליל דרך האף. הסיומת ‎-ure היא /yʁ/: שפתיים מעוגלות כמו ב־"או" אבל הלשון במקום של "אִי".',
    ex: { fr: "Je ne me sens pas bien, j'ai de la température depuis hier.", he: 'אני לא מרגיש טוב, יש לי חום מאתמול.' }
  },
  {
    id: 'prendre-temperature',
    fr: 'Prendre sa température',
    he: 'למדוד חום',
    ipa: '/pʁɑ̃dʁ sa tɑ̃.pe.ʁa.tyʁ/',
    hetr: 'פְּרַנְדְר סָה טַנְ־פֶּ־רָה־טוּר',
    pos: 'verbe', gender: '', theme: 'sante',
    focus: 'ʁ',
    phonemes: ['p','ʁ','ɑ̃','d','ʁ','s','a','t','ɑ̃','p','e','ʁ','a','t','y','ʁ'],
    note: 'שתי ה־R ב־prendre נהגות בגרון (לא מתגלגלות). "sa" = "שלו/שלה" — אם מדובר בך: prendre ma température.',
    ex: { fr: "L'infirmière va prendre sa température avant la consultation.", he: 'האחות תמדוד לו חום לפני הבדיקה.' }
  },
  {
    id: 'prise-de-sang',
    fr: 'Une prise de sang',
    he: 'בדיקת דם',
    ipa: '/yn pʁiz də sɑ̃/',
    hetr: 'אִין פְּרִיז דְּה סַן',
    pos: 'nom', gender: 'f', theme: 'sante',
    focus: 'y',
    phonemes: ['y','n','p','ʁ','i','z','d','ə','s','ɑ̃'],
    note: 'ה־g ב־sang לא נשמעת: רק תנועה אפית /sɑ̃/. ב־"une" התנועה /y/ — עגל שפתיים והגה "אִי".',
    ex: { fr: 'Le médecin m’a prescrit une prise de sang à jeun.', he: 'הרופא רשם לי בדיקת דם בצום.' }
  },
  {
    id: 'cachet',
    fr: 'Un cachet',
    he: 'כדור / טבליה',
    ipa: '/œ̃ ka.ʃɛ/',
    hetr: 'אַן קָה־שֶׁה',
    pos: 'nom', gender: 'm', theme: 'sante',
    focus: 'œ̃',
    phonemes: ['œ̃','k','a','ʃ','ɛ'],
    note: 'ch = ש. הסיומת ‎-et נשמעת /ɛ/ — ה־t אילמת. מילה נרדפת נפוצה: un comprimé.',
    ex: { fr: 'Prends un cachet contre la douleur toutes les six heures.', he: 'קח כדור נגד כאבים כל שש שעות.' }
  },
  {
    id: 'asthme',
    fr: "Avoir de l'asthme",
    he: 'לסבול מאסתמה',
    ipa: '/a.vwaʁ də lasm/',
    hetr: 'אָה־וְוָאר דְּה לַאסְם',
    pos: 'verbe', gender: '', theme: 'sante',
    focus: 'silent-th',
    phonemes: ['a','v','w','a','ʁ','d','ə','l','a','s','m'],
    note: 'מלכוד קלאסי: ב־asthme ה־th אילמת לגמרי — אומרים /asm/, לא "אסתמה". המילה היא זכר: un asthme.',
    ex: { fr: "Mon fils a de l'asthme, il a toujours son inhalateur sur lui.", he: 'לבן שלי יש אסתמה, הוא תמיד נושא איתו משאף.' }
  },
  {
    id: 'inhalation',
    fr: 'Une inhalation',
    he: 'אינהלציה / שאיפת טיפול',
    ipa: '/y.ni.na.la.sjɔ̃/',
    hetr: 'אִי־נִי־נָה־לָה־סְיוֹן',
    pos: 'nom', gender: 'f', theme: 'sante',
    focus: 'ɔ̃',
    phonemes: ['y','n','i','n','a','l','a','s','j','ɔ̃'],
    note: 'ה־h אילמת, ולכן נוצר קישור: une‿inhalation נשמע "אִי־נִי־נָה...". הסיומת ‎-tion = /sjɔ̃/ (אפי).',
    ex: { fr: 'Le kinésithérapeute recommande une inhalation deux fois par jour.', he: 'הפיזיותרפיסט ממליץ על אינהלציה פעמיים ביום.' }
  },
  {
    id: 'inspirer-expirer',
    fr: 'Inspirer et expirer',
    he: 'לשאוף ולנשוף',
    ipa: '/ɛ̃s.pi.ʁe e ɛks.pi.ʁe/',
    hetr: 'אֶנְס־פִּי־רֶה אֶה אֶקְס־פִּי־רֶה',
    pos: 'verbe', gender: '', theme: 'sante',
    focus: 'ɛ̃',
    phonemes: ['ɛ̃','s','p','i','ʁ','e','e','ɛ','k','s','p','i','ʁ','e'],
    note: 'סיומת ‎-er של פועל בשם הפועל נשמעת /e/ ("רֶה"), לא "אֶר". ה־in ב־inspirer אפי, ה־ex ב־expirer לא אפי.',
    ex: { fr: 'Inspirez par le nez et expirez lentement par la bouche.', he: 'שאף דרך האף ונשוף לאט דרך הפה.' }
  },
  {
    id: 'mourir',
    fr: 'Mourir',
    he: 'למות',
    ipa: '/mu.ʁiʁ/',
    hetr: 'מוּ־רִיר',
    pos: 'verbe', gender: '', theme: 'sante',
    focus: 'u-vs-y',
    phonemes: ['m','u','ʁ','i','ʁ'],
    note: 'ou = /u/ ("או" עמוק). אל תבלבל עם /y/ של "u" בודדת. בעבר: il est mort (עם être, לא avoir).',
    ex: { fr: 'Son grand-père est mort paisiblement à l’âge de quatre-vingt-dix ans.', he: 'סבא שלו מת בשלווה בגיל תשעים.' }
  },
  {
    id: 'hommes-femmes-travail',
    fr: 'Les hommes travaillent plus que les femmes',
    he: 'הגברים עובדים יותר מהנשים',
    ipa: '/le‿zɔm tʁa.vaj plys kə le fam/',
    hetr: 'לֶה־זוֹם טְרָה־וָואי פְּלִיס קְה לֶה פָאם',
    pos: 'phrase', gender: '', theme: 'sante',
    focus: 'liaison',
    phonemes: ['l','e','z','ɔ','m','t','ʁ','a','v','a','j','p','l','y','s','k','ə','l','e','f','a','m'],
    note: 'שלושה מלכודים: (1) קישור חובה les‿hommes = "לֶה־זוֹם". (2) ב־plus que של השוואה ה־s כן נשמעת: /plys/. (3) femmes נהגית "פָאם" — ה־e נשמעת כמו a.',
    ex: { fr: 'Selon cette enquête, les hommes travaillent plus que les femmes en heures payées.', he: 'לפי הסקר הזה, הגברים עובדים יותר מהנשים בשעות בתשלום.' }
  },
  {
    id: 'deduire',
    fr: 'Déduire',
    he: 'להסיק',
    ipa: '/de.dɥiʁ/',
    hetr: 'דֶה־דְווִיר',
    pos: 'verbe', gender: '', theme: 'stats',
    focus: 'ɥi',
    phonemes: ['d','e','d','ɥ','i','ʁ'],
    note: 'ה־ui הוא /ɥi/ — תנועה־למחצה: מתחילים בשפתיים עגולות של /y/ וגולשים מיד ל־"אִי". לא "דו־איר".',
    ex: { fr: 'De ces chiffres, on peut déduire une tendance claire.', he: 'מהמספרים האלה אפשר להסיק מגמה ברורה.' }
  },
  {
    id: 'tu-dois-comparer',
    fr: 'Tu dois comparer',
    he: 'אתה צריך להשוות',
    ipa: '/ty dwa kɔ̃.pa.ʁe/',
    hetr: 'טִי דְווָה קוֹנְ־פָּה־רֶה',
    pos: 'phrase', gender: '', theme: 'stats',
    focus: 'y',
    phonemes: ['t','y','d','w','a','k','ɔ̃','p','a','ʁ','e'],
    note: 'tu = /ty/ ולא "טו". ה־om ב־comparer אפי /kɔ̃/. devoir + שם פועל = חייב/צריך.',
    ex: { fr: 'Tu dois comparer les deux colonnes avant de conclure.', he: 'אתה צריך להשוות את שתי העמודות לפני שמסיקים.' }
  },
  {
    id: 'grossesse',
    fr: 'La grossesse',
    he: 'הריון',
    ipa: '/la ɡʁɔ.sɛs/',
    hetr: 'לָה גְּרוֹ־סֶס',
    pos: 'nom', gender: 'f', theme: 'sante',
    focus: 'ʁ',
    phonemes: ['l','a','ɡ','ʁ','ɔ','s','ɛ','s'],
    note: 'ss כפולה נשמעת /s/ חדה (לא /z/). הצירוף gr דורש R גרונית מיד אחרי g.',
    ex: { fr: 'Pendant la grossesse, certains médicaments sont interdits.', he: 'במהלך ההריון חלק מהתרופות אסורות.' }
  },
  {
    id: 'moyen',
    fr: 'Moyen',
    he: 'ממוצע / אמצעי',
    ipa: '/mwa.jɛ̃/',
    hetr: 'מְווָה־יֶן',
    pos: 'nom', gender: 'm', theme: 'stats',
    focus: 'ɛ̃',
    phonemes: ['m','w','a','j','ɛ̃'],
    note: 'שתי משמעויות: שם תואר = "ממוצע" (un salaire moyen), שם עצם = "אמצעי" (un moyen de transport). הצירוף oy = /waj/, והסיומת ‎-en אפית.',
    ex: { fr: 'Le salaire moyen des femmes reste inférieur à celui des hommes.', he: 'השכר הממוצע של נשים נותר נמוך משל גברים.' }
  },
  {
    id: 'boite',
    fr: 'Une boîte',
    he: 'קופסה',
    ipa: '/yn bwat/',
    hetr: 'אִין בְּוָואט',
    pos: 'nom', gender: 'f', theme: 'sante',
    focus: 'wa',
    phonemes: ['y','n','b','w','a','t'],
    note: 'oî = /wa/ ("ווָה"). הסימן ^ לא משנה את ההגייה כאן. בהקשר רפואי: une boîte de cachets = קופסת כדורים.',
    ex: { fr: "J'ai acheté une boîte de cachets à la pharmacie.", he: 'קניתי קופסת כדורים בבית המרקחת.' }
  }
];

/* ============================================================
   משפטי האזנה — תרגול "להבין באוזן"
   משפטים שלמים, בקצב טבעי, שמשלבים את אוצר המילים.
   ============================================================ */
const LISTENING = [
  { id: 'ls1', fr: "Bonjour, j'espère que tu vas mieux.", he: 'שלום, אני מקווה שאתה מרגיש טוב יותר.', tag: 'מהמורה שלך' },
  { id: 'ls2', fr: "Depuis combien de temps avez-vous de la température ?", he: 'כמה זמן יש לך חום?', tag: 'אצל הרופא' },
  { id: 'ls3', fr: "L'infirmière va vous faire une prise de sang.", he: 'האחות תעשה לך בדיקת דם.', tag: 'אצל הרופא' },
  { id: 'ls4', fr: "Vous prenez combien de cachets par jour ?", he: 'כמה כדורים אתה לוקח ביום?', tag: 'אצל הרופא' },
  { id: 'ls5', fr: "Est-ce que vous avez de l'asthme ?", he: 'האם יש לך אסתמה?', tag: 'אצל הרופא' },
  { id: 'ls6', fr: "Inspirez profondément, puis expirez.", he: 'שאף עמוק, ואז נשוף.', tag: 'אצל הרופא' },
  { id: 'ls7', fr: "La boîte est presque vide, il faut en racheter une.", he: 'הקופסה כמעט ריקה, צריך לקנות עוד אחת.', tag: 'יומיום' },
  { id: 'ls9', fr: "Les hommes travaillent plus que les femmes dans ce secteur.", he: 'הגברים עובדים יותר מהנשים בענף הזה.', tag: 'מצגת' },
  { id: 'ls10', fr: "Tu dois comparer les deux documents.", he: 'אתה צריך להשוות את שני המסמכים.', tag: 'מצגת' },
  { id: 'ls11', fr: "On peut en déduire que la situation évolue lentement.", he: 'אפשר להסיק מכך שהמצב מתפתח לאט.', tag: 'מצגת' },
  { id: 'ls12', fr: "Pendant la grossesse, elle a arrêté de travailler trois mois.", he: 'במהלך ההריון היא הפסיקה לעבוד שלושה חודשים.', tag: 'מצגת' },
  { id: 'ls15', fr: "Il est mort l'année dernière, après une longue maladie.", he: 'הוא מת בשנה שעברה, אחרי מחלה ארוכה.', tag: 'יומיום' }
];

/* ============================================================
   השלמת משפטים — המילה החסרה היא מתוך אוצר המילים
   blank: המילה הנכונה כפי שהיא מופיעה במשפט
   ============================================================ */
const CLOZE = [
  { id: 'cl1',  fr: "Je ne vais pas bien, j'ai de la ___ depuis deux jours.", blank: 'température', he: 'אני לא מרגיש טוב, יש לי חום יומיים.', vocabId: 'temperature-jai' },
  { id: 'cl2',  fr: "Le médecin m'a prescrit une ___ de sang.", blank: 'prise', he: 'הרופא רשם לי בדיקת דם.', vocabId: 'prise-de-sang' },
  { id: 'cl3',  fr: "Prends un ___ si tu as mal à la tête.", blank: 'cachet', he: 'קח כדור אם כואב לך הראש.', vocabId: 'cachet' },
  { id: 'cl4',  fr: "Mon frère a de l'___ depuis l'enfance.", blank: 'asthme', he: 'לאח שלי יש אסתמה מהילדות.', vocabId: 'asthme' },
  { id: 'cl5',  fr: "___ par le nez, puis expirez par la bouche.", blank: 'Inspirez', he: 'שאף דרך האף, ואז נשוף דרך הפה.', vocabId: 'inspirer-expirer' },
  { id: 'cl6',  fr: "J'ai acheté une ___ de cachets à la pharmacie.", blank: 'boîte', he: 'קניתי קופסת כדורים בבית המרקחת.', vocabId: 'boite' },
  { id: 'cl7',  fr: "Les hommes travaillent ___ que les femmes.", blank: 'plus', he: 'הגברים עובדים יותר מהנשים.', vocabId: 'hommes-femmes-travail' },
  { id: 'cl8',  fr: "Tu dois ___ les deux colonnes du tableau.", blank: 'comparer', he: 'אתה צריך להשוות את שתי העמודות בטבלה.', vocabId: 'tu-dois-comparer' },
  { id: 'cl9',  fr: "De ces chiffres, on peut ___ une tendance.", blank: 'déduire', he: 'מהמספרים האלה אפשר להסיק מגמה.', vocabId: 'deduire' },
  { id: 'cl10', fr: "Le salaire ___ des femmes reste plus bas.", blank: 'moyen', he: 'השכר הממוצע של נשים נותר נמוך יותר.', vocabId: 'moyen' },
  { id: 'cl14', fr: "Pendant la ___, certains médicaments sont interdits.", blank: 'grossesse', he: 'במהלך ההריון חלק מהתרופות אסורות.', vocabId: 'grossesse' }
];

/* ============================================================
   דיאלוג — ביקור אצל הרופא. כל שורה ניתנת להשמעה בנפרד.
   ============================================================ */
const DIALOGUE = {
  id: 'dlg-medecin',
  title: 'אצל הרופא',
  subtitle: 'הדיאלוג מרכיב את כל אוצר המילים הרפואי לשיחה אחת. לחץ על שורה כדי לשמוע אותה, או השמע את הכל ברצף.',
  lines: [
    { id: 'd1', who: 'médecin', whoHe: 'הרופא',  fr: "Bonjour, asseyez-vous. Qu'est-ce qui vous amène ?", he: 'שלום, שב בבקשה. מה מביא אותך?' },
    { id: 'd2', who: 'patient', whoHe: 'אתה',     fr: "Bonjour docteur. Je ne me sens pas bien, j'ai de la température.", he: 'שלום דוקטור. אני לא מרגיש טוב, יש לי חום.' },
    { id: 'd3', who: 'médecin', whoHe: 'הרופא',  fr: "Depuis combien de temps ? Vous avez pris votre température ce matin ?", he: 'כמה זמן? מדדת חום הבוקר?' },
    { id: 'd4', who: 'patient', whoHe: 'אתה',     fr: "Oui, trente-huit et demi. J'ai pris un cachet, mais ça n'a pas beaucoup aidé.", he: 'כן, 38.5. לקחתי כדור, אבל זה לא עזר במיוחד.' },
    { id: 'd5', who: 'médecin', whoHe: 'הרופא',  fr: "Est-ce que vous avez de l'asthme, ou des problèmes respiratoires ?", he: 'יש לך אסתמה, או בעיות נשימה?' },
    { id: 'd6', who: 'patient', whoHe: 'אתה',     fr: "Oui, un peu. Je fais une inhalation le matin et le soir.", he: 'כן, קצת. אני עושה אינהלציה בבוקר ובערב.' },
    { id: 'd7', who: 'médecin', whoHe: 'הרופא',  fr: "D'accord. Inspirez profondément… et maintenant expirez lentement.", he: 'בסדר. שאף עמוק… ועכשיו נשוף לאט.' },
    { id: 'd8', who: 'patient', whoHe: 'אתה',     fr: "C'est grave, docteur ?", he: 'זה חמור, דוקטור?' },
    { id: 'd9', who: 'médecin', whoHe: 'הרופא',  fr: "Non, rassurez-vous, on ne meurt pas d'une grippe. Mais je vais vous demander une prise de sang.", he: 'לא, תירגע, לא מתים משפעת. אבל אני אבקש ממך בדיקת דם.' },
    { id: 'd10', who: 'patient', whoHe: 'אתה',    fr: "Très bien. Et pour les cachets ?", he: 'בסדר גמור. ולגבי הכדורים?' },
    { id: 'd11', who: 'médecin', whoHe: 'הרופא', fr: "Je vous donne une boîte. Un cachet toutes les six heures, pas plus.", he: 'אני נותן לך קופסה. כדור כל שש שעות, לא יותר.' },
    { id: 'd12', who: 'patient', whoHe: 'אתה',    fr: "Merci beaucoup, docteur. Bonne journée.", he: 'תודה רבה, דוקטור. יום טוב.' }
  ]
};

/* ============================================================
   מסגרת למצגת (המשימה מהמורה) — סטטיסטיקות גברים/נשים
   ביטויים מוכנים לכל שקף, בפורמט של מסמך "France".
   ============================================================ */
const PRESENTATION = {
  title: 'Les statistiques hommes / femmes',
  titleHe: 'שלד למצגת — סטטיסטיקות גברים/נשים',
  intro: 'המשימה שהמורה נתנה: מצגת על סטטיסטיקות גברים/נשים, תוך שימוש חוזר באוצר המילים שלמדת. כל שקף כאן בנוי אך ורק מהמילים של השיעור שלך — לחץ על משפט כדי לשמוע אותו ולתרגל אותו בקול.',
  slides: [
    { id: 'p1', nHe: 'שקף 1 — פתיחה', fr: "Aujourd'hui, je vais comparer le travail des hommes et des femmes.", he: 'היום אשווה בין העבודה של הגברים והנשים.' },
    { id: 'p2', nHe: 'שקף 2 — הנתון המרכזי', fr: "Les hommes travaillent plus que les femmes.", he: 'הגברים עובדים יותר מהנשים.' },
    { id: 'p3', nHe: 'שקף 3 — אבל', fr: "Mais ces chiffres ne disent pas tout. Tu dois comparer aussi le travail à la maison.", he: 'אבל המספרים האלה לא אומרים הכל. צריך להשוות גם את העבודה בבית.' },
    { id: 'p4', nHe: 'שקף 4 — ההפך', fr: "À la maison, les femmes travaillent plus que les hommes.", he: 'בבית, הנשים עובדות יותר מהגברים.' },
    { id: 'p5', nHe: 'שקף 5 — הסיבה', fr: "La grossesse change souvent la situation d'une femme au travail.", he: 'ההריון משנה לעיתים קרובות את מצבה של אישה בעבודה.' },
    { id: 'p6', nHe: 'שקף 6 — אחרי ההריון', fr: "Après une grossesse, beaucoup de femmes travaillent moins.", he: 'אחרי הריון, הרבה נשים עובדות פחות.' },
    { id: 'p7', nHe: 'שקף 7 — השכר', fr: "Le salaire moyen des femmes reste plus bas que celui des hommes.", he: 'השכר הממוצע של נשים נותר נמוך משל הגברים.' },
    { id: 'p8', nHe: 'שקף 8 — מסקנה', fr: "De ces chiffres, on peut déduire que la situation change lentement.", he: 'מהמספרים האלה אפשר להסיק שהמצב משתנה לאט.' },
    { id: 'p9', nHe: 'שקף 9 — סגירה', fr: "Merci de votre attention. Avez-vous des questions ?", he: 'תודה על ההקשבה. יש שאלות?' }
  ]
};

/* ============================================================
   מילון הצלילים — בסיס משוב ההגייה בעברית
   ============================================================ */
const PHONEME_GUIDE = {
  'ɑ̃': { nameHe: 'תנועה אפית ‎an/em', how: 'פתח את הפה כמו ל"אָה" ותן לאוויר לצאת גם דרך האף. אין N בסוף — זו תנועה אחת רציפה.', words: ['température', 'sang', 'enquête'] },
  'ɔ̃': { nameHe: 'תנועה אפית ‎on', how: 'עגל שפתיים כמו ל"אוֹ" ושלח אוויר לאף. לא "און" — בלי עיצור בסוף.', words: ['selon', 'conclusion', 'comparer'] },
  'ɛ̃': { nameHe: 'תנועה אפית ‎in/ein', how: 'הגה "אֶה" פתוחה עם אוויר באף. השפתיים נשארות מרוחות, לא עגולות.', words: ['inspirer', 'moyen', 'moins'] },
  'œ̃': { nameHe: 'תנועה אפית ‎un', how: 'כמו ɛ̃ אבל עם שפתיים מעוגלות קלות. בצרפתית של פריז זה כמעט זהה ל־ɛ̃.', words: ['un', 'cachet (un)', 'écart (un)'] },
  'y':  { nameHe: 'התנועה ‎u', how: 'הסוד: עגל שפתיים כמו ל"או", אבל הגה "אִי". הלשון קדימה, השפתיים עגולות.', words: ['une', 'tu', 'température'] },
  'u':  { nameHe: 'התנועה ‎ou', how: '"או" עמוק, שפתיים עגולות והלשון אחורה. זה ההפך מ־u.', words: ['mourir', 'pourcentage', 'nous'] },
  'ʁ':  { nameHe: 'ה־R הצרפתית', how: 'לא מתגלגלת. חיכוך בגרון, במקום של "ח" רכה, עם רעידה קלה.', words: ['prendre', 'mourir', 'grossesse'] },
  'ɥ':  { nameHe: 'הצירוף ‎ui', how: 'התחל בשפתיים עגולות של u וגלוש מיד ל"אִי". תנועה אחת מהירה.', words: ['déduire', 'diminuer', 'huit'] },
  'ø':  { nameHe: 'הצירוף ‎eu', how: 'שפתיים עגולות, לשון קדימה, צליל בין "אֶה" ל"אוֹ".', words: ['peut', 'deux', 'mieux'] },
  'ʃ':  { nameHe: 'הצירוף ‎ch', how: 'בדיוק כמו ש בעברית.', words: ['cachet', 'chiffre'] },
  'ʒ':  { nameHe: 'האות ‎j / ge', how: 'ז׳ רכה, כמו ב"בז׳".', words: ['pourcentage', "j'ai"] },
  'liaison': { nameHe: 'קישור בין מילים', how: 'עיצור דומם בסוף מילה מתעורר לפני מילה שמתחילה בתנועה: les‿hommes, un‿écart, peut‿en.', words: ['les hommes', 'un écart', 'peut en'] }
};

const FOCUS_LABEL = {
  'ɑ̃': 'תנועה אפית an/em',
  'ɔ̃': 'תנועה אפית on',
  'ɛ̃': 'תנועה אפית in',
  'œ̃': 'תנועה אפית un',
  'y': 'התנועה u',
  'u-vs-y': 'הבחנה בין ou ל־u',
  'ʁ': 'ה־R הצרפתית',
  'ɥi': 'הצירוף ui',
  'wa': 'הצירוף oi',
  'o': 'התנועה eau',
  'liaison': 'קישור בין מילים',
  'silent-th': 'th אילמת',
  'nasal-vs-oral': 'אפי מול פתוח',
  'nasal-chain': 'שרשרת תנועות אפיות'
};
