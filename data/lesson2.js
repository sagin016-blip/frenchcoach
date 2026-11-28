/* ============================================================
   שיעור 2 — 24/11
   אוצר מילים מתוך שיר: אהבה, לונה פארק ובריחה מהשגרה.
   ------------------------------------------------------------
   המאפיין הבולט של השיעור הזה הוא צרפתית מדוברת:
   "j't'ai" במקום "je t'ai", ו-"j'ai pas" במקום "je n'ai pas".
   זו הצרפתית שבאמת שומעים בשיר ובשיחה, ולכן ההגייה כאן
   שונה ממה שכתוב במילון.
   ============================================================ */

const LESSON_2 = {
  id: 'lesson-2',
  num: 2,
  title: 'השיר — אהבה, לונה פארק ובריחה',
  dateHe: '24/11',
  dateSort: new Date(2026, 10, 24).getTime(),
  intro: 'אוצר המילים מהשיעור. הרבה מהביטויים כאן הם צרפתית מדוברת, ולכן הם נשמעים אחרת ממה שהם נכתבים.'
};

const VOCAB_2 = [
  {
    id: 'l2-envoye-dessus',
    fr: "J't'ai envoyé dessus",
    he: 'זרקתי עליך',
    ipa: '/ʒte ɑ̃.vwa.je d(ə).sy/',
    hetr: "ז׳ְטֶה אַנְ־וְוָה־יֶה דְּסִי",
    pos: 'phrase', gender: '', theme: 'chanson',
    focus: 'spoken-french',
    phonemes: ['ʒ','t','e','ɑ̃','v','w','a','j','e','d','ə','s','y'],
    note: 'צרפתית מדוברת: הצורה המלאה היא "Je t\'ai envoyé dessus", אבל ה־e של je נבלעת לגמרי ונשמע "ז׳ְטֶה". זה לא רשלנות — ככה מדברים. ב־envoyé הצירוף oy נשמע /waj/.',
    ex: { fr: "J't'ai envoyé dessus tout ce que j'avais.", he: 'זרקתי עליך את כל מה שהיה לי.' }
  },
  {
    id: 'l2-maris',
    fr: 'Les maris',
    he: 'הבעלים',
    ipa: '/le ma.ʁi/',
    hetr: 'לֶה מָה־רִי',
    pos: 'nom', gender: 'm', theme: 'chanson',
    focus: 'ʁ',
    phonemes: ['l','e','m','a','ʁ','i'],
    note: 'יחיד: un mari. ה־s של הרבים אילמת, ומה שמסגיר את הרבים זה ה־les שלפני. אין כאן קישור כי maris מתחילה בעיצור.',
    ex: { fr: 'Les maris rentrent tard le vendredi soir.', he: 'הבעלים חוזרים מאוחר בערב שישי.' }
  },
  {
    id: 'l2-pas-envie',
    fr: "J'ai pas envie d'te faire plaisir",
    he: 'אין לי חשק לשמח אותך',
    ipa: '/ʒe pa.z‿ɑ̃.vi dt(ə) fɛʁ ple.ziʁ/',
    hetr: "ז׳ֶה פָּה־זַנְ־וִוי דְּטְה פֶר פְּלֶה־זִיר",
    pos: 'phrase', gender: '', theme: 'chanson',
    focus: 'spoken-french',
    phonemes: ['ʒ','e','p','a','z','ɑ̃','v','i','d','t','ə','f','ɛ','ʁ','p','l','e','z','i','ʁ'],
    note: 'שלושה סימנים של דיבור חי: ה־ne של השלילה נעלמת ("j\'ai pas"), de te מתכווץ ל־"d\'te", ויש קישור חובה pas‿envie שנשמע "פָּה־זַנְוִוי". בכתיבה רשמית: Je n\'ai pas envie de te faire plaisir.',
    ex: { fr: "Ce soir, j'ai pas envie d'te faire plaisir.", he: 'הערב אין לי חשק לשמח אותך.' }
  },
  {
    id: 'l2-bonnet',
    fr: 'Le bonnet',
    he: 'כובע צמר',
    ipa: '/lə bɔ.nɛ/',
    hetr: 'לְה בּוֹ־נֶה',
    pos: 'nom', gender: 'm', theme: 'chanson',
    focus: 'et-final',
    phonemes: ['l','ə','b','ɔ','n','ɛ'],
    note: 'הסיומת ‎-et נשמעת /ɛ/ וה־t אילמת — בדיוק כמו ב־cachet מהשיעור הקודם. שים לב ש־nn כפולה נשמעת כ־n אחת, והתנועה שלפניה נשארת פתוחה ולא אפית.',
    ex: { fr: 'Il a oublié son bonnet dans la voiture.', he: 'הוא שכח את כובע הצמר שלו באוטו.' }
  },
  {
    id: 'l2-grande-roue',
    fr: 'La grande roue',
    he: 'גלגל ענק',
    ipa: '/la ɡʁɑ̃d ʁu/',
    hetr: 'לָה גְרַנְד רוּ',
    pos: 'nom', gender: 'f', theme: 'chanson',
    focus: 'ɑ̃',
    phonemes: ['l','a','ɡ','ʁ','ɑ̃','d','ʁ','u'],
    note: 'ב־grande הנקבית ה־d כן נשמעת, בניגוד ל־grand הזכרי שבו היא אילמת. שתי R גרוניות ברצף קרוב — grande roue — וזה התרגול האמיתי כאן.',
    ex: { fr: 'On est montés sur la grande roue au coucher du soleil.', he: 'עלינו על הגלגל הענק בשקיעה.' }
  },
  {
    id: 'l2-tourniquet',
    fr: 'Le tourniquet',
    he: 'קרוסלה מסתובבת',
    ipa: '/lə tuʁ.ni.kɛ/',
    hetr: 'לְה טוּר־נִי־קֶה',
    pos: 'nom', gender: 'm', theme: 'chanson',
    focus: 'et-final',
    phonemes: ['l','ə','t','u','ʁ','n','i','k','ɛ'],
    note: 'שוב סיומת ‎-et שנשמעת /ɛ/. ה־ou בהתחלה הוא /u/ עמוק. המילה משמשת גם לשער מסתובב בכניסה למטרו.',
    ex: { fr: 'Les enfants tournent sur le tourniquet depuis une heure.', he: 'הילדים מסתובבים על הקרוסלה כבר שעה.' }
  },
  {
    id: 'l2-amant',
    fr: 'Un amant',
    he: 'מאהב',
    ipa: '/œ̃.na.mɑ̃/',
    hetr: 'אַנְ־נָה־מַן',
    pos: 'nom', gender: 'm', theme: 'chanson',
    focus: 'liaison',
    phonemes: ['œ̃','n','a','m','ɑ̃'],
    note: 'קישור חובה: un‿amant נשמע "אַנ־נָה־מַן" במילה אחת רצופה. שתי תנועות אפיות שונות באותה מילה — œ̃ בהתחלה ו־ɑ̃ בסוף. נקבה: une maîtresse.',
    ex: { fr: 'Elle a un amant depuis deux ans, et personne ne le sait.', he: 'יש לה מאהב כבר שנתיים, ואף אחד לא יודע.' }
  },
  {
    id: 'l2-faire-le-nid',
    fr: 'Faire le nid',
    he: 'לבנות קן',
    ipa: '/fɛʁ lə ni/',
    hetr: 'פֶר לְה נִי',
    pos: 'verbe', gender: '', theme: 'chanson',
    focus: 'silent-d',
    phonemes: ['f','ɛ','ʁ','l','ə','n','i'],
    note: 'ה־d של nid אילמת לחלוטין — אומרים "נִי". בשיר זה דימוי להקמת בית משותף, בדיוק כמו "לבנות קן" בעברית.',
    ex: { fr: 'On voulait faire le nid ensemble, loin de la ville.', he: 'רצינו לבנות קן ביחד, רחוק מהעיר.' }
  },
  {
    id: 'l2-con',
    fr: 'Le con',
    he: 'האידיוט',
    ipa: '/lə kɔ̃/',
    hetr: 'לְה קוֹן',
    pos: 'nom', gender: 'm', theme: 'chanson',
    focus: 'ɔ̃',
    phonemes: ['l','ə','k','ɔ̃'],
    note: 'תנועה אפית ɔ̃ — עגל שפתיים ושלח אוויר לאף, בלי N בסוף. אזהרה: זו מילה גסה בצרפתית. בשיר היא נפוצה, בשיחה עם לקוח או מורה — לא.',
    ex: { fr: "Quel con, il a encore oublié les clés.", he: 'איזה אידיוט, הוא שוב שכח את המפתחות.' }
  },
  {
    id: 'l2-passion',
    fr: 'La passion',
    he: 'התשוקה',
    ipa: '/la pa.sjɔ̃/',
    hetr: 'לָה פָּה־סְיוֹן',
    pos: 'nom', gender: 'f', theme: 'chanson',
    focus: 'ɔ̃',
    phonemes: ['l','a','p','a','s','j','ɔ̃'],
    note: 'הצירוף ‎-ssion נשמע /sjɔ̃/ עם ס חדה. השווה ל־évasion שבה ה־s בין תנועות נשמעת /z/ — זה בדיוק ההבדל בין השתיים.',
    ex: { fr: 'La passion est passée, mais la tendresse est restée.', he: 'התשוקה חלפה, אבל הרוך נשאר.' }
  },
  {
    id: 'l2-evasion',
    fr: "L'évasion",
    he: 'הבריחה מהשגרה',
    ipa: '/le.va.zjɔ̃/',
    hetr: 'לֶה־וָוה־זְיוֹן',
    pos: 'nom', gender: 'f', theme: 'chanson',
    focus: 's-vs-z',
    phonemes: ['l','e','v','a','z','j','ɔ̃'],
    note: 'כאן ה־s נמצאת בין שתי תנועות ולכן נשמעת /z/ — "זְיוֹן" ולא "סְיוֹן". זה ההבדל מ־passion. אותה סיומת בכתיב, שני צלילים שונים.',
    ex: { fr: "Ce voyage, c'était notre évasion.", he: 'הטיול הזה היה הבריחה שלנו.' }
  },
  {
    id: 'l2-mienne',
    fr: 'Mienne',
    he: 'שלי (נקבה)',
    ipa: '/mjɛn/',
    hetr: 'מְיֶן',
    pos: 'pronom', gender: 'f', theme: 'chanson',
    focus: 'nasal-vs-oral',
    phonemes: ['m','j','ɛ','n'],
    note: 'מלכוד: ב־mien הזכרי התנועה אפית (/mjɛ̃/), אבל ב־mienne יש n כתובה ונשמעת, ולכן התנועה פתוחה רגילה — /mjɛn/. אותו הבדל בדיוק כמו moyen מול moyenne. תמיד עם la: la mienne.',
    ex: { fr: "Cette chanson, elle est mienne maintenant.", he: 'השיר הזה הוא שלי עכשיו.' }
  }
];

