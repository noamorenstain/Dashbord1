import React from "react";
import { Building2, PanelRightClose, PanelRightOpen } from "lucide-react";
import { NAV_ITEMS, PageKey } from "./nav";
import { useData } from "../../data/DataContext";

/** תפריט צד ימני (RTL), ניתן לכיווץ לסרגל אייקונים */
export function Sidebar({
  active,
  onNavigate,
  collapsed,
  onToggle,
}: {
  active: PageKey;
  onNavigate: (k: PageKey) => void;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const { status } = useData();
  const demo = status.source === "mock";
  const statusText = demo ? "נתוני דמו פעילים" : "נתונים אמיתיים";

  return (
    <aside
      className={`${collapsed ? "w-[72px]" : "w-60"} shrink-0 sticky top-0 h-screen bg-rail text-rail-text hidden lg:flex flex-col transition-[width] duration-200`}
    >
      <div className={`h-16 shrink-0 flex items-center gap-3 ${collapsed ? "justify-center" : "px-5"}`}>
        <Building2 size={24} className="shrink-0 text-white" />
        {!collapsed && <span className="font-display font-bold text-lg leading-tight text-white whitespace-nowrap">נכסי אירוח באירופה</span>}
      </div>

      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-3" aria-label="ניווט ראשי">
        <ul>
          {NAV_ITEMS.map((item, i) => {
            const Icon = item.icon;
            const isActive = active === item.key;
            return (
              <li key={item.key}>
                {item.group &&
                  (collapsed ? (
                    i > 0 && <hr className="my-2 mx-2 border-rail-active" />
                  ) : (
                    <p className="px-3 pt-4 pb-1.5 text-xs text-rail-muted">{item.group}</p>
                  ))}
                <button
                  onClick={() => onNavigate(item.key)}
                  title={collapsed ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                  className={`w-full flex items-center gap-3 h-10 rounded-lg text-sm whitespace-nowrap transition-colors ${
                    collapsed ? "justify-center" : "px-3"
                  } ${isActive ? "bg-rail-active text-white font-semibold" : "hover:bg-rail-hover hover:text-white"}`}
                >
                  <Icon size={18} className="shrink-0" />
                  {!collapsed && item.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-rail-active p-3 space-y-1">
        <div
          title={statusText}
          className={`flex items-center gap-3 h-9 text-xs text-rail-muted ${collapsed ? "justify-center" : "px-3"}`}
        >
          <span className={`w-2 h-2 shrink-0 rounded-full ${demo ? "bg-amber-500" : "bg-emerald-500"}`} />
          {!collapsed && statusText}
        </div>
        <button
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "הרחבת התפריט" : "כיווץ התפריט"}
          title={collapsed ? "הרחבת התפריט" : undefined}
          className={`w-full flex items-center gap-3 h-9 rounded-lg text-sm hover:bg-rail-hover hover:text-white transition-colors ${collapsed ? "justify-center" : "px-3"}`}
        >
          {collapsed ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}
          {!collapsed && "כיווץ התפריט"}
        </button>
      </div>
    </aside>
  );
}
