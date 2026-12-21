import type { Content } from "@/content/types";

export function Partners({ c }: { c: Content }) {
  return (
    <section id="partners" className="shell py-24">
      <h2 className="title heavy">{c.partners.title}</h2>
    </section>
  );
}
