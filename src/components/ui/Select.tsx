import React from "react";
import { ChevronDown } from "lucide-react";

export interface Option {
  value: string;
  label: string;
}

/** תיבת בחירה (dropdown) עם תווית, RTL */
export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-xs min-w-[8rem] grow sm:grow-0">
      <span className="text-slate-500">{label}</span>
      <span className="relative block">
        <select value={value} onChange={(e) => onChange(e.target.value)} className="field w-full">
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute left-2.5 top-3 text-slate-400" />
      </span>
    </label>
  );
}

/** שדה תאריך עם תווית, באותו עיצוב כמו Select */
export function DateField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-xs grow sm:grow-0">
      <span className="text-slate-500">{label}</span>
      <input type="date" value={value} min={min} max={max} onChange={(e) => onChange(e.target.value)} className="field w-full" />
    </label>
  );
}
