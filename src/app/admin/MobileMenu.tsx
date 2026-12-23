"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Phones: a burger that opens the panel's pages and tools as a full-width list under the bar. */
export function MobileMenu({ links, current, logout }: {
  links: { id: string; href: string; label: string }[];
  current: string;
  logout: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const [at, setAt] = useState(path);
  // Close on navigation (render-time adjustment, no effect needed).
  if (at !== path) { setAt(path); setOpen(false); }

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <div className="mm">
      <button type="button" className="mm-btn" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(!open)}>
        <span className="mm-icon" data-open={open ? "" : undefined} aria-hidden><i /><i /></span>
        {open ? "დახურვა" : "მენიუ"}
      </button>
      {open && (
        <nav id="admin-menu" className="mm-panel" aria-label="მენიუ">
          <ul>
            {links.map((l) => (
              <li key={l.id}>
                <Link href={l.href} aria-current={current === l.id ? "page" : undefined}>{l.label}</Link>
              </li>
            ))}
          </ul>
          <div className="mm-foot">
            <a href="/" target="_blank" rel="noreferrer">საიტის ნახვა ↗</a>
            <form action={logout}><button>გასვლა</button></form>
          </div>
        </nav>
      )}
    </div>
  );
}
