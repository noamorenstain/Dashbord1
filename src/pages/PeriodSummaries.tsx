// =============================================================
//  סיכומי תקופות — ניתוח של תקופה אחת, לנכס בודד או לכל הנכסים.
//  כל החישובים ב-lib/periodSummaries.ts, בכללים ששייכים לעמוד זה בלבד.
// =============================================================

import React, { useMemo, useState } from "react";
import {
  Wallet, Receipt, TrendingUp, TrendingDown, Percent, PackageOpen, Clock,
  BedDouble, CalendarCheck, Moon, DoorOpen, Coins, Gauge, CalendarDays, Users,
  ChevronLeft, ChevronRight, Info, ChevronDown,
} from "lucide-react";
import { useData } from "../data/DataContext";
import { useFilters } from "../context/FilterContext";
import {
  BucketRow, Granularity, PeriodMode, PeriodSelection, PeriodSummary, PropertyPeriodRow,
  bucketRows, chartGranularity, dataBounds, dayFromInput, dayFromYMD, dayMonthKey, dayToISO,
  resolvePeriod, summarizeByProperty, summarizePeriod, tableGranularity, todayDay,
} from "../lib/periodSummaries";
import { fmtEUR, fmtEUR2, fmtNum, monthLabel } from "../lib/format";
import { Card } from "../components/ui/Card";
import { KpiCard, Tone } from "../components/ui/KpiCard";
import { DataTable, Column } from "../components/ui/DataTable";
import { DateField, Option, Select } from "../components/ui/Select";
import { EmptyState, ErrorState } from "../components/ui/States";
import { Modal } from "../components/ui/Modal";
import { DonutChart } from "../components/charts/DonutChart";
import { CategoryBars, OccupancyByDay, ProfitByPeriod, RevenueExpensesByPeriod } from "../components/periodSummaries/PeriodCharts";
import { KPI_TITLE, KpiDetail, KpiKey, kpiValue } from "../components/periodSummaries/KpiDetail";
import {
  EXPENSE_METHOD, NO_VALUE, REVENUE_METHOD, bucketLabel, dayName, fmtDay, fmtNights, noticeText, orDash, pctOrDash,
  rangeNumeric, rangeTitle,
} from "../components/periodSummaries/labels";

const MODES: { value: PeriodMode; label: string }[] = [
  { value: "currentWeek", label: "שבוע נוכחי" },
  { value: "previousWeek", label: "שבוע קודם" },
  { value: "currentMonth", label: "חודש נוכחי" },
  { value: "previousMonth", label: "חודש קודם" },
  { value: "week", label: "שבוע מסוים" },
  { value: "month", label: "חודש מסוים" },
  { value: "quarter", label: "רבעון" },
  { value: "year", label: "שנה" },
  { value: "custom", label: "טווח מותאם אישית" },
];
const QUARTERS = ["ינואר עד מרץ", "אפריל עד יוני", "יולי עד ספטמבר", "אוקטובר עד דצמבר"];
const pad2 = (n: number) => String(n).padStart(2, "0");

