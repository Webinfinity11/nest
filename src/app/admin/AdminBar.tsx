import Link from "next/link";
import { logout } from "./actions";
import { MENU } from "./pages";

/** The site's own header, as the panel's menu: one link per page of the site, then the panel's tools. */
export function AdminBar({ current }: { current: string }) {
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
        <Link href="/admin/media" className="bar-link" aria-current={current === "media" ? "page" : undefined}>ფოტოები</Link>
        <Link href="/admin/settings" className="bar-link" aria-current={current === "settings" ? "page" : undefined}>პარამეტრები</Link>
        <a href="/" target="_blank" rel="noreferrer" className="bar-link">საიტი ↗</a>
        <form action={logout}><button className="bar-link bar-out">გასვლა</button></form>
      </div>
    </header>
  );
}
