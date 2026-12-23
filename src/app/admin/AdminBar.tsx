import Link from "next/link";
import { logout } from "./actions";
import { MENU } from "./pages";
import { MobileMenu } from "./MobileMenu";

const TOOLS = [
  { id: "media", href: "/admin/media", label: "ფოტოები" },
  { id: "settings", href: "/admin/settings", label: "პარამეტრები" },
];

/** The site's own header, as the panel's menu: one link per page of the site, then the panel's tools. */
export function AdminBar({ current }: { current: string }) {
  const links = [...MENU.map((p) => ({ id: p.id, href: `/admin/${p.id}`, label: p.label })), ...TOOLS];
  return (
    <header className="bar">
      <Link href="/admin" className="bar-logo" aria-label="ადმინ პანელი">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-en-horizontal-blue.svg" alt="Nest Group" width={844} height={105} />
      </Link>
      <nav className="bar-nav" aria-label="გვერდები">
        {MENU.map((p) => (
          <Link key={p.id} href={`/admin/${p.id}`} className="bar-link" aria-current={p.id === current ? "page" : undefined}>{p.label}</Link>
        ))}
      </nav>
      <div className="bar-tools">
        {TOOLS.map((t) => (
          <Link key={t.id} href={t.href} className="bar-link" aria-current={current === t.id ? "page" : undefined}>{t.label}</Link>
        ))}
        <a href="/" target="_blank" rel="noreferrer" className="bar-link">საიტი ↗</a>
        <form action={logout}><button className="bar-link bar-out">გასვლა</button></form>
      </div>
      <MobileMenu links={links} current={current} logout={logout} />
    </header>
  );
}
