// =================================================================
//  שכבת "סיכומי תקופות" (Period Summaries)
//  -----------------------------------------------------------------
//  כללי החישוב כאן חלים אך ורק על עמוד "סיכומי תקופות". הקובץ נפרד
//  בכוונה מ-calculations.ts: שום פונקציה קיימת לא שונתה, ושום עמוד אחר
//  לא קורא מכאן.
//
//  שיוך לתקופה:
//    הזמנות, חודש/רבעון/שנה  -> עמודת Month, סכום מלא (ללא חלוקה יחסית)
//    הזמנות, שבוע/טווח חופשי  -> חלוקה יחסית לפי לילות בתוך התקופה
//    Extras                  -> Date
//    Expenses / One-time     -> PaymentDate בלבד, לפי PaidAmount
//    Maintenance             -> לא נכלל
//    הזמנות Cancelled        -> לא נכללות בשום מדד
//    תפוסה, הזמנות, אורחים   -> חפיפת לילות בפועל, בכל סוגי התקופות
//
//  כל התאריכים מיוצגים כ"מספר יום" (ימים מאז 1970-01-01), כדי שלא תהיה
//  תלות באזור זמן או במעבר שעון קיץ/חורף.
// =================================================================

import { DataSet, ExcelDays, Expense, Extra, Occupation } from "../data/types";
import { canon } from "../data/normalize";
import { DateRange } from "./calculations";
import { calendarDayUTC } from "./format";
import { getMonthRange, getQuarterRange, getWeekRange, getYearRange } from "./periods";

// ----------------------- ימים -----------------------

export type Day = number;
const DAY_MS = 86400000;

export function dayFromYMD(y: number, month1: number, d: number): Day {
  return Math.round(Date.UTC(y, month1 - 1, d) / DAY_MS);
}

/** יום קלנדרי מתוך ISO, כפי שהופיע ב-Excel (ראו calendarDayUTC) */
export function toDay(iso: string | null): Day | null {
  const t = calendarDayUTC(iso);
  return t === null ? null : t / DAY_MS;
}

/** יום מתוך רשומה: הערך המדויק מ-Excel אם קיים, אחרת מתוך שדה ה-ISO */
function recordDay(r: { excelDays?: ExcelDays }, column: string, iso: string | null): Day | null {
  return r.excelDays?.[canon(column)] ?? toDay(iso);
}
const checkInDay = (o: Occupation) => recordDay(o, "Check-in Date", o.checkInDate);
const checkOutDay = (o: Occupation) => recordDay(o, "Check-out Date", o.checkOutDate);
const bookingMonthDay = (o: Occupation) => recordDay(o, "Month", o.month);
const extraDay = (e: Extra) => recordDay(e, "Date", e.date);
/** לתצוגה בטבלאות הפירוט בלבד. תאריך החשבונית אינו משפיע על השיוך */
export const invoiceDay = (e: Expense) => e.excelDays?.[canon("InvocieDate")] ?? recordDay(e, "InvoiceDate", e.invoiceDate);
const paymentDay = (e: Expense) => recordDay(e, "PaymentDate", e.paymentDate);

