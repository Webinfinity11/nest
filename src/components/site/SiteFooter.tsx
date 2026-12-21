import Link from "next/link";
import type { Content } from "@/content/types";
import { CONTACT } from "@/content/shared";
import { PAGES, pageHref } from "@/content/pages";

/**
 * Shared footer: an inset black panel lit by two soft navy glows under a fine dot screen. Brand on the left, where to
 * go and how to reach us on the right, ending in a pill that writes to us.
 */
export function SiteFooter({ c }: { c: Content }) {
  return (
    <footer className="foot">
      <div className="foot-panel">
        <div className="foot-grid">
          <div className="foot-brand">
            <Link href={pageHref(c.locale, "home")} aria-label={c.pages.home} className="foot-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/brand/logo-${c.locale}-horizontal-white.svg`} alt="Nest Group" width={c.locale === "ka" ? 785 : 844} height={105} loading="lazy" decoding="async" />
            </Link>
            <div className="foot-legal">
              <p>© {new Date().getFullYear()} Nest Group · {c.footer.rights}</p>
            </div>
          </div>
          <div className="foot-main">
            <div className="foot-cols">
              <nav aria-label={c.footer.nav} className="foot-col">
                <h2>{c.footer.nav}</h2>
                <ul>{PAGES.map((id) => <li key={id}><Link href={pageHref(c.locale, id)} className="foot-link">{c.pages[id]}</Link></li>)}</ul>
              </nav>
              <div className="foot-col">
                <h2>{c.pages.about}</h2>
                <p className="foot-motto">{c.footer.motto.map((line) => <span key={line}>{line}</span>)}</p>
              </div>
              <div className="foot-col">
                <h2>{c.contact.phoneLabel}</h2>
                <ul>{CONTACT.phones.map((p) => <li key={p.href}><a href={p.href} className="foot-link">{p.display}</a></li>)}</ul>
              </div>
            </div>
            <div className="foot-write">
              <h2>{c.contact.emailLabel}</h2>
              <a href={`mailto:${CONTACT.email}`} className="foot-pill">
                <span className="foot-pill-text">{CONTACT.email}</span>
                <span className="foot-pill-btn">{c.hero.cta}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
