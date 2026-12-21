import type { Content } from "@/content/types";

export function Nav({ c }: { c: Content }) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 h-[72px]">
      <a href="#main" className="sr-only focus:not-sr-only">{c.nav.skip}</a>
    </header>
  );
}
