/* ============================================================
   שיעור 3 — 03/12
   אוצר מילים: חפצים יומיומיים.
   ------------------------------------------------------------
   הדגש של השיעור: אותיות אילמות בסוף מילה (pot, tournevis,
   seau), וההבדל בין התנועות u / ou / o שחוזר כאן שוב ושוב.
   ============================================================ */

const LESSON_3 = {
  id: 'lesson-3',
  num: 3,
  title: 'חפצים יומיומיים',
  dateHe: '03/12',
  dateSort: new Date(2026, 11, 3).getTime(),
  intro: 'אוצר מילים של חפצים מהבית ומהתיק. הרבה מהמילים כאן מסתיימות באות אילמת, וזה המלכוד המרכזי שלהן.'
};

const VOCAB_3 = [
  {
    id: 'l3-pot',
    fr: 'Un pot',
    he: 'צנצנת / כד',
    ipa: '/œ̃ po/',
    hetr: 'אַן פּוֹ',
    pos: 'nom', gender: 'm', theme: 'objets',
    focus: 'silent-t',
    phonemes: ['œ̃','p','o'],
    note: 'ה־t בסוף אילמת לחלוטין — אומרים "פּוֹ", לא "פּוֹט". המילה משמשת גם ל־"פוט" (קופה משותפת) ולצנצנת זכוכית.',
    ex: { fr: 'Il y a un pot de confiture sur la table.', he: 'יש צנצנת ריבה על השולחן.' }
  },
  {
    id: 'l3-cannette',
    fr: 'Une cannette',
    he: 'פחית',
    ipa: '/yn ka.nɛt/',
    hetr: 'אִין קָה־נֶט',
    pos: 'nom', gender: 'f', theme: 'objets',
    focus: 'et-final',
    phonemes: ['y','n','k','a','n','ɛ','t'],
    note: 'הסיומת ‎-ette נשמעת /ɛt/ וכאן ה־t כן נשמעת (כי יש e אחריה). nn כפולה נשמעת כ־n אחת. ב־une התנועה /y/.',
    ex: { fr: 'Elle a ouvert une cannette de soda.', he: 'היא פתחה פחית משקה.' }
  },
  {
    id: 'l3-tournevis',
    fr: 'Un tournevis',
    he: 'מברג',
    ipa: '/œ̃ tuʁ.nə.vi/',
    hetr: 'אַן טוּר־נְה־וִי',
    pos: 'nom', gender: 'm', theme: 'objets',
    focus: 'silent-s',
    phonemes: ['œ̃','t','u','ʁ','n','ə','v','i'],
    note: 'ה־s בסוף אילמת: "vis" נשמע "וִי". ou בהתחלה הוא /u/, וה־R גרונית. המילה בנויה מ־tourne (מסובב) + vis (בורג).',
    ex: { fr: "J'ai besoin d'un tournevis pour ouvrir ça.", he: 'אני צריך מברג כדי לפתוח את זה.' }
  },
  {
    id: 'l3-dentifrice',
    fr: 'Un tube de dentifrice',
    he: 'שפופרת משחת שיניים',
    ipa: '/œ̃ tyb də dɑ̃.ti.fʁis/',
    hetr: 'אַן טִיבּ דְּה דַן־טִי־פְרִיס',
    pos: 'nom', gender: 'm', theme: 'objets',
    focus: 'ɑ̃',
    phonemes: ['œ̃','t','y','b','d','ə','d','ɑ̃','t','i','f','ʁ','i','s'],
    note: 'שני מלכודים: ב־tube התנועה /y/ (שפתיים עגולות, לשון קדימה), וב־dentifrice ה־en אפי /dɑ̃/ אבל ה־s הסופית כן נשמעת — "פְרִיס".',
    ex: { fr: 'Le tube de dentifrice est presque vide.', he: 'שפופרת משחת השיניים כמעט ריקה.' }
  },
  {
    id: 'l3-seau',
    fr: 'Un seau',
    he: 'דלי',
    ipa: '/œ̃ so/',
    hetr: 'אַן סוֹ',
    pos: 'nom', gender: 'm', theme: 'objets',
    focus: 'o',
    phonemes: ['œ̃','s','o'],
    note: 'eau = /o/ פשוט, "סוֹ". יש לה שתי בנות־זוג שנשמעות בדיוק אותו דבר: sot (טיפש) ו־sceau (חותם). ההקשר מבדיל.',
    ex: { fr: "Remplis le seau d'eau, s'il te plaît.", he: 'מלא את הדלי במים, בבקשה.' }
  },
  {
    id: 'l3-bougie',
    fr: 'Une bougie',
    he: 'נר',
    ipa: '/yn bu.ʒi/',
    hetr: 'אִין בּוּ־ז׳ִי',
    pos: 'nom', gender: 'f', theme: 'objets',
    focus: 'ʒ',
    phonemes: ['y','n','b','u','ʒ','i'],
    note: 'ou = /u/ עמוק, ו־gi נשמע /ʒi/ (ז׳ רכה) — כי g לפני i. משמשת גם למצת של מנוע מכונית.',
    ex: { fr: 'On a allumé une bougie pour le gâteau.', he: 'הדלקנו נר לעוגה.' }
  },
  {
    id: 'l3-mouchoirs',
    fr: 'Des mouchoirs',
    he: 'ממחטות',
    ipa: '/de mu.ʃwaʁ/',
    hetr: 'דֶה מוּ־שְׁוָואר',
    pos: 'nom', gender: 'm', theme: 'objets',
    focus: 'wa',
    phonemes: ['d','e','m','u','ʃ','w','a','ʁ'],
    note: 'שלושה צלילים ברצף: ou=/u/, ch=/ʃ/ (ש), oi=/wa/. ה־s של הרבים אילמת. יחיד: un mouchoir.',
    ex: { fr: "N'oublie pas de prendre des mouchoirs.", he: 'אל תשכח לקחת ממחטות.' }
  },
  {
    id: 'l3-allumettes',
    fr: 'Des allumettes',
    he: 'גפרורים',
    ipa: '/de.z‿a.ly.mɛt/',
    hetr: 'דֶה־זָה־לִי־מֶט',
    pos: 'nom', gender: 'f', theme: 'objets',
    focus: 'liaison',
    phonemes: ['d','e','z','a','l','y','m','ɛ','t'],
    note: 'קישור חובה: des‿allumettes נשמע "דֶה־זָה...". ה־u באמצע הוא /y/, והסיומת ‎-ettes נשמעת /ɛt/. יחיד: une allumette.',
    ex: { fr: 'Tu as des allumettes pour la bougie ?', he: 'יש לך גפרורים לנר?' }
  },
  {
    id: 'l3-serviettes',
    fr: 'Des serviettes',
    he: 'מגבות / מפיות',
    ipa: '/de sɛʁ.vjɛt/',
    hetr: 'דֶה סֶר־וְיֶט',
    pos: 'nom', gender: 'f', theme: 'objets',
    focus: 'je',
    phonemes: ['d','e','s','ɛ','ʁ','v','j','ɛ','t'],
    note: 'ה־ie לפני ה־tte הוא /jɛ/ — גלישה מהירה, "וְיֶט" ולא "וִי־אֶט". המילה משמשת גם למגבת רחצה וגם למפית שולחן.',
    ex: { fr: 'Les serviettes sont dans la salle de bain.', he: 'המגבות בחדר האמבטיה.' }
  },
  {
    id: 'l3-montre',
    fr: 'Une montre',
    he: 'שעון יד',
    ipa: '/yn mɔ̃tʁ/',
    hetr: 'אִין מוֹנְטר',
    pos: 'nom', gender: 'f', theme: 'objets',
    focus: 'ɔ̃',
    phonemes: ['y','n','m','ɔ̃','t','ʁ'],
    note: 'on אפי /mɔ̃/, ואז צרור עיצורים ‎-tre בסוף שדורש R גרונית. אל תבלבל עם הפועל montrer (להראות).',
    ex: { fr: 'Ma montre retarde de cinq minutes.', he: 'השעון שלי מפגר בחמש דקות.' }
  },
  {
    id: 'l3-porte-manteau',
    fr: 'Un porte-manteau',
    he: 'מתלה מעילים',
    ipa: '/œ̃ pɔʁt.mɑ̃.to/',
    hetr: 'אַן פּוֹרט־מַן־טוֹ',
    pos: 'nom', gender: 'm', theme: 'objets',
    focus: 'ɑ̃',
    phonemes: ['œ̃','p','ɔ','ʁ','t','m','ɑ̃','t','o'],
    note: 'מילה מורכבת: porte (נושא) + manteau (מעיל). ב־manteau ה־an אפי /mɑ̃/ וה־eau הוא /o/. רבים: des porte-manteaux.',
    ex: { fr: 'Accroche ton manteau au porte-manteau.', he: 'תלה את המעיל שלך על המתלה.' }
  },
  {
    id: 'l3-crayons',
    fr: 'Les crayons de couleurs',
    he: 'עפרונות צבעוניים',
    ipa: '/le kʁɛ.jɔ̃ də ku.lœʁ/',
    hetr: 'לֶה קְרֶה־יוֹן דְּה קוּ־לֶר',
    pos: 'nom', gender: 'm', theme: 'objets',
    focus: 'ɔ̃',
    phonemes: ['l','e','k','ʁ','ɛ','j','ɔ̃','d','ə','k','u','l','œ','ʁ'],
    note: 'ב־crayons הצירוף ay = /ɛj/ ואז on אפי: "קרֶה־יוֹן". ב־couleurs ה־ou הוא /u/ והסיומת ‎-eurs היא /œʁ/. יחיד: un crayon.',
    ex: { fr: 'Les enfants dessinent avec des crayons de couleurs.', he: 'הילדים מציירים עם עפרונות צבעוניים.' }
  }
];

