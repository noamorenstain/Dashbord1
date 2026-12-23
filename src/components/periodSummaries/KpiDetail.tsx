// =============================================================
//  תוכן חלונות הפירוט של "סיכומי תקופות". כל חלון מציג את הערך,
//  איך חושב, ואת רשומות המקור שמרכיבות אותו. אין כאן חישובים
//  עסקיים: כל הסכומים מגיעים מ-lib/periodSummaries.ts.
// =============================================================

import React from "react";
import {
  BucketRow, DayRow, PeriodBooking, PeriodExpense, PeriodExtra, PeriodSummary, PlatformRow, invoiceDay,
} from "../../lib/periodSummaries";
import { fmtEUR2, fmtNum, fmtPct } from "../../lib/format";
import { DataTable, Column } from "../ui/DataTable";
import { Badge, PaymentBadge } from "../ui/StatusBadge";
import { DonutChart } from "../charts/DonutChart";
import { CategoryBars, OccupancyByDay, ProfitByPeriod, RevenueExpensesByPeriod } from "./PeriodCharts";
import {
  EXPENSE_METHOD, NO_VALUE, REVENUE_METHOD, ROOMS_LIMIT, dayName, fmtDay, fmtNights, orDash, pctOrDash,
} from "./labels";

export type KpiKey =
  | "revenue" | "expenses" | "profit" | "margin" | "oneTime" | "outstanding"
  | "occupancy" | "bookings" | "occupied" | "unoccupied" | "adr" | "revpar" | "stay" | "guests";

export const KPI_TITLE: Record<KpiKey, string> = {
  revenue: "הכנסות",
  expenses: "הוצאות תפעוליות",
  profit: "רווח / הפסד נקי",
  margin: "שולי רווח",
  oneTime: "הוצאות חד פעמיות",
  outstanding: "יתרת הוצאות לתשלום",
  occupancy: "אחוז תפוסה",
  bookings: "מספר הזמנות",
  occupied: "לילות תפוסים",
  unoccupied: "לילות פנויים",
  adr: "ADR — מחיר ממוצע ללילה",
  revpar: "RevPAR — הכנסה לחדר זמין",
  stay: "משך שהייה ממוצע",
  guests: "מספר אורחים",
};

const TABLE_HEIGHT = 380;

// ----------------------- אבני בניין -----------------------

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="section-title mb-3">
        {title}
        {count !== undefined && <span className="font-normal text-slate-400"> ({fmtNum(count)})</span>}
      </h3>
      {children}
    </section>
  );
}

