// =============================================================
//  Header עליון — חיווי מצב, זמן עדכון אחרון, כפתור ראשי
//  "העלאת קובץ Excel", כפתור לדמו/ניקוי, ומעבר תצוגה בהירה/כהה.
// =============================================================

import React, { useRef } from "react";
import { Upload, Building2, FlaskConical, Moon, Sun, AlertTriangle } from "lucide-react";
import { useData } from "../../data/DataContext";
import { useTheme } from "../../context/ThemeContext";
import { fmtDateTime } from "../../lib/format";
import { ConnectionBadge } from "./ConnectionBadge";

export function Header() {
  const { status, loadFromFile, loadDemo, clearData } = useData();
  const { theme, toggleTheme } = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <header className="bg-surface border-b border-line lg:sticky top-0 z-30">
      <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* שם המערכת — במסכים קטנים, שבהם תפריט הצד מוסתר */}
        <div className="lg:hidden flex items-center gap-2.5 min-w-0">
          <Building2 size={22} className="shrink-0 text-brand-600" />
          <span className="font-display font-bold text-slate-800 text-lg leading-tight truncate">נכסי אירוח באירופה</span>
        </div>

        {/* חיווי מצב + הודעה + זמן עדכון אחרון */}
        <div className="hidden lg:flex items-center gap-3 min-w-0 text-sm">
          <ConnectionBadge />
          <span className="truncate text-slate-500">{status.ok ? status.message : ""}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden xl:inline text-slate-400 text-xs me-2 whitespace-nowrap">עודכן: {fmtDateTime(status.lastUpdated)}</span>

          <button
            onClick={toggleTheme}
            className="btn !px-0 w-10"
            aria-label={theme === "dark" ? "מעבר לתצוגה בהירה" : "מעבר לתצוגה כהה"}
            title={theme === "dark" ? "תצוגה בהירה" : "תצוגה כהה"}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* input מוסתר להעלאת הקובץ */}
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void loadFromFile(f);
              e.target.value = "";
            }}
          />

          {/* כפתור משני — דמו / ניקוי */}
          {status.source === "upload" ? (
            <button onClick={() => clearData()} title="ניקוי הקובץ שהועלה וחזרה לדמו" className="btn hidden sm:inline-flex">
              <FlaskConical size={16} />
              נקה / דמו
            </button>
          ) : (
            <button onClick={() => loadDemo()} className="btn hidden sm:inline-flex">
              <FlaskConical size={16} />
              נתוני דמו
            </button>
          )}

          {/* כפתור ראשי — העלאת קובץ Excel */}
          <button
            onClick={() => fileRef.current?.click()}
            disabled={status.loading}
            aria-label="העלאת קובץ Excel"
            className="btn btn-primary disabled:opacity-60"
          >
            <Upload size={16} className={status.loading ? "animate-pulse" : ""} />
            <span className="hidden sm:inline">העלאת קובץ Excel</span>
            <span className="sm:hidden">העלאה</span>
          </button>
        </div>
      </div>

      {/* הודעת מצב: שגיאה בכל גודל מסך; הודעה רגילה רק כשאין לה מקום בשורה העליונה */}
      {status.message && (
        <div
          role={status.ok ? undefined : "alert"}
          className={`px-4 sm:px-6 py-2 text-xs flex items-start gap-2 ${
            !status.ok && !status.loading
              ? "bg-rose-50 text-rose-700"
              : status.source === "upload"
              ? "lg:hidden bg-emerald-50 text-emerald-700"
              : "lg:hidden bg-amber-50 text-amber-700"
          }`}
        >
          {!status.ok && !status.loading && <AlertTriangle size={14} className="shrink-0 mt-0.5" />}
          {status.message}
        </div>
      )}
    </header>
  );
}
