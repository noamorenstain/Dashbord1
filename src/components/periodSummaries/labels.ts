// תוויות ועיצוב לעמוד "סיכומי תקופות". ללא חישובים.

import { fmtEUR2, fmtPct, monthLabel } from "../../lib/format";
import { BucketRow, Day, Notice, RevenueMethod, SummaryPeriod, dayOfWeek, dayToISO } from "../../lib/periodSummaries";

export const NO_VALUE = "—";
const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

export const orDash = (v: number | null, f: (n: number) => string) => (v === null ? NO_VALUE : f(v));
export const pctOrDash = (v: number | null) => orDash(v, (n) => fmtPct(n));
export const fmtNights = (n: number) => n.toLocaleString("he-IL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function fmtDay(day: Day | null): string {
  if (day === null) return NO_VALUE;
  const [y, m, d] = dayToISO(day).split("-");
  return `${d}/${m}/${y}`;
}
export const dayName = (day: Day) => DAYS[dayOfWeek(day)];

function longDay(day: Day, withYear: boolean): string {
  const iso = dayToISO(day);
  const [name, year] = monthLabel(iso.slice(0, 7)).split(" ");
  return `${Number(iso.slice(8))} ב${name}${withYear ? ` ${year}` : ""}`;
}

/** "13 עד 19 בדצמבר 2026" */
export function rangeTitle(p: SummaryPeriod): string {
  if (p.start === p.end) return longDay(p.end, true);
  const a = dayToISO(p.start);
  const b = dayToISO(p.end);
  if (a.slice(0, 7) === b.slice(0, 7)) return `${Number(a.slice(8))} עד ${longDay(p.end, true)}`;
  return `${longDay(p.start, a.slice(0, 4) !== b.slice(0, 4))} עד ${longDay(p.end, true)}`;
}
export const rangeNumeric = (p: SummaryPeriod) =>
  p.start === p.end ? fmtDay(p.start) : `${fmtDay(p.start)} עד ${fmtDay(p.end)}`;

/** תווית קצרה לציר */
export function bucketTick(r: Pick<BucketRow, "kind" | "start">): string {
  if (r.kind === "outside" || r.start === null) return "ללא יום";
  const iso = dayToISO(r.start);
  if (r.kind === "month") return `${iso.slice(5, 7)}/${iso.slice(2, 4)}`;
  return `${iso.slice(8)}/${iso.slice(5, 7)}`;
}
/** תווית מלאה לטבלה ולחלונית הריחוף */
export function bucketLabel(r: Pick<BucketRow, "kind" | "start" | "end">): string {
  if (r.kind === "outside" || r.start === null || r.end === null) return "כניסה מחוץ לתקופה";
  if (r.kind === "month") return monthLabel(dayToISO(r.start).slice(0, 7));
  if (r.kind === "week") return `${fmtDay(r.start)} עד ${fmtDay(r.end)}`;
  return fmtDay(r.start);
}

export const REVENUE_METHOD: Record<RevenueMethod, string> = {
  month: "הכנסה מהזמנה נזקפת במלואה לחודש שבעמודת Month. שהות שטרם התחילה אינה נכללת.",
  nights: "הכנסה מהזמנה מחולקת שווה בשווה בין לילותיה, ורק הלילות שבתוך התקופה נספרים.",
};
export const EXPENSE_METHOD = "הוצאות נכללות לפי תאריך התשלום ולפי הסכום ששולם בפועל.";
export const ROOMS_LIMIT =
  "מספר החדרים הוא לפי הסטטוס הנוכחי בגיליון Rooms. הקובץ אינו כולל היסטוריה של זמינות חדרים.";

export function noticeText(n: Notice, method: RevenueMethod): string {
  const count = n.count.toLocaleString("he-IL");
  const eur = n.amount === undefined ? "" : fmtEUR2(n.amount);
  switch (n.id) {
    case "datesInvalid":
      return method === "nights"
        ? `${count} הזמנות ללא תאריכי כניסה ויציאה תקינים (${eur}) אינן נכללות, כי אי אפשר לדעת אילו לילות שייכים לתקופה.`
        : `${count} הזמנות ללא תאריכי כניסה ויציאה תקינים (${eur}) אינן נספרות בתפוסה, במספר ההזמנות ובמספר האורחים.`;
    case "monthMissing":
      return `${count} הזמנות ללא ערך תקין בעמודת Month (${eur}) אינן נכללות בהכנסות של סיכום חודשי, רבעוני או שנתי.`;
    case "nightsMismatch":
      return `ב-${count} הזמנות הערך בעמודת Nights שונה ממספר הלילות בין הכניסה ליציאה. חלוקת הלילות כאן היא לפי התאריכים.`;
    case "roomMissing":
      return `ל-${count} הזמנות (${(n.amount ?? 0).toLocaleString("he-IL")} לילות) לא נרשם מספר חדר, ולכן הן אינן נספרות בלילות התפוסים. הן נכללות בהכנסות ובמספר ההזמנות.`;
    case "roomsNotEligible":
      return `${count} הזמנות (${(n.amount ?? 0).toLocaleString("he-IL")} לילות) הן בחדרים שאינם מסומנים כיום Available בגיליון Rooms, ולכן אינן נספרות בלילות התפוסים.`;
    case "roomOverlap":
      return `ב-${count} לילות אותו חדר מופיע ביותר מהזמנה אחת, ולכן התפוסה עלולה להיות גבוהה מהמציאות.`;
    case "expensesUndated":
      return `${count} הוצאות ששולמו (${eur}) הן ללא תאריך תשלום, ולכן אינן נכללות בשום תקופה.`;
    case "oneTimeUndated":
      return `${count} הוצאות חד פעמיות ששולמו (${eur}) הן ללא תאריך תשלום, ולכן אינן נכללות בשום תקופה.`;
    case "extrasUndated":
      return `${count} הכנסות נוספות (${eur}) הן ללא תאריך, ולכן אינן נכללות בשום תקופה.`;
    case "paidWithoutAmount":
      return `ל-${count} הוצאות בתקופה יש תאריך תשלום אך לא נרשם סכום ששולם (סכום מלא: ${eur}).`;
  }
}