function Method({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-brand-50 px-4 py-3 text-sm leading-relaxed text-slate-700">{children}</p>;
}

interface Line {
  label: string;
  value: string;
  sign?: "+" | "−" | "÷" | "=";
  total?: boolean;
  tone?: "good" | "bad";
}

/** פירוק החישוב שורה אחר שורה */
function Breakdown({ lines }: { lines: Line[] }) {
  return (
    <dl className="rounded-lg border border-line overflow-hidden text-sm">
      {lines.map((l, i) => (
        <div
          key={i}
          className={`flex items-center gap-3 px-4 py-2.5 ${i > 0 ? "border-t border-line" : ""} ${l.total ? "bg-slate-100 font-semibold" : ""}`}
        >
          <span className="w-3 shrink-0 text-center text-slate-400" aria-hidden="true">{l.sign}</span>
          <dt className={l.total ? "text-slate-800" : "text-slate-600"}>{l.label}</dt>
          <dd className={`num ms-auto ${l.tone === "good" ? "text-emerald-600" : l.tone === "bad" ? "text-rose-600" : "text-slate-800"}`}>{l.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const profitTone = (n: number): "good" | "bad" => (n >= 0 ? "good" : "bad");

// ----------------------- טבלאות רשומות מקור -----------------------

type Names = (propertyId: string) => string;
const total = <T,>(rows: T[], f: (r: T) => number) => rows.reduce((a, r) => a + f(r), 0);

function BookingsTable({ rows, names, money = true }: { rows: PeriodBooking[]; names: Names; money?: boolean }) {
  const sorted = [...rows].sort((a, b) => (a.checkIn ?? 0) - (b.checkIn ?? 0));
  const cols: Column<PeriodBooking>[] = [
    { key: "property", header: "נכס", render: (b) => names(b.source.propertyId), footer: "סה״כ" },
    { key: "room", header: "חדר", render: (b) => b.source.roomNumber || NO_VALUE },
    { key: "guest", header: "אורח", render: (b) => b.source.guestName || NO_VALUE },
    { key: "status", header: "סטטוס", render: (b) => <Badge text={b.source.status || NO_VALUE} /> },
    { key: "in", header: "כניסה", render: (b) => fmtDay(b.checkIn) },
    { key: "out", header: "יציאה", render: (b) => fmtDay(b.checkOut) },
    { key: "nights", header: "לילות בהזמנה", render: (b) => orDash(b.totalNights, fmtNum), footer: fmtNum(total(rows, (b) => b.totalNights ?? 0)) },
    { key: "inPeriod", header: "לילות בתקופה", render: (b) => fmtNum(b.nightsInPeriod), footer: fmtNum(total(rows, (b) => b.nightsInPeriod)) },
    { key: "guests", header: "אורחים", render: (b) => fmtNum(b.source.numberOfGuests), footer: fmtNum(total(rows, (b) => b.source.numberOfGuests)) },
    { key: "platform", header: "פלטפורמה", render: (b) => b.source.platform || NO_VALUE },
  ];
  if (money) {
    cols.push(
      { key: "gross0", header: "ברוטו מקורי", render: (b) => fmtEUR2(b.source.totalPrice), footer: fmtEUR2(total(rows, (b) => b.source.totalPrice)) },
      { key: "gross", header: "ברוטו לתקופה", className: "font-medium", render: (b) => fmtEUR2(b.gross), footer: fmtEUR2(total(rows, (b) => b.gross)) },
      { key: "net", header: "נטו לתקופה", render: (b) => fmtEUR2(b.net), footer: fmtEUR2(total(rows, (b) => b.net)) },
      { key: "comm0", header: "עמלה מקורית", render: (b) => fmtEUR2(b.source.commission), footer: fmtEUR2(total(rows, (b) => b.source.commission)) },
      { key: "comm", header: "עמלה לתקופה", render: (b) => fmtEUR2(b.commission), footer: fmtEUR2(total(rows, (b) => b.commission)) }
    );
  } else {
    cols.push({
      key: "eligible", header: "נספר בתפוסה",
      render: (b) => (b.roomEligible ? "כן" : <Badge text={b.source.roomNumber ? "חדר לא זמין" : "ללא מספר חדר"} tone="amber" />),
      footer: fmtNum(total(rows, (b) => (b.roomEligible ? b.nightsInPeriod : 0))),
    });
  }
  return <DataTable columns={cols} rows={sorted} maxHeight={TABLE_HEIGHT} emptyText="אין הזמנות בתקופה" />;
}

function ExpensesTable({ rows, names }: { rows: PeriodExpense[]; names: Names }) {
  const sorted = [...rows].sort((a, b) => a.day - b.day);
  const sum = (f: (e: PeriodExpense["source"]) => number) => fmtEUR2(total(rows, (r) => f(r.source)));
  const cols: Column<PeriodExpense>[] = [
    { key: "property", header: "נכס", render: (e) => names(e.source.propertyId), footer: "סה״כ" },
    { key: "type", header: "קטגוריה", render: (e) => e.source.expensesType || "ללא קטגוריה" },
    { key: "pay", header: "תאריך תשלום", render: (e) => fmtDay(e.day) },
    { key: "invoice", header: "תאריך חשבונית", render: (e) => fmtDay(invoiceDay(e.source)) },
    { key: "full", header: "סכום מלא", render: (e) => fmtEUR2(e.source.fullAmount), footer: sum((e) => e.fullAmount) },
    { key: "paid", header: "שולם", className: "font-medium", render: (e) => fmtEUR2(e.source.paidAmount), footer: sum((e) => e.paidAmount) },
    {
      key: "left", header: "נותר לתשלום", footer: sum((e) => e.leftAmount),
      render: (e) => <span className={e.source.leftAmount > 0 ? "text-amber-600 font-medium" : ""}>{fmtEUR2(e.source.leftAmount)}</span>,
    },
    { key: "status", header: "סטטוס", render: (e) => <PaymentBadge status={e.source.status} /> },
    { key: "by", header: "אמצעי תשלום", render: (e) => e.source.paidBy || NO_VALUE },
    { key: "notes", header: "הערות", render: (e) => e.source.notes || NO_VALUE },
  ];
  return <DataTable columns={cols} rows={sorted} maxHeight={TABLE_HEIGHT} emptyText="אין תשלומים בתקופה" />;
}

function ExtrasTable({ rows, names }: { rows: PeriodExtra[]; names: Names }) {
  const cols: Column<PeriodExtra>[] = [
    { key: "property", header: "נכס", render: (e) => names(e.source.propertyId), footer: "סה״כ" },
    { key: "date", header: "תאריך", render: (e) => fmtDay(e.day) },
    { key: "type", header: "סוג הכנסה", render: (e) => e.source.incomeType || NO_VALUE },
    { key: "by", header: "אמצעי תשלום", render: (e) => e.source.paidBy || NO_VALUE },
    { key: "amount", header: "סכום", className: "font-medium", render: (e) => fmtEUR2(e.source.amount), footer: fmtEUR2(total(rows, (e) => e.source.amount)) },
  ];
  return <DataTable columns={cols} rows={[...rows].sort((a, b) => a.day - b.day)} maxHeight={TABLE_HEIGHT} emptyText="אין הכנסות נוספות בתקופה" />;
}

function PlatformsTable({ rows }: { rows: PlatformRow[] }) {
  const cols: Column<PlatformRow>[] = [
    { key: "name", header: "פלטפורמה", footer: "סה״כ" },
    { key: "count", header: "הזמנות", render: (r) => fmtNum(r.count), footer: fmtNum(total(rows, (r) => r.count)) },
    { key: "gross", header: "ברוטו", render: (r) => fmtEUR2(r.gross), footer: fmtEUR2(total(rows, (r) => r.gross)) },
    { key: "commission", header: "עמלה", render: (r) => fmtEUR2(r.commission), footer: fmtEUR2(total(rows, (r) => r.commission)) },
    { key: "net", header: "נטו", render: (r) => fmtEUR2(r.net), footer: fmtEUR2(total(rows, (r) => r.net)) },
  ];
  return <DataTable columns={cols} rows={rows} emptyText="אין הזמנות בתקופה" />;
}

function DailyOccupancyTable({ s }: { s: PeriodSummary }) {
  const cols: Column<DayRow>[] = [
    { key: "date", header: "תאריך", render: (d) => fmtDay(d.day), footer: "כל התקופה" },
    { key: "dow", header: "יום", render: (d) => dayName(d.day) },
    { key: "cap", header: "חדרים זמינים", render: (d) => fmtNum(d.capacity), footer: fmtNum(s.capacity) },
    { key: "occ", header: "לילות תפוסים", render: (d) => fmtNum(d.occupiedNights), footer: fmtNum(s.occupiedNights) },
    { key: "free", header: "לילות פנויים", render: (d) => fmtNum(d.capacity - d.occupiedNights), footer: fmtNum(s.unoccupiedNights) },
    { key: "rate", header: "תפוסה", render: (d) => pctOrDash(d.occupancy), footer: pctOrDash(s.occupancy) },
    { key: "active", header: "הזמנות פעילות", render: (d) => fmtNum(d.activeBookings), footer: fmtNum(s.bookingsCount) },
  ];
  return <DataTable columns={cols} rows={s.daily} maxHeight={TABLE_HEIGHT} />;
}

// ----------------------- תוכן לכל מדד -----------------------

export function KpiDetail({
  kpi,
  s,
  rows,
  names,
  platformOrder,
}: {
  kpi: KpiKey;
  s: PeriodSummary;
  /** שורות הגרפים, באותה רזולוציה כמו בעמוד */
  rows: BucketRow[];
  names: Names;
  platformOrder: string[];
}) {
  const method = s.period.method;
  const netGap = s.netBookings - (s.grossBookings - s.commissions);
  const revenueLines: Line[] = [
    { label: "הזמנות, ברוטו", value: fmtEUR2(s.grossBookings) },
    { label: "הכנסות נוספות", value: fmtEUR2(s.extras), sign: "+" },
    { label: "סך ההכנסות", value: fmtEUR2(s.revenue), sign: "=", total: true },
  ];
  const profitLines: Line[] = [
    { label: "סך ההכנסות", value: fmtEUR2(s.revenue) },
    { label: "הוצאות תפעוליות ששולמו", value: fmtEUR2(s.paidExpenses), sign: "−" },
    { label: "עמלות פלטפורמה", value: fmtEUR2(s.commissions), sign: "−" },
    { label: "רווח / הפסד נקי", value: fmtEUR2(s.profit), sign: "=", total: true, tone: profitTone(s.profit) },
  ];
  const marginLine: Line = { label: "שולי רווח (רווח ÷ הכנסות)", value: pctOrDash(s.margin), tone: s.margin === null ? undefined : profitTone(s.margin) };
  const profitMethod = (
    <Method>
      {EXPENSE_METHOD} {REVENUE_METHOD[method]} תחזוקה והוצאות חד פעמיות אינן נכללות, ולכן התוצאה יכולה להיות שונה מעמוד רווח והפסד.
    </Method>
  );
  const occupancyLines: Line[] = [
    { label: "חדרים זמינים כיום", value: fmtNum(s.availableRooms) },
    { label: "ימים בתקופה", value: fmtNum(s.period.days) },
    { label: "קיבולת (חדרים × ימים)", value: fmtNum(s.capacity), total: true, sign: "=" },
    { label: "לילות תפוסים", value: fmtNum(s.occupiedNights) },
    { label: "לילות פנויים", value: fmtNum(s.unoccupiedNights) },
    { label: "אחוז תפוסה (תפוסים ÷ קיבולת)", value: pctOrDash(s.occupancy), total: true, sign: "=" },
  ];
  const activeSection = (
    <Section title="הזמנות פעילות בתקופה" count={s.activeBookings.length}>
      <BookingsTable rows={s.activeBookings} names={names} money={false} />
    </Section>
  );
  const revenueBookingsSection = (
    <Section title="הזמנות שהכנסתן נכללת" count={s.revenueBookings.length}>
      <BookingsTable rows={s.revenueBookings} names={names} />
    </Section>
  );

  switch (kpi) {
    case "revenue":
      return (
        <>
          <Breakdown lines={revenueLines} />
          <Breakdown
            lines={[
              { label: "הזמנות, ברוטו", value: fmtEUR2(s.grossBookings) },
              { label: "עמלות פלטפורמה", value: fmtEUR2(s.commissions), sign: "−" },
              // בקובץ המקור TotalPrice פחות commission לא תמיד שווה ל-TotalNetPrice. ההפרש מוצג, לא מתוקן
              ...(Math.abs(netGap) >= 0.01
                ? [{ label: "הפרש בין העמודות בקובץ המקור", value: fmtEUR2(netGap), sign: "+" as const }]
                : []),
              { label: "הזמנות, נטו (עמודת TotalNetPrice)", value: fmtEUR2(s.netBookings), sign: "=", total: true },
            ]}
          />
          <Method>{REVENUE_METHOD[method]} הכנסות נוספות נכללות לפי עמודת Date.</Method>
          <Section title="הכנסות מהזמנות לפי פלטפורמה">
            <div className="grid lg:grid-cols-2 gap-5 items-center">
              <DonutChart data={s.byPlatform.map((p) => ({ name: p.name, value: p.gross }))} colorOrder={platformOrder} />
              <PlatformsTable rows={s.byPlatform} />
            </div>
          </Section>
          {revenueBookingsSection}
          <Section title="הכנסות נוספות" count={s.extraRecords.length}>
            <ExtrasTable rows={s.extraRecords} names={names} />
          </Section>
        </>
      );

    case "expenses":
      return (
        <>
          <Breakdown
            lines={[
              { label: "הוצאות תפעוליות ששולמו", value: fmtEUR2(s.paidExpenses) },
              { label: "עמלות פלטפורמה", value: fmtEUR2(s.commissions), sign: "+" },
              { label: "סך ההוצאות התפעוליות", value: fmtEUR2(s.operatingExpenses), sign: "=", total: true },
              { label: "יתרה לתשלום ברשומות אלה (לא נכללת בסך)", value: fmtEUR2(s.outstanding) },
            ]}
          />
          <Method>{EXPENSE_METHOD} רשומה ללא תאריך תשלום אינה נכללת. עמלות נכללות באותו שיוך כמו ההזמנות.</Method>
          <Section title="הוצאות ששולמו לפי קטגוריה">
            <CategoryBars rows={s.byCategory} emptyText="אין תשלומים בתקופה" />
          </Section>
          <Section title="רשומות הוצאה" count={s.expenses.length}>
            <ExpensesTable rows={s.expenses} names={names} />
          </Section>
          <Section title="עמלות לפי פלטפורמה">
            <PlatformsTable rows={s.byPlatform} />
          </Section>
        </>
      );

    case "profit":
    case "margin":
      return (
        <>
          <Breakdown lines={[...profitLines, marginLine]} />
          {profitMethod}
          <Section title="רווח / הפסד לאורך התקופה"><ProfitByPeriod rows={rows} /></Section>
          <Section title="הכנסות מול הוצאות"><RevenueExpensesByPeriod rows={rows} /></Section>
          {revenueBookingsSection}
          <Section title="הכנסות נוספות" count={s.extraRecords.length}>
            <ExtrasTable rows={s.extraRecords} names={names} />
          </Section>
          <Section title="רשומות הוצאה" count={s.expenses.length}>
            <ExpensesTable rows={s.expenses} names={names} />
          </Section>
        </>
      );

    case "oneTime":
      return (
        <>
          <Breakdown lines={[{ label: "הוצאות חד פעמיות ששולמו", value: fmtEUR2(s.oneTimePaid), total: true }]} />
          <Method>לפי תאריך התשלום והסכום ששולם בפועל, מגיליון One-time expenses. הסכום אינו נכלל בהוצאות התפעוליות וברווח.</Method>
          <Section title="לפי קטגוריה">
            <CategoryBars rows={s.oneTimeByCategory} emptyText="אין תשלומים חד פעמיים בתקופה" />
          </Section>
          <Section title="רשומות" count={s.oneTime.length}>
            <ExpensesTable rows={s.oneTime} names={names} />
          </Section>
        </>
      );

    case "outstanding": {
      const open = s.expenses.filter((e) => e.source.leftAmount !== 0);
      return (
        <>
          <Breakdown
            lines={[
              { label: "סכום מלא של ההוצאות בתקופה", value: fmtEUR2(total(s.expenses, (e) => e.source.fullAmount)) },
              { label: "שולם", value: fmtEUR2(s.paidExpenses) },
              { label: "יתרה לתשלום (עמודת LeftAmount)", value: fmtEUR2(s.outstanding), total: true },
            ]}
          />
          <Method>
            היתרה הרשומה כעת בקובץ, עבור הוצאות שתאריך התשלום שלהן בתקופה. זו אינה היתרה שהייתה פתוחה בסוף התקופה, והוצאות ללא תאריך תשלום אינן נכללות.
          </Method>
          <Section title="הוצאות עם יתרה פתוחה" count={open.length}>
            <ExpensesTable rows={open} names={names} />
          </Section>
        </>
      );
    }

    case "occupancy":
    case "occupied":
    case "unoccupied":
      return (
        <>
          <Breakdown lines={occupancyLines} />
          <Method>יום הכניסה נספר כלילה, יום היציאה לא. {ROOMS_LIMIT}</Method>
          <Section title="תפוסה לפי יום"><OccupancyByDay daily={s.daily} /></Section>
          <Section title="פירוט יומי"><DailyOccupancyTable s={s} /></Section>
          {activeSection}
        </>
      );

    case "bookings":
      return (
        <>
          <Breakdown lines={[{ label: "הזמנות עם לילה אחד לפחות בתקופה", value: fmtNum(s.bookingsCount), total: true }]} />
          <Method>
            כל הזמנה נספרת פעם אחת, גם אם היא נמשכת מעבר לתקופה. הזמנות Cancelled אינן נכללות.
            {method === "month" && " הזמנה שעמודת Month שלה שייכת לחודש אחר מופיעה כאן עם סכום 0 לתקופה."}
          </Method>
          <Section title="הזמנות" count={s.activeBookings.length}>
            <BookingsTable rows={s.activeBookings} names={names} />
          </Section>
          <Section title="הזמנות פעילות בכל יום"><DailyOccupancyTable s={s} /></Section>
        </>
      );

    case "adr":
      return (
        <>
          <Breakdown
            lines={[
              { label: "הכנסות מהזמנות, ברוטו", value: fmtEUR2(s.grossBookings) },
              { label: method === "month" ? "כל הלילות של אותן הזמנות" : "לילות של אותן הזמנות בתקופה", value: fmtNum(s.adrNights), sign: "÷" },
              { label: "ADR", value: orDash(s.adr, fmtEUR2), sign: "=", total: true },
            ]}
          />
          <Method>{REVENUE_METHOD[method]} המונה והמכנה כוללים את אותן הזמנות, ולכן הלילות כאן יכולים להיות שונים מ״לילות תפוסים״.</Method>
          {revenueBookingsSection}
        </>
      );

    case "revpar":
      return (
        <>
          <Breakdown
            lines={[
              { label: "הכנסות מהזמנות, ברוטו", value: fmtEUR2(s.grossBookings) },
              { label: `קיבולת: ${fmtNum(s.availableRooms)} חדרים × ${fmtNum(s.period.days)} ימים`, value: fmtNum(s.capacity), sign: "÷" },
              { label: "RevPAR", value: orDash(s.revpar, fmtEUR2), sign: "=", total: true },
            ]}
          />
          <Method>{REVENUE_METHOD[method]} {ROOMS_LIMIT}</Method>
          {revenueBookingsSection}
        </>
      );

    case "stay":
      return (
        <>
          <Breakdown
            lines={[
              { label: "סך הלילות המלאים של ההזמנות", value: fmtNum(s.stayNights) },
              { label: "הזמנות פעילות בתקופה", value: fmtNum(s.bookingsCount), sign: "÷" },
              { label: "משך שהייה ממוצע (לילות)", value: orDash(s.avgStay, fmtNights), sign: "=", total: true },
            ]}
          />
          <Method>לכל הזמנה נספר משכה המלא, גם אם חלק מהלילות מחוץ לתקופה.</Method>
          {activeSection}
        </>
      );

    case "guests": {
      const missing = s.activeBookings.filter((b) => b.source.numberOfGuests <= 0).length;
      return (
        <>
          <Breakdown
            lines={[
              { label: "הזמנות פעילות בתקופה", value: fmtNum(s.bookingsCount) },
              { label: "סך האורחים (עמודת NumberOfGuests)", value: fmtNum(s.guests), total: true },
              { label: "אורחים בממוצע להזמנה", value: s.bookingsCount ? fmtNights(s.guests / s.bookingsCount) : NO_VALUE },
            ]}
          />
          <Method>
            אורחי כל הזמנה נספרים פעם אחת בתקופה.
            {missing > 0 && ` ב-${fmtNum(missing)} הזמנות לא נרשם מספר אורחים, והן אינן מוסיפות לסך.`}
          </Method>
          {activeSection}
        </>
      );
    }
  }
}

export function kpiValue(kpi: KpiKey, s: PeriodSummary): string {
  switch (kpi) {
    case "revenue": return fmtEUR2(s.revenue);
    case "expenses": return fmtEUR2(s.operatingExpenses);
    case "profit": return fmtEUR2(s.profit);
    case "margin": return s.margin === null ? NO_VALUE : fmtPct(s.margin);
    case "oneTime": return fmtEUR2(s.oneTimePaid);
    case "outstanding": return fmtEUR2(s.outstanding);
    case "occupancy": return pctOrDash(s.occupancy);
    case "bookings": return fmtNum(s.bookingsCount);
    case "occupied": return fmtNum(s.occupiedNights);
    case "unoccupied": return fmtNum(s.unoccupiedNights);
    case "adr": return orDash(s.adr, fmtEUR2);
    case "revpar": return orDash(s.revpar, fmtEUR2);
    case "stay": return orDash(s.avgStay, (n) => `${fmtNights(n)} לילות`);
    case "guests": return fmtNum(s.guests);
  }
}
