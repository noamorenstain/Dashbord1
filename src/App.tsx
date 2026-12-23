import React, { useState } from "react";
import { Header } from "./components/layout/Header";
import { Sidebar } from "./components/layout/Sidebar";
import { NAV_ITEMS, PageKey } from "./components/layout/nav";
import { FilterProvider } from "./context/FilterContext";
import { useData } from "./data/DataContext";
import { UploadBanner } from "./components/UploadBanner";
import { LoadingState } from "./components/ui/States";
import { readPref, writePref } from "./lib/uiPrefs";

import { DashboardPage } from "./pages/Dashboard";
import { PropertiesPage } from "./pages/Properties";
import { ProfitLossPage } from "./pages/ProfitLoss";
import { PeriodSummariesPage } from "./pages/PeriodSummaries";
import { ComparisonPage } from "./pages/Comparison";
import { MonthlyTargetsPage } from "./pages/MonthlyTargets";
import { RevenuePage } from "./pages/Revenue";
import { ExpensesPage } from "./pages/Expenses";
import { OneTimeExpensesPage } from "./pages/OneTimeExpenses";
import { OccupancyPage } from "./pages/Occupancy";
import { BookingsPage } from "./pages/Bookings";
import { MaintenancePage } from "./pages/Maintenance";
import { AnomaliesPage } from "./pages/Anomalies";

function Pages({ page }: { page: PageKey }) {
  switch (page) {
    case "dashboard": return <DashboardPage />;
    case "properties": return <PropertiesPage />;
    case "pnl": return <ProfitLossPage />;
    case "periodSummaries": return <PeriodSummariesPage />;
    case "comparison": return <ComparisonPage />;
    case "monthlyTargets": return <MonthlyTargetsPage />;
    case "revenue": return <RevenuePage />;
    case "expenses": return <ExpensesPage />;
    case "oneTimeExpenses": return <OneTimeExpensesPage />;
    case "occupancy": return <OccupancyPage />;
    case "bookings": return <BookingsPage />;
    case "maintenance": return <MaintenancePage />;
    case "anomalies": return <AnomaliesPage />;
    default: return <DashboardPage />;
  }
}

export default function App() {
  const [page, setPage] = useState<PageKey>("dashboard");
  const { status } = useData();

  const [collapsed, setCollapsed] = useState(() => readPref("sidebar") === "collapsed");
  const toggleSidebar = () => {
    setCollapsed(!collapsed);
    writePref("sidebar", collapsed ? "open" : "collapsed");
  };

  return (
    <FilterProvider>
      <div className="min-h-screen flex">
        <Sidebar active={page} onNavigate={setPage} collapsed={collapsed} onToggle={toggleSidebar} />
        <div className="flex-1 min-w-0 flex flex-col">
          <Header />
          {/* ניווט אופקי למסכים קטנים */}
          <nav className="lg:hidden sticky top-0 z-30 bg-surface border-b border-line overflow-x-auto" aria-label="ניווט ראשי">
            <div className="flex gap-1 px-3 py-2 w-max">
              {NAV_ITEMS.map((it) => {
                const Icon = it.icon;
                return (
                  <button
                    key={it.key}
                    onClick={() => setPage(it.key)}
                    aria-current={page === it.key ? "page" : undefined}
                    className={`flex items-center gap-1.5 h-10 px-3 rounded-lg text-sm whitespace-nowrap transition-colors ${
                      page === it.key ? "bg-accent text-white font-medium" : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Icon size={16} />
                    {it.label}
                  </button>
                );
              })}
            </div>
          </nav>

          <main className="flex-1 min-w-0">
            <div className="px-4 py-5 sm:px-6 sm:py-6 max-w-[1440px] mx-auto space-y-6">
              {/* אזור העלאה — מוצג רק כשעדיין לא הועלה קובץ (מצב דמו) */}
              {status.source === "mock" && !status.loading && <UploadBanner />}

              {status.loading && status.lastUpdated === null ? (
                <LoadingState />
              ) : (
                <div key={page} className="fade-in">
                  <Pages page={page} />
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </FilterProvider>
  );
}
