import type { Content } from "@/content/types";
import { Intro } from "./intro/Intro";
import { SiteHeader } from "./site/SiteHeader";
import { ShuffleGrid } from "./site/ShuffleGrid";
import { ClientMarquee } from "./site/ClientMarquee";
import { ServiceStack } from "./site/ServiceStack";
import { ProjectCube } from "./site/ProjectCube";
import { ContactSection } from "./site/ContactSection";
import { SiteFooter } from "./site/SiteFooter";
import { pageHref } from "@/content/pages";
import { asset } from "@/content/assets";
import Link from "next/link";

/** Restarted step by step with the owner: preloader first, then each section. */
export function Home({ c }: { c: Content }) {
  const [, lead, rest] = c.hero.title.match(/^(.+?[,.])\s+(.*)$/) ?? [null, c.hero.title, ""];
  return (
    <>
      <Intro label={c.preloader.label} motto={c.footer.motto} />
      <main id="main" className="hero relative isolate flex min-h-svh flex-col">
        <SiteHeader c={c} page="home" hero />
        {/* Copy and house share one grid inside the page margins: the house on the bottom edge, the copy centred beside it. */}
        <div className="hero-body shell">
          <div className="hero-copy">
            <h1 data-hero className="display max-w-[16ch] md:max-w-[20ch]"><span className="heavy">{lead}</span> <span className="light">{rest}</span></h1>
            <p data-hero className="lead mt-8 max-w-[42ch] text-slate">{c.hero.sub}</p>
            <div data-hero className="mt-9">
              <a href="#contact" className="cta cut-tr heavy inline-block bg-navy px-8 py-[1.1rem] text-[1.0625rem] text-paper whitespace-nowrap">{c.hero.cta}</a>
            </div>
          </div>
          <div className="hero-house" tabIndex={0} aria-label={c.hero.servicesLabel}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("hero", c.shared.heroImage)} alt="" width={876} height={806} fetchPriority="high" className="hero-art" />
            {/* Each system is marked where it lives in the house; all names open together on hover, focus or tap. */}
            <ul className="hero-spots">
              {c.hero.services.map(({ id, name, detail }) => (
                <li key={id} className="hero-spot" data-service={id}>
                  <span className="hero-spot-dot" aria-hidden />
                  <span className="hero-tag">
                    <span className="hero-tag-body">
                      <strong>{name}</strong>
                      {detail && <span>{detail}</span>}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
      <section aria-labelledby="about-title" className="about shell">
        <div className="about-copy">
          <h2 id="about-title" className="title heavy">{c.about.statement}</h2>
          <p className="lead mt-7 max-w-[46ch] text-slate">{c.about.body}</p>
          <Link href={pageHref(c.locale, "about")} className="cta cut-tr heavy mt-10 inline-block bg-navy px-8 py-[1.1rem] text-[1.0625rem] text-paper whitespace-nowrap">{c.about.more}</Link>
        </div>
        <ShuffleGrid key={c.shared.aboutPhotos.join("|")} photos={c.shared.aboutPhotos} />
      </section>
      <ClientMarquee title={c.clients.title} logos={c.shared.clients} />
      <ServiceStack s={c.services} />
      <ProjectCube
        locale={c.locale}
        title={c.projects.title}
        kinds={c.projects.kinds}
        prev={c.projects.prev}
        next={c.projects.next}
        more={c.projects.more}
        projects={c.projects.list.filter((p) => p.photo)}
      />
      <ContactSection c={c} />
      <SiteFooter c={c} />
    </>
  );
}
