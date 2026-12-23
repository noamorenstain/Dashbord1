import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PropertySummary } from "../../lib/calculations";
import { AXIS_LINE, AXIS_TICK, GRID, HOVER_FILL, SERIES, TOOLTIP_STYLE, eurTick } from "./chartUtils";
import { EmptyState } from "../ui/States";

/** רווח/הפסד נקי לפי נכס (ירוק=רווח, אדום=הפסד) */
export function ProfitByPropertyChart({ data }: { data: PropertySummary[] }) {
  const rows = data.map((p) => ({ name: p.propertyName, profit: Math.round(p.netProfit) }));
  if (rows.length === 0) return <EmptyState height={300} />;
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={rows} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="name" tick={AXIS_TICK} tickLine={false} axisLine={AXIS_LINE} />
        <YAxis tickFormatter={eurTick} tick={AXIS_TICK} tickLine={false} axisLine={false} width={70} />
        <Tooltip
          cursor={HOVER_FILL}
          formatter={(v: any) => `€${Math.round(Number(v)).toLocaleString("he-IL")}`}
          contentStyle={TOOLTIP_STYLE}
          itemStyle={{ color: "inherit" }}
        />
        <Bar dataKey="profit" name="רווח נקי" radius={[4, 4, 0, 0]} maxBarSize={32}>
          {rows.map((r, i) => (
            <Cell key={i} fill={r.profit >= 0 ? SERIES.gain : SERIES.loss} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
