import React from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AXIS_LINE, AXIS_TICK, GRID, LEGEND_STYLE, SERIES, TOOLTIP_STYLE } from "./chartUtils";

export interface OverlayPoint {
  dayIndex: number;
  current: number;
  previous: number;
}

/**
 * גרף חופף לאורך ציר-זמן משותף (יום 1, יום 2, ...) — משווה תקופה נוכחית
 * מול קודמת, גם אם הן חודשים/שבועות שונים לגמרי בלוח השנה.
 */
export function ComparisonOverlayChart({
  data,
  currentLabel,
  previousLabel,
  formatValue,
}: {
  data: OverlayPoint[];
  currentLabel: string;
  previousLabel: string;
  formatValue: (n: number) => string;
}) {
  const rows = data.map((p) => ({ ...p, x: `יום ${p.dayIndex}` }));
  const tickInterval = rows.length > 20 ? Math.ceil(rows.length / 15) : 0;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={rows} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="x" tick={AXIS_TICK} tickLine={false} axisLine={AXIS_LINE} interval={tickInterval} />
        <YAxis tickFormatter={formatValue} tick={AXIS_TICK} tickLine={false} axisLine={false} width={70} />
        <Tooltip
          formatter={(v: any) => formatValue(Number(v))}
          contentStyle={TOOLTIP_STYLE}
          itemStyle={{ color: "inherit" }}
        />
        <Legend wrapperStyle={LEGEND_STYLE} />
        <Line dataKey="current" name={currentLabel} stroke={SERIES.profit} strokeWidth={2} dot={false} />
        <Line dataKey="previous" name={previousLabel} stroke={SERIES.previous} strokeWidth={2} strokeDasharray="4 4" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
