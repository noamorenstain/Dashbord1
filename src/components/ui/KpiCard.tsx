import React from "react";
import { ChevronLeft } from "lucide-react";

export type Tone = "default" | "positive" | "negative" | "brand" | "amber";

const toneIcon: Record<Tone, string> = {
  default: "text-slate-400",
  positive: "text-emerald-600",
  negative: "text-rose-600",
  brand: "text-brand-500",
  amber: "text-amber-600",
};

/** כרטיס מדד (KPI) — מספר גדול, כותרת, אייקון, ושינוי אופציונלי. עם onClick הכרטיס כולו לחיץ */
export function KpiCard({
  label,
  value,
  icon,
  tone = "default",
  hint,
  delta,
  valueClassName = "text-slate-800",
  onClick,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  tone?: Tone;
  hint?: string;
  delta?: { value: string; positive: boolean } | null;
  valueClassName?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="text-slate-500 text-sm leading-snug">{label}</span>
        {icon && <span className={`shrink-0 ${toneIcon[tone]}`}>{icon}</span>}
      </span>
      <span className={`num block text-right text-xl sm:text-[1.625rem] leading-tight font-semibold mt-2 truncate ${valueClassName}`} title={value}>
        {value}
      </span>
      {delta && (
        <span className={`block text-xs mt-1.5 font-medium ${delta.positive ? "text-emerald-600" : "text-rose-600"}`}>
          {delta.positive ? "▲" : "▼"} {delta.value}
        </span>
      )}
      {(hint || onClick) && (
        <span className="mt-auto pt-2 flex items-center justify-between gap-2 text-xs text-slate-400">
          <span className="truncate">{hint}</span>
          {onClick && (
            <span className="shrink-0 inline-flex items-center gap-0.5 text-brand-600 font-medium">
              פירוט
              <ChevronLeft size={14} className="transition-transform group-hover:-translate-x-0.5" />
            </span>
          )}
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-haspopup="dialog"
        className="panel group min-w-0 p-4 flex flex-col text-right transition-colors hover:border-brand-400"
      >
        {body}
      </button>
    );
  }
  return <div className="panel min-w-0 p-4 flex flex-col">{body}</div>;
}
