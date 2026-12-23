import React from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MonthlyPoint } from "../../lib/calculations";
import { monthLabel } from "../../lib/format";
import { AXIS_LINE, AXIS_TICK, GRID, HOVER_FILL, LEGEND_STYLE, SERIES, TOOLTIP_STYLE, eurTick } from "./chartUtils";
import { EmptyState } from "../ui/States";

/** הכנסות מול הוצאות לפי חודש + קו רווח */
export function RevenueVsExpensesChart({ data }: { data: MonthlyPoint[] }) {
  const rows = data.map((p) => ({ ...p, label: monthLabel(p.month) }));
  if (rows.length === 0) return <EmptyState height={300} />;
  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={rows} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={AXIS_LINE} />
        <YAxis tickFormatter={eurTick} tick={AXIS_TICK} tickLine={false} axisLine={false} width={70} />
        <Tooltip
          cursor={HOVER_FILL}
          formatter={(v: any) => `€${Math.round(Number(v)).toLocaleString("he-IL")}`}
          contentStyle={TOOLTIP_STYLE}
          itemStyle={{ color: "inherit" }}
        />
        <Legend wrapperStyle={LEGEND_STYLE} />
        <Bar dataKey="revenue" name="הכנסות" fill={SERIES.revenue} radius={[4, 4, 0, 0]} barSize={18} />
        <Bar dataKey="expenses" name="הוצאות" fill={SERIES.expenses} radius={[4, 4, 0, 0]} barSize={18} />
        <Line dataKey="profit" name="רווח נקי" stroke={SERIES.profit} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: "rgb(var(--surface))", fill: SERIES.profit }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