/* ---------- משפטי האזנה ---------- */
const LISTENING_3 = [
  { id: 'l3-ls1', fr: 'Il y a un pot de confiture sur la table.', he: 'יש צנצנת ריבה על השולחן.', tag: 'בית' },
  { id: 'l3-ls2', fr: 'Elle a ouvert une cannette de soda.', he: 'היא פתחה פחית משקה.', tag: 'יומיום' },
  { id: 'l3-ls3', fr: "J'ai besoin d'un tournevis.", he: 'אני צריך מברג.', tag: 'תיקונים' },
  { id: 'l3-ls4', fr: 'Le tube de dentifrice est presque vide.', he: 'שפופרת משחת השיניים כמעט ריקה.', tag: 'אמבטיה' },
  { id: 'l3-ls5', fr: "Remplis le seau d'eau.", he: 'מלא את הדלי במים.', tag: 'ניקיון' },
  { id: 'l3-ls6', fr: 'On a allumé une bougie.', he: 'הדלקנו נר.', tag: 'בית' },
  { id: 'l3-ls7', fr: 'Prends des mouchoirs, il fait froid.', he: 'קח ממחטות, קר.', tag: 'יומיום' },
  { id: 'l3-ls8', fr: 'Tu as des allumettes pour la bougie ?', he: 'יש לך גפרורים לנר?', tag: 'בית' },
  { id: 'l3-ls9', fr: 'Les serviettes sont dans la salle de bain.', he: 'המגבות בחדר האמבטיה.', tag: 'אמבטיה' },
  { id: 'l3-ls10', fr: 'Ma montre retarde de cinq minutes.', he: 'השעון שלי מפגר בחמש דקות.', tag: 'יומיום' },
  { id: 'l3-ls11', fr: 'Accroche ton manteau au porte-manteau.', he: 'תלה את המעיל על המתלה.', tag: 'בית' },
  { id: 'l3-ls12', fr: 'Les enfants dessinent avec des crayons de couleurs.', he: 'הילדים מציירים עם עפרונות צבעוניים.', tag: 'ילדים' }
];

