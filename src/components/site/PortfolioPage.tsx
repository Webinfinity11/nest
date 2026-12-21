import type { Content } from "@/content/types";
import { PageShell } from "./PageShell";
import { WorkGrid, type WorkItem } from "./WorkGrid";

export function PortfolioPage({ c }: { c: Content }) {
  // Only projects with a photo are shown.
  const items: WorkItem[] = c.projects.list.flatMap((p) => (p.photo ? [{ name: p.name, scope: p.scope, photo: p.photo }] : []));
  return (
    <PageShell c={c} page="portfolio" title={c.pages.portfolio} lead={c.projects.title}>
      <WorkGrid items={items} />
    </PageShell>
  );
}