/** בחירה אחת מתוך כמה אפשרויות, כשורת כפתורים */
function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-full sm:w-fit">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-9 px-3 rounded-md text-sm whitespace-nowrap transition-colors ${
            value === o.value ? "bg-accent text-white font-medium" : "text-slate-600 hover:bg-surface hover:text-slate-800"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PeriodSummariesPage() {
  const { data } = useData();
  const { filters, setFilter } = useFilters();
  const today = useMemo(() => todayDay(), []);
  const [thisYear, thisMonth] = dayMonthKey(today).split("-").map(Number);

  const [sel, setSel] = useState<PeriodSelection>(() => ({
    mode: "currentMonth",
    weekDay: today - 7,
    month: dayMonthKey(today),
    year: thisYear,
    quarter: (Math.floor((thisMonth - 1) / 3) + 1) as 1 | 2 | 3 | 4,
    customStart: dayFromYMD(thisYear, thisMonth, 1),
    customEnd: today,
  }));
  const patch = (p: Partial<PeriodSelection>) => setSel((s) => ({ ...s, ...p }));
  const [openKpi, setOpenKpi] = useState<KpiKey | null>(null);
  const [dailyTable, setDailyTable] = useState(false);

  // הנכס הנבחר משותף לכל העמודים. נכס שאינו קיים בקובץ הנוכחי = כל הנכסים
  const propertyId = data.properties.some((p) => p.propertyId === filters.propertyId) ? filters.propertyId : "all";
  const nameById = useMemo(() => new Map(data.properties.map((p) => [p.propertyId, p.propertyName || p.propertyId])), [data.properties]);
  const names = (id: string) => nameById.get(id) ?? id;
  const propertyLabel = propertyId === "all" ? "כל הנכסים" : names(propertyId);

  const period = useMemo(() => resolvePeriod(sel, today), [sel, today]);
  const summary = useMemo(() => (period ? summarizePeriod(data, propertyId, period) : null), [data, propertyId, period]);
  const byProperty = useMemo(
    () => (period && propertyId === "all" ? summarizeByProperty(data, period) : []),
    [data, propertyId, period]
  );
  const chartRows = useMemo(() => (summary ? bucketRows(summary, chartGranularity(summary.period)) : []), [summary]);
  const bounds = useMemo(() => dataBounds(data, today), [data, today]);
  const platformOrder = useMemo(
    () => [...new Set(data.occupation.map((o) => o.platform || "לא ידוע"))].sort(),
    [data.occupation]
  );

  // ---- אפשרויות הבוררים ----
  const propertyOptions: Option[] = [
    { value: "all", label: "כל הנכסים" },
    ...data.properties.map((p) => ({ value: p.propertyId, label: p.propertyName || p.propertyId })),
  ];
  const yearOptions: Option[] = [...new Set([...(bounds?.years ?? []), thisYear])]
    .sort((a, b) => b - a)
    .map((y) => ({ value: String(y), label: String(y) }));
  const [selYear, selMonth] = sel.month.split("-").map(Number);
  const monthsIn = (y: number) => (y === thisYear ? thisMonth : 12);
  const quartersIn = (y: number) => Math.ceil(monthsIn(y) / 3);

  const granularity: Granularity = summary ? (dailyTable ? "day" : tableGranularity(summary.period)) : "day";
  const tableRows = useMemo(() => (summary ? bucketRows(summary, granularity) : []), [summary, granularity]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="page-title">סיכומי תקופות</h2>
        <p className="page-subtitle">ביצועים של תקופה אחת, לנכס בודד או לכל הנכסים</p>
      </div>

      {/* בחירת נכס ותקופה */}
      <div className="panel px-4 py-4 space-y-4">
        <Segmented label="תקופה" value={sel.mode} options={MODES} onChange={(mode) => patch({ mode })} />
        <div className="flex flex-wrap items-end gap-3">
          <Select label="נכס" value={propertyId} options={propertyOptions} onChange={(v) => setFilter({ propertyId: v })} />

          {sel.mode === "week" && (
            <>
              <button type="button" className="btn !px-0 w-10" aria-label="השבוע הקודם" onClick={() => patch({ weekDay: sel.weekDay - 7 })}>
                <ChevronRight size={18} />
              </button>
              <DateField
                label="תאריך בתוך השבוע"
                value={dayToISO(sel.weekDay)}
                max={dayToISO(today)}
                onChange={(v) => {
                  const d = dayFromInput(v);
                  if (d !== null) patch({ weekDay: Math.min(d, today) });
                }}
              />
              <button
                type="button"
                className="btn !px-0 w-10 disabled:opacity-40"
                aria-label="השבוע הבא"
                disabled={!period || period.nominalEnd >= today}
                onClick={() => patch({ weekDay: Math.min(sel.weekDay + 7, today) })}
              >
                <ChevronLeft size={18} />
              </button>
            </>
          )}
          {sel.mode === "month" && (
            <>
              <Select
                label="שנה"
                value={String(selYear)}
                options={yearOptions}
                onChange={(v) => patch({ month: `${v}-${pad2(Math.min(selMonth, monthsIn(Number(v))))}` })}
              />
              <Select
                label="חודש"
                value={String(selMonth)}
                options={Array.from({ length: monthsIn(selYear) }, (_, i) => ({ value: String(i + 1), label: monthLabel(`${selYear}-${pad2(i + 1)}`).split(" ")[0] }))}
                onChange={(v) => patch({ month: `${selYear}-${pad2(Number(v))}` })}
              />
            </>
          )}
          {(sel.mode === "quarter" || sel.mode === "year") && (
            <Select
              label="שנה"
              value={String(sel.year)}
              options={yearOptions}
              onChange={(v) => patch({ year: Number(v), quarter: Math.min(sel.quarter, quartersIn(Number(v))) as 1 | 2 | 3 | 4 })}
            />
          )}
          {sel.mode === "quarter" && (
            <Select
              label="רבעון"
              value={String(sel.quarter)}
              options={QUARTERS.slice(0, quartersIn(sel.year)).map((q, i) => ({ value: String(i + 1), label: `רבעון ${i + 1}: ${q}` }))}
              onChange={(v) => patch({ quarter: Number(v) as 1 | 2 | 3 | 4 })}
            />
          )}
          {sel.mode === "custom" && (
            <>
              <DateField
                label="מתאריך"
                value={sel.customStart === null ? "" : dayToISO(sel.customStart)}
                max={dayToISO(today)}
                onChange={(v) => patch({ customStart: dayFromInput(v) })}
              />
              <DateField
                label="עד תאריך"
                value={sel.customEnd === null ? "" : dayToISO(sel.customEnd)}
                max={dayToISO(today)}
                onChange={(v) => patch({ customEnd: dayFromInput(v) })}
              />
            </>
          )}
        </div>
      </div>

      {!period || !summary ? (
        <ErrorState title="טווח התאריכים אינו תקין" detail="יש לבחור תאריך התחלה שאינו מאוחר מתאריך הסיום ואינו עתידי." />
      ) : (
        <>
          {/* התקופה והנכס המוצגים בפועל */}
          <div aria-live="polite">
            <p className="font-display font-bold text-2xl sm:text-[2.125rem] leading-tight text-slate-800">{rangeTitle(period)}</p>
            <p className="mt-1.5 text-sm text-slate-600">
              <span className="font-semibold text-slate-800">{propertyLabel}</span>
              {", "}
              {period.days === 1 ? "יום אחד" : `${fmtNum(period.days)} ימים`}
              {period.partial && ". התקופה טרם הסתיימה, והנתונים הם עד היום."}
            </p>
          </div>

          {!summary.hasData ? (
            <Card>
              <EmptyState
                title={`אין נתונים עבור ${propertyLabel} בתקופה שנבחרה`}
                detail={bounds ? `הנתונים בקובץ הם מ-${fmtDay(bounds.first)} ועד ${fmtDay(bounds.last)}.` : undefined}
              />
            </Card>
          ) : (
            <Results
              s={summary}
              chartRows={chartRows}
              tableRows={tableRows}
              granularity={granularity}
              canSwitchTable={tableGranularity(period) === "month"}
              onTableSwitch={setDailyTable}
              byProperty={byProperty}
              platformOrder={platformOrder}
              onOpen={setOpenKpi}
            />
          )}

          {openKpi && (
            <Modal
              title={`${KPI_TITLE[openKpi]}: ${kpiValue(openKpi, summary)}`}
              subtitle={`${propertyLabel}, ${rangeNumeric(period)}`}
              onClose={() => setOpenKpi(null)}
            >
              <KpiDetail kpi={openKpi} s={summary} rows={chartRows} names={names} platformOrder={platformOrder} />
            </Modal>
          )}
        </>
      )}
    </div>
  );
}

