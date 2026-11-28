#!/bin/bash
# ───────────────────────────────────────────────
#  FrenchCoach — לחיצה כפולה כדי לפתוח את המערכת
# ───────────────────────────────────────────────
cd "$(dirname "$0")" || exit 1

PORT=8800
URL="http://localhost:$PORT/"

# אם השרת כבר רץ — רק פותחים את הדפדפן
if curl -s -m 2 "$URL/api/health" > /dev/null 2>&1; then
  echo "המערכת כבר פעילה."
else
  echo "מפעיל את המערכת…"
  python3 server.py &
  SERVER_PID=$!
  for i in $(seq 1 25); do
    curl -s -m 1 "$URL/api/health" > /dev/null 2>&1 && break
    sleep 0.2
  done
fi

# Chrome מועדף: רק בו יש מנוע זיהוי דיבור צרפתי לתרגול ההגייה
if [ -d "/Applications/Google Chrome.app" ]; then
  open -a "Google Chrome" "$URL"
else
  echo "שים לב: Chrome לא מותקן. תרגול ההגייה עובד במלואו רק ב-Chrome."
  open "$URL"
fi

echo ""
echo "────────────────────────────────────────"
echo "  FrenchCoach פעיל בכתובת $URL"
echo "  אפשר למזער את החלון הזה."
echo "  לסגירה מלאה: סגור את החלון הזה."
echo "────────────────────────────────────────"

wait $SERVER_PID 2>/dev/null
