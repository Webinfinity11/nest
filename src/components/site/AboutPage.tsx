import type { Content } from "@/content/types";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { StoryChapter } from "./StoryChapter";
import { ClientMarquee } from "./ClientMarquee";

export function AboutPage({ c }: { c: Content }) {
  return (
    <>
      <SiteHeader c={c} page="about" />
      <main id="main" className="story">
        {c.story.chapters.map((ch, i) => <StoryChapter key={ch.image} chapter={ch} first={i === 0} />)}
        <div className="story-logos">
          <ClientMarquee id="partners" title={c.story.partners} logos={c.shared.partners} />
          <ClientMarquee title={c.clients.title} logos={c.shared.clients} reverse />
        </div>
      </main>
      <SiteFooter c={c} />
    </>
  );
}
