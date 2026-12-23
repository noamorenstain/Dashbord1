// =============================================================
//  ThemeContext — תצוגה בהירה / כהה. העדפת תצוגה בלבד:
//  לא נוגעת בנתונים, בפילטרים או בחישובים.
// =============================================================

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { readPref, writePref } from "../lib/uiPrefs";

export type Theme = "light" | "dark";

interface ThemeCtx {
  theme: Theme;
  toggleTheme: () => void;
}

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => (readPref("theme") === "dark" ? "dark" : "light"));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    writePref("theme", theme);
  }, [theme]);

  const value = useMemo<ThemeCtx>(
    () => ({ theme, toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")) }),
    [theme]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTheme חייב להיות בתוך ThemeProvider");
  return ctx;
}