/* ---------- השלמת משפטים ---------- */
const CLOZE_3 = [
  { id: 'l3-cl1', fr: 'Il y a un ___ de confiture sur la table.', blank: 'pot', he: 'יש צנצנת ריבה על השולחן.', vocabId: 'l3-pot' },
  { id: 'l3-cl2', fr: 'Elle a ouvert une ___ de soda.', blank: 'cannette', he: 'היא פתחה פחית משקה.', vocabId: 'l3-cannette' },
  { id: 'l3-cl3', fr: "J'ai besoin d'un ___ pour ouvrir ça.", blank: 'tournevis', he: 'אני צריך מברג כדי לפתוח את זה.', vocabId: 'l3-tournevis' },
  { id: 'l3-cl4', fr: 'Le tube de ___ est presque vide.', blank: 'dentifrice', he: 'שפופרת משחת השיניים כמעט ריקה.', vocabId: 'l3-dentifrice' },
  { id: 'l3-cl5', fr: "Remplis le ___ d'eau, s'il te plaît.", blank: 'seau', he: 'מלא את הדלי במים, בבקשה.', vocabId: 'l3-seau' },
  { id: 'l3-cl6', fr: 'On a allumé une ___ pour le gâteau.', blank: 'bougie', he: 'הדלקנו נר לעוגה.', vocabId: 'l3-bougie' },
  { id: 'l3-cl7', fr: "N'oublie pas de prendre des ___.", blank: 'mouchoirs', he: 'אל תשכח לקחת ממחטות.', vocabId: 'l3-mouchoirs' },
  { id: 'l3-cl8', fr: 'Tu as des ___ pour la bougie ?', blank: 'allumettes', he: 'יש לך גפרורים לנר?', vocabId: 'l3-allumettes' },
  { id: 'l3-cl9', fr: 'Les ___ sont dans la salle de bain.', blank: 'serviettes', he: 'המגבות בחדר האמבטיה.', vocabId: 'l3-serviettes' },
  { id: 'l3-cl10', fr: 'Ma ___ retarde de cinq minutes.', blank: 'montre', he: 'השעון שלי מפגר בחמש דקות.', vocabId: 'l3-montre' },
  { id: 'l3-cl11', fr: 'Accroche ton manteau au ___.', blank: 'porte-manteau', he: 'תלה את המעיל על המתלה.', vocabId: 'l3-porte-manteau' },
  { id: 'l3-cl12', fr: 'Les enfants dessinent avec des ___ de couleurs.', blank: 'crayons', he: 'הילדים מציירים עם עפרונות צבעוניים.', vocabId: 'l3-crayons' }
];

