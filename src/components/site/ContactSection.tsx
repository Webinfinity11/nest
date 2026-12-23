import type { Content } from "@/content/types";
import { ScrollWords } from "./ScrollWords";

/** How to reach us: three large channels. Every "contact us" button on the site lands here. */
export function ContactSection({ c }: { c: Content }) {
  const channels = [
    { label: c.contact.emailLabel, value: c.shared.contact.email, href: `mailto:${c.shared.contact.email}`, action: c.contact.write },
    ...c.shared.contact.phones.map((p) => ({ label: c.contact.phoneLabel, value: p.display, href: p.href, action: c.contact.call })),
  ];
  return (
    <section id="contact" aria-labelledby="contact-title" className="contact">
      <div className="shell">
        <div className="contact-head">
          <h2 id="contact-title" className="contact-title heavy"><ScrollWords text={c.contact.title} /></h2>
        </div>
        <ul className="contact-tiles">
          {channels.map((ch) => (
            <li key={ch.href} className="contact-tile">
              <a href={ch.href} className="contact-tile-link">
                <span className="contact-tile-label">{ch.label}</span>
                <span className="contact-tile-value">{ch.value}</span>
                <span className="contact-tile-go">{ch.action}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
