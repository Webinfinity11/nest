import type { Content } from "@/content/types";
import { CLIENT_LOGOS, PARTNER_LOGOS } from "@/content/shared";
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
          <ClientMarquee id="partners" title={c.story.partners} logos={PARTNER_LOGOS} />
          <ClientMarquee title={c.clients.title} logos={CLIENT_LOGOS} reverse />
        </div>
      </main>
      <SiteFooter c={c} />
    </>
  );
}
