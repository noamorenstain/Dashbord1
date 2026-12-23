// העדפות תצוגה (ערכת צבעים, תפריט מכווץ) ב-localStorage.
// נפרד לחלוטין מנתוני ה-Excel, שנשמרים רק דרך DataContext.

const PREFIX = "properties_dashboard_ui_";

export function readPref(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function writePref(key: string, value: string): void {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch {
    /* אחסון חסום או מלא: ההעדפה פשוט לא תישמר */
  }
}