function Results({
  s, chartRows, tableRows, granularity, canSwitchTable, onTableSwitch, byProperty, platformOrder, onOpen,
}: {
  s: PeriodSummary;
  chartRows: BucketRow[];
  tableRows: BucketRow[];
  granularity: Granularity;
  canSwitchTable: boolean;
  onTableSwitch: (daily: boolean) => void;
  byProperty: PropertyPeriodRow[];
  platformOrder: string[];
  onOpen: (k: KpiKey) => void;
}) {
  // 0 אינו רווח ואינו הפסד, ולכן נשאר בצבע ניטרלי
  const signed = (n: number | null) => (!n ? undefined : n > 0 ? "text-emerald-600" : "text-rose-600");
  const money = (n: number) => <span className={`font-medium ${signed(n) ?? ""}`}>{fmtEUR2(n)}</span>;
  const card = (k: KpiKey, value: string, icon: React.ReactNode, tone: Tone, hint?: string, valueClassName?: string) => (
    <KpiCard label={KPI_TITLE[k]} value={value} icon={icon} tone={tone} hint={hint} valueClassName={valueClassName} onClick={() => onOpen(k)} />
  );

  const hasOutside = tableRows.some((r) => r.kind === "outside");
  const cols: Column<BucketRow>[] = [
    { key: "date", header: granularity === "month" ? "חודש" : "תאריך", render: (r) => bucketLabel(r), footer: "סה״כ" },
    ...(granularity === "day"
      ? [{ key: "dow", header: "יום", render: (r: BucketRow) => (r.kind === "day" && r.start !== null ? dayName(r.start) : NO_VALUE) }]
      : []),
    { key: "revenue", header: "הכנסות", render: (r) => fmtEUR2(r.revenue), footer: fmtEUR2(s.revenue) },
    { key: "paid", header: "הוצאות ששולמו", render: (r) => fmtEUR2(r.paidExpenses), footer: fmtEUR2(s.paidExpenses) },
    { key: "commissions", header: "עמלות פלטפורמה", render: (r) => fmtEUR2(r.commissions), footer: fmtEUR2(s.commissions) },
    { key: "profit", header: "רווח / הפסד", render: (r) => money(r.profit), footer: money(s.profit) },
    { key: "occupancy", header: "תפוסה", render: (r) => pctOrDash(r.occupancy), footer: pctOrDash(s.occupancy) },
    { key: "occupied", header: "לילות תפוסים", render: (r) => (r.kind === "outside" ? NO_VALUE : fmtNum(r.occupiedNights)), footer: fmtNum(s.occupiedNights) },
    { key: "active", header: "הזמנות פעילות", render: (r) => (r.kind === "outside" ? NO_VALUE : fmtNum(r.activeBookings)), footer: fmtNum(s.bookingsCount) },
  ];

  const propCols: Column<PropertyPeriodRow>[] = [
    { key: "name", header: "נכס", render: (r) => <span className="font-medium text-slate-800">{r.propertyName}</span>, footer: "כל הנכסים" },
    { key: "revenue", header: "הכנסות", render: (r) => fmtEUR2(r.summary.revenue), footer: fmtEUR2(s.revenue) },
    { key: "expenses", header: "הוצאות תפעוליות", render: (r) => fmtEUR2(r.summary.operatingExpenses), footer: fmtEUR2(s.operatingExpenses) },
    { key: "profit", header: "רווח / הפסד נקי", render: (r) => money(r.summary.profit), footer: money(s.profit) },
    { key: "margin", header: "שולי רווח", render: (r) => pctOrDash(r.summary.margin), footer: pctOrDash(s.margin) },
    { key: "occupancy", header: "תפוסה", render: (r) => pctOrDash(r.summary.occupancy), footer: pctOrDash(s.occupancy) },
    { key: "bookings", header: "הזמנות", render: (r) => fmtNum(r.summary.bookingsCount), footer: fmtNum(s.bookingsCount) },
    { key: "oneTime", header: "חד פעמיות ששולמו", render: (r) => fmtEUR2(r.summary.oneTimePaid), footer: fmtEUR2(s.oneTimePaid) },
  ];

  return (
    <>
      <section>
        <h3 className="section-title mb-3">ביצועים כספיים</h3>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {card("revenue", fmtEUR(s.revenue), <Wallet size={20} />, "positive")}
          {card("expenses", fmtEUR(s.operatingExpenses), <Receipt size={20} />, "negative")}
          {card("profit", fmtEUR(s.profit), s.profit >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />, s.profit >= 0 ? "positive" : "negative", undefined, signed(s.profit))}
          {card("margin", pctOrDash(s.margin), <Percent size={20} />, "default", undefined, signed(s.margin))}
          {card("oneTime", fmtEUR(s.oneTimePaid), <PackageOpen size={20} />, "default", "לא נכלל ברווח")}
          {card("outstanding", fmtEUR(s.outstanding), <Clock size={20} />, "amber", undefined, s.outstanding > 0 ? "text-amber-600" : undefined)}
        </div>
        <p className="mt-3 flex items-start gap-2 text-sm text-slate-500">
          <Info size={16} className="shrink-0 mt-0.5 text-brand-500" />
          <span>{EXPENSE_METHOD} {REVENUE_METHOD[s.period.method]}</span>
        </p>
      </section>

      <section>
        <h3 className="section-title mb-3">ביצועים תפעוליים</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {card("occupancy", pctOrDash(s.occupancy), <Gauge size={20} />, "brand")}
          {card("bookings", fmtNum(s.bookingsCount), <CalendarCheck size={20} />, "brand")}
          {card("occupied", fmtNum(s.occupiedNights), <Moon size={20} />, "brand", `מתוך ${fmtNum(s.capacity)}`)}
          {card("unoccupied", fmtNum(s.unoccupiedNights), <DoorOpen size={20} />, "brand", `מתוך ${fmtNum(s.capacity)}`)}
          {card("adr", orDash(s.adr, fmtEUR2), <Coins size={20} />, "brand")}
          {card("revpar", orDash(s.revpar, fmtEUR2), <BedDouble size={20} />, "brand")}
          {card("stay", orDash(s.avgStay, fmtNights), <CalendarDays size={20} />, "brand", "לילות")}
          {card("guests", fmtNum(s.guests), <Users size={20} />, "brand")}
        </div>
      </section>

      {s.notices.length > 0 && (
        <details className="group panel">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-amber-700">
            <Info size={16} />
            הערות על הנתונים ({s.notices.length})
            <ChevronDown size={16} className="ms-auto text-slate-400 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="space-y-2 px-4 pb-4 text-sm text-slate-600 list-disc ps-9">
            {s.notices.map((n) => <li key={n.id}>{noticeText(n, s.period.method)}</li>)}
          </ul>
        </details>
      )}

      <div className="grid xl:grid-cols-2 gap-4">
        <Card title="הכנסות מול הוצאות"><RevenueExpensesByPeriod rows={chartRows} /></Card>
        <Card title="רווח / הפסד לאורך התקופה"><ProfitByPeriod rows={chartRows} /></Card>
        <Card title="תפוסה לפי יום" className="xl:col-span-2"><OccupancyByDay daily={s.daily} /></Card>
        <Card title="הכנסות מהזמנות לפי פלטפורמה" subtitle="ברוטו">
          <DonutChart data={s.byPlatform.map((p) => ({ name: p.name, value: p.gross }))} colorOrder={platformOrder} />
        </Card>
        <Card title="הוצאות ששולמו לפי קטגוריה">
          <CategoryBars rows={s.byCategory} emptyText="אין תשלומים בתקופה" />
        </Card>
      </div>

      <Card
        title={granularity === "month" ? "ביצועים לפי חודש" : "ביצועים לפי יום"}
        action={
          canSwitchTable ? (
            <Segmented
              label="רזולוציית הטבלה"
              value={granularity === "day" ? "day" : "month"}
              options={[{ value: "month", label: "לפי חודש" }, { value: "day", label: "לפי יום" }]}
              onChange={(v) => onTableSwitch(v === "day")}
            />
          ) : undefined
        }
      >
        <DataTable columns={cols} rows={tableRows} maxHeight={560} />
        {s.period.method === "month" && granularity === "day" && (
          <p className="mt-3 text-sm text-slate-500">
            הכנסה ועמלה של הזמנה מוצגות ביום הכניסה.
            {hasOutside && " הזמנות ששייכות לתקופה לפי עמודת Month, אך הכניסה בהן הייתה בתאריך אחר, מוצגות בשורה ״כניסה מחוץ לתקופה״."}
          </p>
        )}
      </Card>

      {byProperty.length > 0 && (
        <Card title="סיכום לפי נכס">
          <DataTable columns={propCols} rows={byProperty} />
        </Card>
      )}
    </>
  );
}
