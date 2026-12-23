import React from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { BucketRow, DayRow, NamedAmount } from "../../lib/periodSummaries";
import { fmtEUR2, fmtPct } from "../../lib/format";
import {
  AXIS_LINE, AXIS_TICK, GRID, HOVER_FILL, LEGEND_STYLE, SERIES, TOOLTIP_STYLE, eurTick,
} from "../charts/chartUtils";
import { EmptyState } from "../ui/States";
import { bucketLabel, bucketTick, dayName, fmtDay } from "./labels";

const HEIGHT = 280;
const MARGIN = { top: 10, right: 8, left: 8, bottom: 0 };
const TOOLTIP = { contentStyle: TOOLTIP_STYLE, itemStyle: { color: "inherit" } };

/** ציר זמן משותף: המפתח ייחודי, והתווית נגזרת ממנו */
function useAxis(rows: { key: string }[], tick: (i: number) => string, full: (i: number) => string) {
  const index = new Map(rows.map((r, i) => [r.key, i]));
  const by = (f: (i: number) => string) => (k: any) => {
    const i = index.get(String(k));
    return i === undefined ? "" : f(i);
  };
  return { tick: by(tick), full: by(full) };
}

export function RevenueExpensesByPeriod({ rows }: { rows: BucketRow[] }) {
  const axis = useAxis(rows, (i) => bucketTick(rows[i]), (i) => bucketLabel(rows[i]));
  if (!rows.some((r) => r.revenue || r.operatingExpenses)) return <EmptyState height={HEIGHT} />;
  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      <BarChart data={rows} margin={MARGIN} barGap={2}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="key" tickFormatter={axis.tick} tick={AXIS_TICK} tickLine={false} axisLine={AXIS_LINE} minTickGap={12} />
        <YAxis tickFormatter={eurTick} tick={AXIS_TICK} tickLine={false} axisLine={false} width={70} />
        <Tooltip {...TOOLTIP} cursor={HOVER_FILL} labelFormatter={axis.full} formatter={(v: any) => fmtEUR2(Number(v))} />
        <Legend wrapperStyle={LEGEND_STYLE} />
        <Bar dataKey="revenue" name="הכנסות" fill={SERIES.revenue} radius={[4, 4, 0, 0]} maxBarSize={24} />
        <Bar dataKey="operatingExpenses" name="הוצאות תפעוליות" fill={SERIES.expenses} radius={[4, 4, 0, 0]} maxBarSize={24} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProfitByPeriod({ rows }: { rows: BucketRow[] }) {
  const axis = useAxis(rows, (i) => bucketTick(rows[i]), (i) => bucketLabel(rows[i]));
  if (!rows.some((r) => r.profit)) return <EmptyState height={HEIGHT} />;
  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      <BarChart data={rows} margin={MARGIN}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="key" tickFormatter={axis.tick} tick={AXIS_TICK} tickLine={false} axisLine={AXIS_LINE} minTickGap={12} />
        <YAxis tickFormatter={eurTick} tick={AXIS_TICK} tickLine={false} axisLine={false} width={70} />
        <Tooltip {...TOOLTIP} cursor={HOVER_FILL} labelFormatter={axis.full} formatter={(v: any) => fmtEUR2(Number(v))} />
        <ReferenceLine y={0} stroke="var(--chart-axis)" />
        <Bar dataKey="profit" name="רווח / הפסד" fill={SERIES.gain} radius={[4, 4, 0, 0]} maxBarSize={24}>
          {rows.map((r) => (
            <Cell key={r.key} fill={r.profit >= 0 ? SERIES.gain : SERIES.loss} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function OccupancyByDay({ daily }: { daily: DayRow[] }) {
  const rows = daily.map((d) => ({ key: String(d.day), rate: d.occupancy ?? 0 }));
  const label = (i: number) => `יום ${dayName(daily[i].day)}, ${fmtDay(daily[i].day)}`;
  const axis = useAxis(rows, (i) => fmtDay(daily[i].day).slice(0, 5), label);
  if (!daily.some((d) => d.capacity > 0)) return <EmptyState title="אין חדרים זמינים בקובץ" height={HEIGHT} />;

  const top = Math.max(1, ...rows.map((r) => r.rate));
  const shared = [
    <CartesianGrid key="g" {...GRID} />,
    <XAxis key="x" dataKey="key" tickFormatter={axis.tick} tick={AXIS_TICK} tickLine={false} axisLine={AXIS_LINE} minTickGap={12} />,
    <YAxis key="y" domain={[0, top]} tickFormatter={(n: number) => fmtPct(n, 0)} tick={AXIS_TICK} tickLine={false} axisLine={false} width={48} />,
    <Tooltip key="t" {...TOOLTIP} cursor={HOVER_FILL} labelFormatter={axis.full} formatter={(v: any) => fmtPct(Number(v))} />,
  ];
  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      {rows.length <= 45 ? (
        <BarChart data={rows} margin={MARGIN}>
          {shared}
          <Bar dataKey="rate" name="אחוז תפוסה" fill={SERIES.profit} radius={[4, 4, 0, 0]} maxBarSize={24} />
        </BarChart>
      ) : (
        <AreaChart data={rows} margin={MARGIN}>
          {shared}
          <Area dataKey="rate" name="אחוז תפוסה" stroke={SERIES.profit} strokeWidth={2} fill={SERIES.profit} fillOpacity={0.12} />
        </AreaChart>
      )}
    </ResponsiveContainer>
  );
}

/** פסים אופקיים לפי קטגוריה, עם סכום ואחוז */
export function CategoryBars({ rows, emptyText }: { rows: NamedAmount[]; emptyText?: string }) {
  if (rows.length === 0) return <EmptyState title={emptyText} height={200} />;
  const total = rows.reduce((a, r) => a + r.value, 0);
  const max = Math.max(...rows.map((r) => r.value), 0);
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.name} className="text-sm">
          <div className="flex items-baseline gap-2 mb-1">
            <span className="min-w-0 truncate text-slate-600" title={r.name}>{r.name}</span>
            <span className="num ms-auto shrink-0 font-medium text-slate-800">{fmtEUR2(r.value)}</span>
            <span className="num w-12 shrink-0 text-left text-slate-400">{total > 0 ? fmtPct(r.value / total) : ""}</span>
          </div>
          <div className="h-2 rounded-full bg-brand-50">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${max > 0 ? Math.max(0, (r.value / max) * 100) : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
