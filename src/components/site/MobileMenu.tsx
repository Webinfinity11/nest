"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Locale, PageId, Shared } from "@/content/types";
import { PAGES, pageHref } from "@/content/pages";
import { LANGS } from "./LangMenu";

type Props = {
  locale: Locale;
  page: PageId;
  labels: Record<PageId, string>;
  menu: string;
  close: string;
  emailLabel: string;
  phoneLabel: string;
  contact: Shared["contact"];
};

/**
 * Narrow screens: a burger that turns into a cross and drops a full-screen navy panel over the page.
 * The panel wipes down from the top, then the page links rise in one after another, then the
 * languages and contacts. Everything is a CSS transition on `data-open`, so a quick re-tap reverses
 * from wherever it is instead of restarting.
 */
export function MobileMenu({ locale, page, labels, menu, close, emailLabel, phoneLabel, contact }: Props) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    html.toggleAttribute("data-menu-open", open);
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    // The panel only exists below the desktop breakpoint; widening the window closes it.
    const wide = window.matchMedia("(min-width: 1200px)");
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener("keydown", esc);
    wide.addEventListener("change", onWide);
    return () => {
      html.removeAttribute("data-menu-open");
      document.removeEventListener("keydown", esc);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  const shut = () => setOpen(false);
  let i = 0;

  return (
    <div className="mm">
      <button ref={button} type="button" className="mm-burger" aria-expanded={open} aria-controls="mobile-menu"
        aria-label={open ? close : menu} onClick={() => setOpen((v) => !v)}>
        <span aria-hidden className="mm-line" />
        <span aria-hidden className="mm-line" />
      </button>

      <div ref={panel} id="mobile-menu" className="mm-panel" data-open={open ? "" : undefined} aria-hidden={!open} inert={!open}>
        <nav aria-label={menu} className="mm-body">
          <ul className="mm-links">
            {PAGES.map((id) => (
              <li key={id} className="mm-item">
                <Link href={pageHref(locale, id)} aria-current={id === page ? "page" : undefined} onClick={shut}
                  className="mm-link heavy" style={{ "--i": i++ } as React.CSSProperties}>
                  {labels[id]}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mm-foot" style={{ "--i": i } as React.CSSProperties}>
            <ul className="mm-langs">
              {LANGS.map((l) => (
                <li key={l.id}>
                  <Link href={pageHref(l.id, page)} hrefLang={l.id} aria-current={l.id === locale ? "true" : undefined}
                    onClick={shut} className="mm-lang">{l.short}</Link>
                </li>
              ))}
            </ul>
            <dl className="mm-contacts">
              <div>
                <dt>{emailLabel}</dt>
                <dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd>
              </div>
              <div>
                <dt>{phoneLabel}</dt>
                <dd>{contact.phones.map((p) => <a key={p.href} href={p.href}>{p.display}</a>)}</dd>
              </div>
            </dl>
          </div>
        </nav>
      </div>
    </div>
  );
}
