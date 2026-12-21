import type { Content, PageId } from "@/content/types";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

/** Inner pages: the shared header, a page title and the page's own content. */
export function PageShell({ c, page, title, lead, children }: { c: Content; page: PageId; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader c={c} page={page} />
      <main id="main" className="shell page">
        <h1 className="title max-w-[22ch]">{title}</h1>
        {lead && <p className="lead mt-6 max-w-[52ch] text-slate">{lead}</p>}
        <div className="page-body">{children}</div>
      </main>
      <SiteFooter c={c} />
    </>
  );
}
