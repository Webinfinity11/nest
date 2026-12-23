import type { Content } from "@/content/types";
import { PageShell } from "./PageShell";
import { WorkGrid, type WorkItem } from "./WorkGrid";

export function PortfolioPage({ c }: { c: Content }) {
  // Only projects with a photo are shown; each opens in a popup with its description and gallery.
  const items: WorkItem[] = c.projects.list.flatMap((p, index) => (p.photo ? [{ index, project: { ...p, photo: p.photo } }] : []));
  const p = c.projects;
  return (
    <PageShell c={c} page="portfolio" title={c.pages.portfolio} lead={p.title}>
      <WorkGrid items={items} open={p.open} labels={{ kinds: p.kinds, subcontractor: p.subcontractor, close: c.nav.close, prev: p.prev, next: p.next }} />
    </PageShell>
  );
}
