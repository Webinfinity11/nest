import type { Content } from "@/content/types";

export function Footer({ c }: { c: Content }) {
  return <footer className="shell py-12 bg-ink relative z-10">{c.footer.rights}</footer>;
}
