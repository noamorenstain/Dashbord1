import React from "react";
import { AlertTriangle, Inbox } from "lucide-react";

/** מצב ריק אחיד: אין נתונים להצגה */
export function EmptyState({ title = "אין נתונים להצגה", detail, height }: { title?: string; detail?: string; height?: number }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-4 py-8" style={height ? { minHeight: height } : undefined}>
      <Inbox size={26} className="text-slate-300 mb-2" />
      <p className="text-sm font-medium text-slate-600">{title}</p>
      {detail && <p className="text-sm text-slate-400 mt-1 max-w-md">{detail}</p>}
    </div>
  );
}

/** מצב שגיאה אחיד */
export function ErrorState({ title, detail }: { title: string; detail?: string }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
      <AlertTriangle size={18} className="shrink-0 mt-0.5 text-rose-600" />
      <div>
        <p className="text-sm font-semibold text-rose-700">{title}</p>
        {detail && <p className="text-sm text-slate-600 mt-0.5">{detail}</p>}
      </div>
    </div>
  );
}

/** מצב טעינה אחיד: שלד של עמוד */
export function LoadingState() {
  return (
    <div role="status" aria-label="טוען נתונים…" className="space-y-5">
      <div className="skeleton h-8 w-48" />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28" />)}
      </div>
      <div className="skeleton h-72" />
    </div>
  );
}