/* ---------- משפטי האזנה ---------- */
const LISTENING_2 = [
  { id: 'l2-ls1', fr: "J't'ai envoyé dessus tout ce que j'avais.", he: 'זרקתי עליך את כל מה שהיה לי.', tag: 'שיר' },
  { id: 'l2-ls2', fr: 'Les maris rentrent tard ce soir.', he: 'הבעלים חוזרים מאוחר הערב.', tag: 'יומיום' },
  { id: 'l2-ls3', fr: "J'ai pas envie d'te faire plaisir.", he: 'אין לי חשק לשמח אותך.', tag: 'שיר' },
  { id: 'l2-ls4', fr: 'Mets ton bonnet, il fait froid dehors.', he: 'שים כובע, קר בחוץ.', tag: 'יומיום' },
  { id: 'l2-ls5', fr: 'On monte sur la grande roue ?', he: 'עולים על הגלגל הענק?', tag: 'לונה פארק' },
  { id: 'l2-ls6', fr: 'Le tourniquet tourne encore.', he: 'הקרוסלה עוד מסתובבת.', tag: 'לונה פארק' },
  { id: 'l2-ls7', fr: 'Elle a un amant, et tout le monde le sait.', he: 'יש לה מאהב, וכולם יודעים.', tag: 'שיר' },
  { id: 'l2-ls8', fr: 'On voulait faire le nid ensemble.', he: 'רצינו לבנות קן ביחד.', tag: 'שיר' },
  { id: 'l2-ls9', fr: 'La passion est passée trop vite.', he: 'התשוקה חלפה מהר מדי.', tag: 'שיר' },
  { id: 'l2-ls10', fr: "Ce voyage, c'était notre évasion.", he: 'הטיול הזה היה הבריחה שלנו.', tag: 'שיר' },
  { id: 'l2-ls11', fr: "Cette chanson, elle est mienne maintenant.", he: 'השיר הזה הוא שלי עכשיו.', tag: 'שיר' },
  { id: 'l2-ls12', fr: 'Quel con, il a encore oublié les clés.', he: 'איזה אידיוט, הוא שוב שכח את המפתחות.', tag: 'מדובר' }
];

