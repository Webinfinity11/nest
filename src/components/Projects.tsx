import type { Content } from "@/content/types";

export function Projects({ c }: { c: Content }) {
  return (
    <section id="projects" className="shell py-24">
      <h2 className="title heavy">{c.projects.title}</h2>
    </section>
  );
}
