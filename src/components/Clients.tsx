import type { Content } from "@/content/types";

export function Clients({ c }: { c: Content }) {
  return (
    <section id="clients" className="shell py-24">
      <h2 className="title heavy">{c.clients.title}</h2>
    </section>
  );
}