/* ---------- השלמת משפטים ---------- */
const CLOZE_2 = [
  { id: 'l2-cl1', fr: "Mets ton ___, il fait froid dehors.", blank: 'bonnet', he: 'שים את כובע הצמר שלך, קר בחוץ.', vocabId: 'l2-bonnet' },
  { id: 'l2-cl2', fr: "On est montés sur la grande ___ au coucher du soleil.", blank: 'roue', he: 'עלינו על הגלגל הענק בשקיעה.', vocabId: 'l2-grande-roue' },
  { id: 'l2-cl3', fr: "Les enfants tournent sur le ___ depuis une heure.", blank: 'tourniquet', he: 'הילדים מסתובבים על הקרוסלה כבר שעה.', vocabId: 'l2-tourniquet' },
  { id: 'l2-cl4', fr: "Elle a un ___ depuis deux ans.", blank: 'amant', he: 'יש לה מאהב כבר שנתיים.', vocabId: 'l2-amant' },
  { id: 'l2-cl5', fr: "On voulait faire le ___ ensemble, loin de la ville.", blank: 'nid', he: 'רצינו לבנות קן ביחד, רחוק מהעיר.', vocabId: 'l2-faire-le-nid' },
  { id: 'l2-cl6', fr: "La ___ est passée, mais la tendresse est restée.", blank: 'passion', he: 'התשוקה חלפה, אבל הרוך נשאר.', vocabId: 'l2-passion' },
  { id: 'l2-cl7', fr: "Ce voyage, c'était notre ___.", blank: 'évasion', he: 'הטיול הזה היה הבריחה שלנו.', vocabId: 'l2-evasion' },
  { id: 'l2-cl8', fr: "Cette chanson, elle est ___ maintenant.", blank: 'mienne', he: 'השיר הזה הוא שלי עכשיו.', vocabId: 'l2-mienne' },
  { id: 'l2-cl9', fr: "Les ___ rentrent tard le vendredi soir.", blank: 'maris', he: 'הבעלים חוזרים מאוחר בערב שישי.', vocabId: 'l2-maris' },
  { id: 'l2-cl10', fr: "Quel ___, il a encore oublié les clés.", blank: 'con', he: 'איזה אידיוט, הוא שוב שכח את המפתחות.', vocabId: 'l2-con' }
];

