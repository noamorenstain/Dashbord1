import {
  LayoutDashboard,
  Building2,
  TrendingUp,
  Wallet,
  Receipt,
  BedDouble,
  CalendarCheck,
  Wrench,
  AlertTriangle,
  PackageOpen,
  ArrowLeftRight,
  Target,
  CalendarRange,
  LucideIcon,
} from "lucide-react";

export type PageKey =
  | "dashboard"
  | "properties"
  | "pnl"
  | "periodSummaries"
  | "comparison"
  | "monthlyTargets"
  | "revenue"
  | "expenses"
  | "oneTimeExpenses"
  | "occupancy"
  | "bookings"
  | "maintenance"
  | "anomalies";

export interface NavItem {
  key: PageKey;
  label: string;
  icon: LucideIcon;
  /** כותרת קבוצה בתפריט הצד, מוצגת מעל הפריט הראשון בקבוצה */
  group?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", label: "דאשבורד ראשי", icon: LayoutDashboard, group: "סקירה" },
  { key: "properties", label: "נכסים", icon: Building2 },
  { key: "pnl", label: "רווח והפסד", icon: TrendingUp },
  { key: "periodSummaries", label: "סיכומי תקופות", icon: CalendarRange, group: "תקופות ויעדים" },
  { key: "comparison", label: "השוואת תקופות", icon: ArrowLeftRight },
  { key: "monthlyTargets", label: "יעדים חודשיים", icon: Target },
  { key: "revenue", label: "הכנסות", icon: Wallet, group: "כספים" },
  { key: "expenses", label: "הוצאות", icon: Receipt },
  { key: "oneTimeExpenses", label: "הוצאות חד פעמיות", icon: PackageOpen },
  { key: "occupancy", label: "תפוסה", icon: BedDouble, group: "תפעול" },
  { key: "bookings", label: "הזמנות", icon: CalendarCheck },
  { key: "maintenance", label: "תחזוקה", icon: Wrench },
  { key: "anomalies", label: "חריגות בנתונים", icon: AlertTriangle, group: "בקרה" },
];
