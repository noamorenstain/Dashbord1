// צבעים ופורמטים משותפים לגרפים. הערכים מוגדרים ב-index.css, לתצוגה בהירה וכהה.
export const CHART_COLORS = Array.from({ length: 12 }, (_, i) => `var(--chart-${i + 1})`);

/** צבעים קבועים לפי משמעות: הכנסות, הוצאות, רווח */
export const SERIES = {
  revenue: "var(--chart-revenue)",
  expenses: "var(--chart-expense)",
  profit: "var(--chart-profit)",
  previous: "var(--chart-previous)",
  loss: "rgb(var(--rose-500))",
  gain: "var(--chart-revenue)",
};

export const GRID = { stroke: "var(--chart-grid)", vertical: false };
export const AXIS_TICK = { fontSize: 12, fill: "var(--chart-axis)" };
export const AXIS_LINE = { stroke: "var(--chart-grid)" };
export const LEGEND_STYLE = { fontSize: 13 };
export const HOVER_FILL = { fill: "rgb(var(--slate-400) / 0.1)" };
export const TOOLTIP_STYLE = {
  direction: "rtl" as const,
  borderRadius: 8,
  border: "1px solid rgb(var(--line))",
  backgroundColor: "rgb(var(--surface))",
  color: "rgb(var(--slate-800))",
  boxShadow: "0 8px 24px -8px rgb(var(--shadow) / 0.3)",
  fontSize: 13,
};

export const eurTick = (n: number) => `€${Math.round(n).toLocaleString("he-IL")}`;
