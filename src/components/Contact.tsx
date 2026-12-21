import type { Content } from "@/content/types";

export function Contact({ c }: { c: Content }) {
  return (
    <section id="contact" className="shell py-24">
      <h2 className="title heavy">{c.contact.title}</h2>
    </section>
  );
}
