import Link from "next/link";
import { logout } from "./actions";
import { SECTION_TITLES } from "./schema";

const LINKS = [
  { href: "/admin", label: "მთავარი" },
  { href: "/admin/ka", label: SECTION_TITLES.ka },
  { href: "/admin/en", label: SECTION_TITLES.en },
  { href: "/admin/shared", label: SECTION_TITLES.shared },
  { href: "/admin/media", label: "ფოტოები" },
];

export function AdminBar({ current }: { current: string }) {
  return (
    <header className="adm-bar">
      <Link href="/admin" className="brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mark-white.svg" alt="" width={22} height={22} />
        ადმინი
      </Link>
      <nav>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={l.href === current ? "page" : undefined}>{l.label}</Link>
        ))}
      </nav>
      <span className="spacer" />
      <a href="/" target="_blank" rel="noreferrer">საიტის ნახვა ↗</a>
      <form action={logout}><button>გასვლა</button></form>
    </header>
  );
}