/** היום הנוכחי לפי השעון המקומי של המשתמש */
export function todayDay(now: Date = new Date()): Day {
  return dayFromYMD(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function dayToISO(day: Day): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}
export function dayFromInput(value: string): Day | null {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? toDay(value) : null;
}
export function dayMonthKey(day: Day): string {
  return dayToISO(day).slice(0, 7);
}
/** 0 = ראשון ... 6 = שבת */
export function dayOfWeek(day: Day): number {
  return new Date(day * DAY_MS).getUTCDay();
}
function dayAsDate(day: Day): Date {
  return new Date(day * DAY_MS);
}

// ----------------------- תקופה -----------------------

export type PeriodMode =
  | "currentWeek" | "previousWeek" | "week"
  | "currentMonth" | "previousMonth" | "month"
  | "quarter" | "year" | "custom";

/** "month" = לפי עמודת Month, סכום מלא. "nights" = חלוקה יחסית לפי לילות */
export type RevenueMethod = "month" | "nights";

export interface SummaryPeriod {
  mode: PeriodMode;
  method: RevenueMethod;
  start: Day;
  /** כולל. לעולם לא אחרי היום */
  end: Day;
  days: number;
  /** הסוף המלא של התקופה, לפני חיתוך ל"היום" */
  nominalEnd: Day;
  /** התקופה עדיין לא הסתיימה */
  partial: boolean;
  /** חודשי התקופה (YYYY-MM). רלוונטי ל-method === "month" */
  monthKeys: string[];
  today: Day;
}

export interface PeriodSelection {
  mode: PeriodMode;
  /** יום כלשהו בשבוע הנבחר */
  weekDay: Day;
  /** YYYY-MM */
  month: string;
  year: number;
  quarter: 1 | 2 | 3 | 4;
  customStart: Day | null;
  customEnd: Day | null;
}

function makePeriod(mode: PeriodMode, r: DateRange, method: RevenueMethod, today: Day): SummaryPeriod | null {
  const start = Math.floor(r.start.getTime() / DAY_MS);
  const nominalEnd = Math.floor(r.end.getTime() / DAY_MS);
  const end = Math.min(nominalEnd, today);
  if (start > end) return null; // תקופה עתידית
  const monthKeys: string[] = [];
  if (method === "month") {
    for (let d = start; d <= nominalEnd; d++) {
      const k = dayMonthKey(d);
      if (monthKeys[monthKeys.length - 1] !== k) monthKeys.push(k);
    }
  }
  return { mode, method, start, end, days: end - start + 1, nominalEnd, partial: nominalEnd > today, monthKeys, today };
}

/** בונה את התקופה הנבחרת. null = הבחירה לא תקינה (טווח הפוך או עתידי) */
export function resolvePeriod(sel: PeriodSelection, today: Day): SummaryPeriod | null {
  const week = (d: Day) => makePeriod(sel.mode, getWeekRange(dayAsDate(d)), "nights", today);
  const month = (key: string) => {
    const [y, m] = key.split("-").map(Number);
    return y && m ? makePeriod(sel.mode, getMonthRange(y, m), "month", today) : null;
  };
  switch (sel.mode) {
    case "currentWeek": return week(today);
    case "previousWeek": return week(today - 7);
    case "week": return week(sel.weekDay);
    case "currentMonth": return month(dayMonthKey(today));
    case "previousMonth": {
      const [y, m] = dayMonthKey(today).split("-").map(Number);
      return month(dayMonthKey(dayFromYMD(y, m, 1) - 1));
    }
    case "month": return month(sel.month);
    case "quarter": return makePeriod(sel.mode, getQuarterRange(sel.year, sel.quarter), "month", today);
    case "year": return makePeriod(sel.mode, getYearRange(sel.year), "month", today);
    case "custom": {
      if (sel.customStart === null || sel.customEnd === null || sel.customStart > sel.customEnd) return null;
      return makePeriod(sel.mode, { start: dayAsDate(sel.customStart), end: dayAsDate(sel.customEnd) }, "nights", today);
    }
  }
}

// ----------------------- רשומות -----------------------

/** Cancelled, ללא תלות באותיות גדולות/קטנות וברווחים */
export function isCancelled(status: string): boolean {
  const s = (status || "").trim().toLowerCase();
  return s === "cancelled" || s === "canceled";
}

/** Available בלבד (וגם "זמין", כפי שמזהה עמוד הנכסים) */
export function isAvailableRoom(status: string): boolean {
  const s = (status || "").trim().toLowerCase();
  return s === "available" || s === "זמין";
}

const roomKey = (propertyId: string, roomNumber: number) => `${propertyId}|${roomNumber}`;

/** הזמנה כפי שהיא נכנסת לתקופה: ערכי המקור לצד החלק ששויך */
export interface PeriodBooking {
  source: Occupation;
  checkIn: Day | null;
  checkOut: Day | null;
  /** לילות לפי תאריכי הכניסה והיציאה. null = אין תאריכים תקינים */
  totalNights: number | null;
  /** לילות בתוך התקופה */
  nightsInPeriod: number;
  /** האם ההכנסה שויכה לתקופה, והסכומים ששויכו */
  countsForRevenue: boolean;
  gross: number;
  net: number;
  commission: number;
  /** האם ההזמנה פעילה בתקופה (לילה אחד לפחות) */
  active: boolean;
  /** האם החדר מסומן כיום Available בגיליון Rooms */
  roomEligible: boolean;
}

export interface PeriodExpense { source: Expense; day: Day; }
export interface PeriodExtra { source: Extra; day: Day; }

export interface Amounts {
  revenue: number;
  grossBookings: number;
  netBookings: number;
  extras: number;
  commissions: number;
  paidExpenses: number;
  operatingExpenses: number;
  profit: number;
}

export interface DayRow extends Amounts {
  day: Day;
  occupiedNights: number;
  capacity: number;
  occupancy: number | null;
  activeBookings: number;
}

/** שורה בטבלת הביצועים / נקודה בגרפים: יום, שבוע, חודש, או "ללא יום בתקופה" */
export interface BucketRow extends Amounts {
  key: string;
  kind: "day" | "week" | "month" | "outside";
  start: Day | null;
  end: Day | null;
  occupiedNights: number;
  capacity: number;
  occupancy: number | null;
  activeBookings: number;
}

export interface NamedAmount { name: string; value: number; count: number; }
export interface PlatformRow { name: string; gross: number; net: number; commission: number; count: number; }

export type NoticeId =
  | "datesInvalid" | "nightsMismatch" | "roomMissing" | "roomsNotEligible" | "roomOverlap"
  | "expensesUndated" | "oneTimeUndated" | "paidWithoutAmount" | "monthMissing" | "extrasUndated";
export interface Notice { id: NoticeId; count: number; amount?: number; }

export interface PeriodSummary extends Amounts {
  period: SummaryPeriod;
  margin: number | null;
  oneTimePaid: number;
  outstanding: number;

  availableRooms: number;
  totalRooms: number;
  capacity: number;
  occupiedNights: number;
  unoccupiedNights: number;
  occupancy: number | null;
  bookingsCount: number;
  guests: number;
  adr: number | null;
  /** מכנה ה-ADR: לילות של אותן הזמנות שהכנסתן נכללה */
  adrNights: number;
  revpar: number | null;
  avgStay: number | null;
  /** סך הלילות המלאים של ההזמנות הפעילות (מונה משך השהייה) */
  stayNights: number;

  /** הזמנות שהכנסתן שויכה לתקופה */
  revenueBookings: PeriodBooking[];
  /** הזמנות עם לילה אחד לפחות בתקופה */
  activeBookings: PeriodBooking[];
  expenses: PeriodExpense[];
  oneTime: PeriodExpense[];
  extraRecords: PeriodExtra[];

  byPlatform: PlatformRow[];
  byCategory: NamedAmount[];
  oneTimeByCategory: NamedAmount[];
  daily: DayRow[];
  notices: Notice[];
  hasData: boolean;
}

// ----------------------- עזרי חישוב -----------------------

const sumBy = <T>(arr: T[], f: (t: T) => number): number => arr.reduce((a, t) => a + f(t), 0);
const ratio = (a: number, b: number): number | null => (b > 0 ? a / b : null);

/** מספר הלילות של [checkIn, checkOut) בתוך [start, end]. יום היציאה אינו לילה */
export function nightsWithin(checkIn: Day, checkOut: Day, start: Day, end: Day): number {
  return Math.max(0, Math.min(checkOut, end + 1) - Math.max(checkIn, start));
}

function toPeriodBooking(o: Occupation, p: SummaryPeriod, eligible: Set<string>): PeriodBooking {
  const checkIn = checkInDay(o);
  const checkOut = checkOutDay(o);
  const totalNights = checkIn !== null && checkOut !== null && checkOut > checkIn ? checkOut - checkIn : null;
  const nightsInPeriod = totalNights === null ? 0 : nightsWithin(checkIn!, checkOut!, p.start, p.end);

  let share = 0;
  if (p.method === "month") {
    const m = bookingMonthDay(o);
    const inMonth = m !== null && p.monthKeys.includes(dayMonthKey(m));
    // שהות שטרם התחילה אינה נכללת; שהות שהתחילה נכללת בסכומה המלא
    if (inMonth && (checkIn === null || checkIn <= p.today)) share = 1;
  } else if (totalNights !== null) {
    share = nightsInPeriod / totalNights;
  }

  return {
    source: o, checkIn, checkOut, totalNights, nightsInPeriod,
    countsForRevenue: share > 0,
    gross: o.totalPrice * share,
    net: o.totalNetPrice * share,
    commission: o.commission * share,
    active: nightsInPeriod > 0,
    roomEligible: eligible.has(roomKey(o.propertyId, o.roomNumber)),
  };
}

function finishAmounts(a: Omit<Amounts, "revenue" | "operatingExpenses" | "profit">): Amounts {
  const revenue = a.grossBookings + a.extras;
  const operatingExpenses = a.paidExpenses + a.commissions;
  return { ...a, revenue, operatingExpenses, profit: revenue - operatingExpenses };
}

const emptyAmounts = () => ({ grossBookings: 0, netBookings: 0, extras: 0, commissions: 0, paidExpenses: 0 });

function groupPaid(list: PeriodExpense[]): NamedAmount[] {
  const map = new Map<string, NamedAmount>();
  for (const { source: e } of list) {
    if (e.paidAmount === 0) continue;
    const name = e.expensesType || "ללא קטגוריה";
    const cur = map.get(name) ?? { name, value: 0, count: 0 };
    cur.value += e.paidAmount;
    cur.count++;
    map.set(name, cur);
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}

/** היום שבו סכומי ההזמנה מוצגים בפירוט יומי, כשהשיוך הוא לפי Month: יום הכניסה, אם הוא בתקופה */
function monthMethodDay(b: PeriodBooking, p: SummaryPeriod): Day | null {
  return b.checkIn !== null && b.checkIn >= p.start && b.checkIn <= p.end ? b.checkIn : null;
}

// ----------------------- סיכום תקופה -----------------------

export function summarizePeriod(data: DataSet, propertyId: string, p: SummaryPeriod): PeriodSummary {
  const ok = (id: string) => propertyId === "all" || id === propertyId;
  const inPeriod = (d: Day | null): d is Day => d !== null && d >= p.start && d <= p.end;

  // --- חדרים: רק Available, לפי הסטטוס הנוכחי בקובץ ---
  const rooms = data.rooms.filter((r) => ok(r.propertyId));
  const available = rooms.filter((r) => isAvailableRoom(r.status));
  const eligible = new Set(available.map((r) => roomKey(r.propertyId, r.roomNumber)));
  const capacity = available.length * p.days;

  // --- הזמנות ---
  const valid = data.occupation.filter((o) => ok(o.propertyId) && !isCancelled(o.status));
  const bookings = valid.map((o) => toPeriodBooking(o, p, eligible));
  const revenueBookings = bookings.filter((b) => b.countsForRevenue);
  const activeBookings = bookings.filter((b) => b.active);
  const occupiedNights = sumBy(activeBookings, (b) => (b.roomEligible ? b.nightsInPeriod : 0));

  // --- הוצאות והכנסות נוספות ---
  const datedExpenses = (list: Expense[]): PeriodExpense[] =>
    list.flatMap((source) => {
      const day = ok(source.propertyId) ? paymentDay(source) : null;
      return inPeriod(day) ? [{ source, day }] : [];
    });
  const expenses = datedExpenses(data.expenses);
  const oneTime = datedExpenses(data.oneTimeExpenses).filter((e) => e.source.paidAmount !== 0);
  const extraRecords: PeriodExtra[] = data.extras.flatMap((source) => {
    const day = ok(source.propertyId) ? extraDay(source) : null;
    return inPeriod(day) ? [{ source, day }] : [];
  });

  const totals = finishAmounts({
    grossBookings: sumBy(revenueBookings, (b) => b.gross),
    netBookings: sumBy(revenueBookings, (b) => b.net),
    commissions: sumBy(revenueBookings, (b) => b.commission),
    extras: sumBy(extraRecords, (e) => e.source.amount),
    paidExpenses: sumBy(expenses, (e) => e.source.paidAmount),
  });

  // --- ADR: אותן הזמנות במונה ובמכנה ---
  const adrNights = sumBy(revenueBookings, (b) =>
    p.method === "month" ? (b.source.nights > 0 ? b.source.nights : b.totalNights ?? 0) : b.nightsInPeriod
  );
  const stayNights = sumBy(activeBookings, (b) => b.totalNights ?? 0);

  // --- פירוט יומי ---
  const rowsAcc = Array.from({ length: p.days }, () => ({ ...emptyAmounts(), occupiedNights: 0, activeBookings: 0 }));
  for (const b of activeBookings) {
    const from = Math.max(b.checkIn!, p.start) - p.start;
    for (let i = from; i < from + b.nightsInPeriod; i++) {
      rowsAcc[i].activeBookings++;
      if (b.roomEligible) rowsAcc[i].occupiedNights++;
      if (p.method === "nights") {
        rowsAcc[i].grossBookings += b.source.totalPrice / b.totalNights!;
        rowsAcc[i].netBookings += b.source.totalNetPrice / b.totalNights!;
        rowsAcc[i].commissions += b.source.commission / b.totalNights!;
      }
    }
  }
  if (p.method === "month") {
    for (const b of revenueBookings) {
      const d = monthMethodDay(b, p);
      if (d === null) continue;
      rowsAcc[d - p.start].grossBookings += b.gross;
      rowsAcc[d - p.start].netBookings += b.net;
      rowsAcc[d - p.start].commissions += b.commission;
    }
  }
  for (const e of extraRecords) rowsAcc[e.day - p.start].extras += e.source.amount;
  for (const e of expenses) rowsAcc[e.day - p.start].paidExpenses += e.source.paidAmount;
  const daily: DayRow[] = rowsAcc.map(({ occupiedNights: occ, activeBookings: act, ...a }, i) => ({
    ...finishAmounts(a),
    day: p.start + i,
    occupiedNights: occ,
    capacity: available.length,
    occupancy: ratio(occ, available.length),
    activeBookings: act,
  }));

  // --- פלטפורמות ---
  const platforms = new Map<string, PlatformRow>();
  for (const b of revenueBookings) {
    const name = b.source.platform || "לא ידוע";
    const cur = platforms.get(name) ?? { name, gross: 0, net: 0, commission: 0, count: 0 };
    cur.gross += b.gross;
    cur.net += b.net;
    cur.commission += b.commission;
    cur.count++;
    platforms.set(name, cur);
  }

  return {
    ...totals,
    period: p,
    margin: ratio(totals.profit, totals.revenue),
    oneTimePaid: sumBy(oneTime, (e) => e.source.paidAmount),
    outstanding: sumBy(expenses, (e) => e.source.leftAmount),
    availableRooms: available.length,
    totalRooms: rooms.length,
    capacity,
    occupiedNights,
    unoccupiedNights: capacity - occupiedNights,
    occupancy: ratio(occupiedNights, capacity),
    bookingsCount: activeBookings.length,
    guests: sumBy(activeBookings, (b) => b.source.numberOfGuests),
    adr: ratio(totals.grossBookings, adrNights),
    adrNights,
    revpar: ratio(totals.grossBookings, capacity),
    avgStay: ratio(stayNights, activeBookings.length),
    stayNights,
    revenueBookings,
    activeBookings,
    expenses,
    oneTime,
    extraRecords,
    byPlatform: [...platforms.values()].sort((a, b) => b.gross - a.gross),
    byCategory: groupPaid(expenses),
    oneTimeByCategory: groupPaid(oneTime),
    daily,
    notices: buildNotices(data, ok, p, bookings, expenses),
    hasData:
      revenueBookings.length + activeBookings.length + expenses.length + oneTime.length + extraRecords.length > 0,
  };
}

// ----------------------- מגבלות בנתונים -----------------------

/** מציף רשומות שלא ניתן היה לשייך, או שסותרות את עצמן. לא מתקן דבר */
function buildNotices(
  data: DataSet,
  ok: (id: string) => boolean,
  p: SummaryPeriod,
  bookings: PeriodBooking[],
  expenses: PeriodExpense[]
): Notice[] {
  const out: Notice[] = [];
  const add = (id: NoticeId, count: number, amount?: number) => count > 0 && out.push({ id, count, amount });

  const active = bookings.filter((b) => b.active);

  // תאריכים חסרים/הפוכים: לא ניתן לדעת אילו לילות שייכים לתקופה. מוצג כשיום כלשהו שידוע נמצא בתקופה, או כשאין אף תאריך
  const badDates = bookings.filter((b) => {
    if (b.totalNights !== null) return false;
    const known = b.checkIn ?? b.checkOut;
    return known === null || (known >= p.start && known <= p.end);
  });
  add("datesInvalid", badDates.length, sumBy(badDates, (b) => b.source.totalPrice));

  if (p.method === "month") {
    const noMonth = bookings.filter((b) => bookingMonthDay(b.source) === null);
    add("monthMissing", noMonth.length, sumBy(noMonth, (b) => b.source.totalPrice));
  }

  const mismatch = active.filter((b) => b.source.nights > 0 && b.source.nights !== b.totalNights);
  add("nightsMismatch", mismatch.length);

  // בלי מספר חדר אי אפשר לדעת אם החדר נכלל בקיבולת
  const noRoom = active.filter((b) => !b.source.roomNumber);
  add("roomMissing", noRoom.length, sumBy(noRoom, (b) => b.nightsInPeriod));

  const notEligible = active.filter((b) => b.source.roomNumber && !b.roomEligible);
  add("roomsNotEligible", notEligible.length, sumBy(notEligible, (b) => b.nightsInPeriod));

  // אותו חדר, אותו לילה, יותר מהזמנה אחת
  const seen = new Set<string>();
  let clashes = 0;
  for (const b of active) {
    if (!b.roomEligible) continue;
    const from = Math.max(b.checkIn!, p.start);
    for (let d = from; d < from + b.nightsInPeriod; d++) {
      const k = `${roomKey(b.source.propertyId, b.source.roomNumber)}|${d}`;
      if (seen.has(k)) clashes++;
      else seen.add(k);
    }
  }
  add("roomOverlap", clashes);

  const undated = (list: Expense[]) => list.filter((e) => ok(e.propertyId) && paymentDay(e) === null && e.paidAmount !== 0);
  const u1 = undated(data.expenses);
  add("expensesUndated", u1.length, sumBy(u1, (e) => e.paidAmount));
  const u2 = undated(data.oneTimeExpenses);
  add("oneTimeUndated", u2.length, sumBy(u2, (e) => e.paidAmount));
  const u3 = data.extras.filter((e) => ok(e.propertyId) && extraDay(e) === null && e.amount !== 0);
  add("extrasUndated", u3.length, sumBy(u3, (e) => e.amount));

  // יש תאריך תשלום, אבל לא נרשם סכום ששולם
  const paidEmpty = expenses.filter((e) => e.source.paidAmount === 0 && e.source.fullAmount !== 0);
  add("paidWithoutAmount", paidEmpty.length, sumBy(paidEmpty, (e) => e.source.fullAmount));
  return out;
}

// ----------------------- קיבוץ לטבלה ולגרפים -----------------------

export type Granularity = "day" | "week" | "month";

/** רזולוציית הטבלה: חודש/שבוע/טווח = יום; רבעון/שנה = חודש */
export function tableGranularity(p: SummaryPeriod): Granularity {
  return p.method === "month" && p.monthKeys.length > 1 ? "month" : "day";
}
/** רזולוציית הגרפים הכספיים: מתאימה את עצמה לאורך טווח חופשי */
export function chartGranularity(p: SummaryPeriod): Granularity {
  if (p.method === "month") return tableGranularity(p);
  return p.days <= 45 ? "day" : p.days <= 190 ? "week" : "month";
}

/**
 * מקבץ את התקופה לשורות. סכום השורות שווה תמיד לסכומי ה-KPI:
 * כשהשיוך לפי Month והרזולוציה חודשית, ההזמנה נספרת בחודש שבעמודת Month;
 * כשהרזולוציה יומית, הזמנה שהכניסה שלה מחוץ לתקופה מוצגת בשורה נפרדת ("outside").
 * הזמנות פעילות נספרות פעם אחת בכל שורה (לא סכום של ספירות יומיות).
 */
export function bucketRows(s: PeriodSummary, g: Granularity): BucketRow[] {
  const p = s.period;
  const keyOf = (d: Day): string =>
    g === "day" ? dayToISO(d) : g === "month" ? dayMonthKey(d) : dayToISO(Math.max(p.start, d - dayOfWeek(d)));

  type Acc = ReturnType<typeof emptyAmounts> & { start: Day; end: Day; occupiedNights: number; capacity: number };
  const acc = new Map<string, Acc>();
  const monthly = p.method === "month";

  for (const r of s.daily) {
    const k = keyOf(r.day);
    const cur = acc.get(k) ?? { ...emptyAmounts(), start: r.day, end: r.day, occupiedNights: 0, capacity: 0 };
    cur.end = r.day;
    cur.extras += r.extras;
    cur.paidExpenses += r.paidExpenses;
    cur.occupiedNights += r.occupiedNights;
    cur.capacity += r.capacity;
    if (!monthly || g === "day") {
      cur.grossBookings += r.grossBookings;
      cur.netBookings += r.netBookings;
      cur.commissions += r.commissions;
    }
    acc.set(k, cur);
  }

  const outside = emptyAmounts();
  let outsideCount = 0;
  if (monthly) {
    for (const b of s.revenueBookings) {
      let target: ReturnType<typeof emptyAmounts> | undefined;
      if (g === "day") {
        if (monthMethodDay(b, p) !== null) continue; // כבר נספר ביום הכניסה
      } else {
        target = acc.get(dayMonthKey(bookingMonthDay(b.source)!));
      }
      if (!target) {
        target = outside;
        outsideCount++;
      }
      target.grossBookings += b.gross;
      target.netBookings += b.net;
      target.commissions += b.commission;
    }
  }

  const rows: BucketRow[] = [...acc.entries()].map(([key, { start, end, occupiedNights, capacity, ...a }]) => ({
    ...finishAmounts(a),
    key, kind: g, start, end, occupiedNights, capacity,
    occupancy: ratio(occupiedNights, capacity),
    activeBookings: s.activeBookings.filter((b) => nightsWithin(b.checkIn!, b.checkOut!, start, end) > 0).length,
  }));
  if (outsideCount > 0) {
    rows.push({
      ...finishAmounts(outside),
      key: "outside", kind: "outside", start: null, end: null,
      occupiedNights: 0, capacity: 0, occupancy: null, activeBookings: 0,
    });
  }
  return rows;
}

// ----------------------- סיכום לפי נכס -----------------------

export interface PropertyPeriodRow {
  propertyId: string;
  propertyName: string;
  summary: PeriodSummary;
}

/** שורה לכל נכס. מזהה שמופיע ברשומות אך חסר בגיליון Properties מוצג לפי המזהה, כדי שהסכומים יתאימו */
export function summarizeByProperty(data: DataSet, p: SummaryPeriod): PropertyPeriodRow[] {
  const known = new Map<string, string>();
  for (const x of data.properties) if (!known.has(x.propertyId)) known.set(x.propertyId, x.propertyName || x.propertyId);
  const orphans = new Set<string>();
  for (const list of [data.occupation, data.extras, data.expenses, data.oneTimeExpenses, data.rooms]) {
    for (const r of list as { propertyId: string }[]) if (!known.has(r.propertyId)) orphans.add(r.propertyId);
  }
  return [
    ...[...known].map(([propertyId, propertyName]) => ({ propertyId, propertyName, summary: summarizePeriod(data, propertyId, p) })),
    ...[...orphans]
      .map((id) => ({ propertyId: id, propertyName: id, summary: summarizePeriod(data, id, p) }))
      .filter((r) => r.summary.hasData || r.summary.availableRooms > 0),
  ].sort((a, b) => b.summary.revenue - a.summary.revenue);
}

// ----------------------- טווח הנתונים בקובץ -----------------------

/** היום הראשון והאחרון שיש להם נתונים (לא אחרי היום), לבניית בוררי החודש/השנה */
export function dataBounds(data: DataSet, today: Day): { first: Day; last: Day; years: number[] } | null {
  let first = Infinity;
  let last = -Infinity;
  const years = new Set<number>();
  const see = (d: Day | null) => {
    if (d === null || d > today) return;
    if (d < first) first = d;
    if (d > last) last = d;
    years.add(Number(dayToISO(d).slice(0, 4)));
  };
  for (const o of data.occupation) {
    if (isCancelled(o.status)) continue;
    see(checkInDay(o));
    see(bookingMonthDay(o));
  }
  for (const e of data.extras) see(extraDay(e));
  for (const e of data.expenses) see(paymentDay(e));
  for (const e of data.oneTimeExpenses) see(paymentDay(e));
  return first === Infinity ? null : { first, last, years: [...years].sort((a, b) => a - b) };
}
