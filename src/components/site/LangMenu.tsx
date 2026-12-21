"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Locale, PageId } from "@/content/types";
import { pageHref } from "@/content/pages";

export const LANGS: { id: Locale; short: string; name: string }[] = [
  { id: "ka", short: "ქართ", name: "ქართული" },
  { id: "en", short: "ENG", name: "English" },
];

/** Language picker: a pill showing the current language that opens a small panel with both. */
export function LangMenu({ locale, page }: { locale: Locale; page: PageId }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const current = LANGS.find((l) => l.id === locale)!;

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div ref={root} className="lang" data-open={open ? "" : undefined}>
      <button type="button" className="lang-trigger" aria-expanded={open} aria-haspopup="true"
        aria-label={locale === "ka" ? `ენა: ${current.name}` : `Language: ${current.name}`} onClick={() => setOpen((o) => !o)}>
        <svg width="19" height="19" viewBox="0 0 256 256" fill="currentColor" aria-hidden>
          <path d="M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm83.13,96H179.56a144.3,144.3,0,0,0-21.35-66.36A84.22,84.22,0,0,1,211.13,116ZM128,207c-9.36-10.81-24.46-33.13-27.45-67h54.94a119.74,119.74,0,0,1-17.11,52.77A108.61,108.61,0,0,1,128,207Zm-27.45-91a119.74,119.74,0,0,1,17.11-52.77A108.61,108.61,0,0,1,128,49c9.36,10.81,24.46,33.13,27.45,67ZM97.79,49.64A144.3,144.3,0,0,0,76.44,116H44.87A84.22,84.22,0,0,1,97.79,49.64ZM44.87,140H76.44a144.3,144.3,0,0,0,21.35,66.36A84.22,84.22,0,0,1,44.87,140Zm113.34,66.36A144.3,144.3,0,0,0,179.56,140h31.57A84.22,84.22,0,0,1,158.21,206.36Z" />
        </svg>
        {current.short}
        <svg className="lang-caret" width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <path d="M2 3.75 5 6.75 8 3.75" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <ul className="lang-panel" inert={!open}>
        {LANGS.map((l) => (
          <li key={l.id}>
            <Link href={pageHref(l.id, page)} hrefLang={l.id} lang={l.id} aria-current={l.id === locale ? "true" : undefined}
              className="lang-option" onClick={() => setOpen(false)}>
              {l.short}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
