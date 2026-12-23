import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/** חלון פירוט מעל העמוד. נסגר ב-Escape, בלחיצה על הרקע או בכפתור הסגירה */
export function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const titleId = useId();

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    boxRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !boxRef.current) return;
      // הפוקוס נשאר בתוך החלון
      const items = boxRef.current.querySelectorAll<HTMLElement>("button, input, select, summary, [href], [tabindex='0']");
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === boxRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-black/50 fade-in"
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault(); // הפוקוס חוזר לכרטיס שפתח את החלון
        onClose();
      }}
    >
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="dialog-in w-full max-w-5xl max-h-[94vh] sm:max-h-[88vh] flex flex-col bg-surface text-slate-700 rounded-t-2xl sm:rounded-2xl shadow-raised outline-none"
      >
        <div className="shrink-0 flex items-start justify-between gap-4 px-4 sm:px-6 py-4 border-b border-line">
          <div className="min-w-0">
            <h2 id={titleId} className="font-display font-bold text-xl text-slate-800">{title}</h2>
            {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="סגירה" className="btn !px-0 w-10 shrink-0">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-4 sm:px-6 py-5 space-y-7">{children}</div>
      </div>
    </div>,
    document.body
  );
}
