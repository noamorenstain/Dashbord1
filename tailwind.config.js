/** @type {import('tailwindcss').Config} */

// כל הצבעים מוגדרים כמשתני CSS ב-src/index.css (ערכים לתצוגה בהירה ולתצוגה
// כהה). כך אותן מחלקות Tailwind משמשות את שתי התצוגות בלי כפילות בקומפוננטות.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const ramp = (name, steps) => Object.fromEntries(steps.map((s) => [s, v(`${name}-${s}`)]));

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Hebrew"', "Rubik", "Heebo", "Segoe UI", "Arial", "sans-serif"],
        display: ['"Frank Ruhl Libre"', '"IBM Plex Sans Hebrew"', "Georgia", "serif"],
      },
      colors: {
        canvas: v("canvas"),
        surface: v("surface"),
        line: v("line"),
        accent: { DEFAULT: v("accent"), hover: v("accent-hover") },
        rail: { DEFAULT: v("rail"), hover: v("rail-hover"), active: v("rail-active"), text: v("rail-text"), muted: v("rail-muted") },
        slate: ramp("slate", [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
        brand: ramp("brand", [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
        emerald: ramp("emerald", [50, 100, 200, 500, 600, 700]),
        rose: ramp("rose", [50, 100, 200, 500, 600, 700]),
        amber: ramp("amber", [50, 100, 200, 500, 600, 700, 800]),
      },
      boxShadow: {
        panel: "0 1px 2px rgb(var(--shadow) / 0.05)",
        raised: "0 12px 32px -8px rgb(var(--shadow) / 0.28)",
      },
    },
  },
  plugins: [],
};