/* ---------- דיאלוג: ערב בלונה פארק ---------- */
const DIALOGUE_2 = {
  id: 'l2-dlg',
  title: 'ערב בלונה פארק',
  subtitle: 'שיחה בין שני חברים, שמשלבת את כל אוצר המילים של השיעור. שים לב לצרפתית המדוברת — ה־ne של השלילה נעלמת כמעט תמיד.',
  lines: [
    { id: 'l2-d1', who: 'Léa', whoHe: 'לאה', fr: "Mets ton bonnet, il fait froid ce soir.", he: 'שים כובע צמר, קר הערב.' },
    { id: 'l2-d2', who: 'Marc', whoHe: 'מארק', fr: "J'ai pas envie d'te faire plaisir.", he: 'אין לי חשק לשמח אותך.' },
    { id: 'l2-d3', who: 'Léa', whoHe: 'לאה', fr: "Quel con. Allez, on monte sur la grande roue ?", he: 'איזה אידיוט. נו, עולים על הגלגל הענק?' },
    { id: 'l2-d4', who: 'Marc', whoHe: 'מארק', fr: "D'accord. Mais après, le tourniquet.", he: 'בסדר. אבל אחר כך, הקרוסלה.' },
    { id: 'l2-d5', who: 'Léa', whoHe: 'לאה', fr: "Tu sais, j't'ai envoyé dessus tout ce que j'avais.", he: 'אתה יודע, זרקתי עליך את כל מה שהיה לי.' },
    { id: 'l2-d6', who: 'Marc', whoHe: 'מארק', fr: "Je sais. La passion, c'était fort.", he: 'אני יודע. התשוקה, זה היה חזק.' },
    { id: 'l2-d7', who: 'Léa', whoHe: 'לאה', fr: "On voulait faire le nid ensemble, tu te souviens ?", he: 'רצינו לבנות קן ביחד, אתה זוכר?' },
    { id: 'l2-d8', who: 'Marc', whoHe: 'מארק', fr: "Et puis il y a eu un amant, et les maris, et tout le reste.", he: 'ואז היה מאהב, והבעלים, וכל השאר.' },
    { id: 'l2-d9', who: 'Léa', whoHe: 'לאה', fr: "Ce soir, c'est juste notre évasion.", he: 'הערב, זו פשוט הבריחה שלנו.' },
    { id: 'l2-d10', who: 'Marc', whoHe: 'מארק', fr: "Alors cette soirée, elle est mienne aussi.", he: 'אז הערב הזה הוא גם שלי.' }
  ]
};
