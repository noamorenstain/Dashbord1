import React from "react";
import { EmptyState } from "./States";

export interface Column<T> {
  key: string;
  header: string;
  /** רינדור תא. אם לא מסופק — מציג את הערך לפי key */
  render?: (row: T) => React.ReactNode;
  align?: "right" | "left" | "center";
  className?: string;
  /** תא בשורת הסיכום */
  footer?: React.ReactNode;
}

// מיפוי ליישור — מחרוזות מלאות כדי ש-Tailwind לא יסיר אותן ב-build
const alignClass: Record<"right" | "left" | "center", string> = {
  right: "text-right",
  left: "text-left",
  center: "text-center",
};

/** טבלת נתונים גנרית, RTL, עם פס גלילה אופקי במידת הצורך */
export function DataTable<T>({
  columns,
  rows,
  emptyText = "אין נתונים להצגה",
  maxHeight,
}: {
  columns: Column<T>[];
  rows: T[];
  emptyText?: string;
  maxHeight?: number;
}) {
  const hasFooter = rows.length > 0 && columns.some((c) => c.footer !== undefined);
  return (
    <div className="overflow-auto rounded-lg border border-line" style={maxHeight ? { maxHeight } : undefined}>
      <table className="w-full text-sm border-separate border-spacing-0">
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={`sticky top-0 z-10 bg-slate-100 border-b border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap ${alignClass[c.align ?? "right"]}`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                <EmptyState title={emptyText} />
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={i} className="group">
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={`num px-3 py-2.5 text-slate-700 whitespace-nowrap border-line group-hover:bg-slate-50 transition-colors ${i > 0 ? "border-t" : ""} ${alignClass[c.align ?? "right"]} ${c.className ?? ""}`}
                  >
                    {c.render ? c.render(row) : (row as any)[c.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
        {hasFooter && (
          <tfoot>
            <tr>
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={`num sticky bottom-0 bg-slate-100 border-t border-slate-300 px-3 py-2.5 font-semibold text-slate-800 whitespace-nowrap ${alignClass[c.align ?? "right"]}`}
                >
                  {c.footer}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
