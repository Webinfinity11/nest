import { asset } from "@/content/assets";
import type { CSSProperties } from "react";
import type { Logo } from "@/content/types";
import { MarqueeViewport } from "./MarqueeViewport";

/** Gives every logo about the same visual area, so square marks and long wordmarks weigh the same. */
const size = ({ w, h }: Logo) => {
  const ratio = w / h;
  const height = Math.min(76, 96 / Math.sqrt(ratio));
  return { "--w": `${Math.round(height * ratio)}px`, "--h": `${Math.round(height)}px` } as CSSProperties;
};

/** An endless strip of client logos: the list is rendered twice and the track slides by exactly one copy. */
export function ClientMarquee({ title, logos, id = "clients", reverse }: { title: string; logos: Logo[]; id?: string; reverse?: boolean }) {
  const row = (copy: boolean) => (
    <ul className="marquee-row" aria-hidden={copy || undefined}>
      {logos.map((logo) => (
        <li key={logo.file}>
          <span role={copy ? undefined : "img"} aria-label={copy ? undefined : logo.name} className="marquee-logo"
            style={{ ...size(logo), maskImage: `url(${asset("logos", logo.file, "png")})`, WebkitMaskImage: `url(${asset("logos", logo.file, "png")})` }} />
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-labelledby={`${id}-title`} className="clients">
      <h2 id={`${id}-title`} className="clients-title shell heavy">{title}</h2>
      <MarqueeViewport reverse={reverse}>
        <div className="marquee-track">{row(false)}{row(true)}</div>
      </MarqueeViewport>
    </section>
  );
}
