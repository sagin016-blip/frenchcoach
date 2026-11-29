/* ============================================================
   firebase-config.js — הגדרות הסנכרון בענן
   ------------------------------------------------------------
   ההגדרות של פרויקט Firebase, כדי שה-Documents יסתנכרן בין כל
   המכשירים. הערכים האלה ציבוריים מעצם הגדרתם — האבטחה היא דרך
   כללי ה-Database, לא דרך הסתרת הקוד.

   syncKey מפריד את הנתונים שלך. אפשר להשאיר כמו שהוא.
   ============================================================ */

const FIREBASE_CONFIG = {
  apiKey:       'AIzaSyDuihGq0y770-oDUkthn06uiWRoeDGCm1s',
  authDomain:   'frenchcoach-5986e.firebaseapp.com',
  databaseURL:  'https://frenchcoach-5986e-default-rtdb.europe-west1.firebasedatabase.app',
  projectId:    'frenchcoach-5986e',
  appId:        '1:740350335010:web:f712d63b35cfb6bdb4927b',

  syncKey: 'sagi-frenchcoach'
};
