import React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { NameValue } from "../../lib/calculations";
import { CHART_COLORS, TOOLTIP_STYLE, eurTick } from "./chartUtils";
import { EmptyState } from "../ui/States";

/** גרף דונאט גנרי — לפילוח לפי פלטפורמה / קטגוריה, עם מקרא שמציג סכום ואחוז */
export function DonutChart({
  data,
  colorOrder,
}: {
  data: NameValue[];
  /** סדר שמות קבוע לצבעים, כדי שפריט ישמור על צבעו כשהבחירה משתנה */
  colorOrder?: string[];
}) {
  const rows = data.filter((d) => d.value > 0);
  const total = rows.reduce((a, b) => a + b.value, 0);
  const pct = (v: number) => `${total ? ((v / total) * 100).toFixed(1) : 0}%`;
  const colorOf = (name: string, i: number) => {
    const at = colorOrder ? colorOrder.indexOf(name) : i;
    return CHART_COLORS[(at < 0 ? i : at) % CHART_COLORS.length];
  };
  if (rows.length === 0) return <EmptyState height={260} />;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-x-6 gap-y-4">
      <div className="relative w-[220px] max-w-full shrink-0">
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={rows}
              dataKey="value"
              nameKey="name"
              innerRadius={70}
              outerRadius={104}
              stroke="rgb(var(--surface))"
              strokeWidth={2}
            >
              {rows.map((r, i) => (
                <Cell key={i} fill={colorOf(r.name, i)} />
              ))}
            </Pie>
            <Tooltip
              formatter={(v: any, name: any) => [`${eurTick(Number(v))} (${pct(Number(v))})`, name]}
              contentStyle={TOOLTIP_STYLE}
              itemStyle={{ color: "inherit" }}
              wrapperStyle={{ zIndex: 10 }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-slate-400">סה״כ</span>
          <span className="num text-lg font-semibold text-slate-800">{eurTick(total)}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 text-sm divide-y divide-line" data-chrome>
        {rows.map((r, i) => (
          <li key={r.name} className="flex items-center gap-2.5 py-1.5">
            <span className="w-2.5 h-2.5 shrink-0 rounded-sm" style={{ background: colorOf(r.name, i) }} />
            <span className="min-w-0 truncate text-slate-600" title={r.name}>{r.name}</span>
            <span className="num ms-auto shrink-0 text-slate-800">{eurTick(r.value)}</span>
            <span className="num w-12 shrink-0 text-left text-slate-400">{pct(r.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