/* ---------- דיאלוג: מתכוננים לטיול ---------- */
const DIALOGUE_3 = {
  id: 'l3-dlg',
  title: 'מתכוננים לטיול',
  subtitle: 'שני בני בית אורזים ומכינים את הבית לפני יציאה. השיחה משלבת את כל חפצי השיעור.',
  lines: [
    { id: 'l3-d1', who: 'Papa', whoHe: 'אבא', fr: "On part dans une heure. Tu as pris des mouchoirs ?", he: 'יוצאים בעוד שעה. לקחת ממחטות?' },
    { id: 'l3-d2', who: 'Léa', whoHe: 'לאה', fr: "Oui, et aussi une montre et le tube de dentifrice.", he: 'כן, וגם שעון ושפופרת משחת שיניים.' },
    { id: 'l3-d3', who: 'Papa', whoHe: 'אבא', fr: "Parfait. Prends aussi des allumettes et une bougie.", he: 'מצוין. קחי גם גפרורים ונר.' },
    { id: 'l3-d4', who: 'Léa', whoHe: 'לאה', fr: "Pourquoi une bougie ?", he: 'למה נר?' },
    { id: 'l3-d5', who: 'Papa', whoHe: 'אבא', fr: "Au cas où il n'y a pas d'électricité là-bas.", he: 'ליתר ביטחון, אם אין שם חשמל.' },
    { id: 'l3-d6', who: 'Léa', whoHe: 'לאה', fr: "D'accord. Et les crayons de couleurs pour les enfants.", he: 'בסדר. ועפרונות צבעוניים לילדים.' },
    { id: 'l3-d7', who: 'Papa', whoHe: 'אבא', fr: "Bonne idée. N'oublie pas le seau et les serviettes pour la plage.", he: 'רעיון טוב. אל תשכחי את הדלי והמגבות לחוף.' },
    { id: 'l3-d8', who: 'Léa', whoHe: 'לאה', fr: "C'est bon. Accroche ton manteau au porte-manteau, on y va.", he: 'הכל מוכן. תלה את המעיל על המתלה, יוצאים.' }
  ]
};
