import Link from "next/link";
import type { Content, PageId } from "@/content/types";
import { PAGES, pageHref } from "@/content/pages";
import { ScrollState } from "./ScrollState";
import { LangMenu } from "./LangMenu";
import { MobileMenu } from "./MobileMenu";

/**
 * One header for every page. At the top it is just type on the page; once the page scrolls it gathers into floating
 * pills: logo and pages on the left, the other language and the contact call on the right.
 */
export function SiteHeader({ c, page, hero = false }: { c: Content; page: PageId; hero?: boolean }) {
  const links = PAGES.map((id) => (
    <li key={id}>
      <Link href={pageHref(c.locale, id)} aria-current={id === page ? "page" : undefined} className="site-link">
        {c.pages[id]}
      </Link>
    </li>
  ));
  return (
    <>
      <ScrollState />
      {/* Holds the header's place in the flow; the header itself is fixed. */}
      <div className="site-header-space" aria-hidden />
      <header data-hero={hero ? "" : undefined} className="site-header">
        <div className="site-header-inner shell">
          <div className="site-bar">
            <Link href={pageHref(c.locale, "home")} aria-label={c.pages.home} className="site-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/brand/logo-${c.locale}-horizontal-blue.svg`} alt="Nest Group" width={c.locale === "ka" ? 785 : 844} height={105} className="h-6 w-auto" />
            </Link>
            <nav aria-label={c.nav.menu} className="site-nav">
              <ul>{links}</ul>
            </nav>
          </div>
          <div className="site-actions">
            <span className="site-wide"><LangMenu locale={c.locale} page={page} /></span>
            <Link href={`${pageHref(c.locale, "home")}#contact`} className="site-pill site-pill-dark site-cta">{c.hero.cta}</Link>
            <MobileMenu locale={c.locale} page={page} labels={c.pages} menu={c.nav.menu} close={c.nav.close}
              emailLabel={c.contact.emailLabel} phoneLabel={c.contact.phoneLabel} contact={c.shared.contact} />
          </div>
        </div>
      </header>
    </>
  );
}
