import React from "react";

/** כרטיס בסיסי עם כותרת אופציונלית */
export function Card({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel min-w-0 ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-end justify-between gap-3 px-4 sm:px-5 pt-4 pb-3">
          <div className="min-w-0">
            {title && <h3 className="section-title">{title}</h3>}
            {subtitle && <p className="text-slate-400 text-xs mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={`px-4 sm:px-5 pb-5 ${title || action ? "pt-1" : "pt-5"}`}>{children}</div>
    </section>
  );
}
