import type { Locale, PageId } from "./types";

export const PAGES: PageId[] = ["home", "about", "services", "portfolio", "contact"];

const SLUG: Record<Exclude<PageId, "contact">, string> = { home: "", about: "/about", portfolio: "/portfolio", services: "/services" };

/** Georgian lives at the root, English under /en; every page has the same slug in both. Contact is a section of home, not a page. */
export function pageHref(locale: Locale, page: PageId): string {
  if (page === "contact") return `${pageHref(locale, "home")}#contact`;
  return (locale === "en" ? "/en" : "") + SLUG[page] || "/";
}
