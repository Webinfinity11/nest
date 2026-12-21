import type { Content } from "@/content/types";

export function Process({ c }: { c: Content }) {
  return (
    <section id="process" className="shell py-24">
      <h2 className="title heavy">{c.process.title}</h2>
    </section>
  );
}
