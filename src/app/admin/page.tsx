import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { hasDb } from "@/lib/db";
import { lastPublished, loadDrafts } from "@/lib/content";
import { AdminBar } from "./AdminBar";
import { MENU } from "./pages";

export default async function AdminHome() {
  await requireAdmin();
  const db = hasDb();
  const [drafts, published] = db ? await Promise.all([loadDrafts(), lastPublished()]).catch(() => [{}, null] as const) : [{}, null];
  const pending = Object.keys(drafts).length > 0;

  return (
    <>
      <AdminBar current="" />
      <main className="home">
        <div className="home-head">
          <h1 className="display"><span className="heavy">გამარჯობა,</span> <span className="light">რას შევცვლით დღეს?</span></h1>
          <p className="lead">აირჩიეთ გვერდი. გაიხსნება მისი სექციები იმავე თანმიმდევრობით, როგორც საიტზეა, და გვერდით ცოცხალი გადახედვა.</p>
        </div>

        {!db && <p className="notice">მონაცემთა ბაზა არ არის დაკავშირებული (<code>DATABASE_URL</code>): ცვლილებები ვერ შეინახება.</p>}
        {pending && (
          <p className="notice notice-lamp">გაქვთ გამოუქვეყნებელი ცვლილებები. გახსენით ნებისმიერი გვერდი და დააჭირეთ „გამოქვეყნებას“.</p>
        )}

        <ol className="tiles">
          {MENU.map((p, i) => (
            <li key={p.id}>
              <Link href={`/admin/${p.id}`} className="tile">
                <span className="tile-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="tile-title heavy">{p.label}</span>
                <span className="tile-about">{p.about}</span>
                <span className="tile-meta">{p.sections.length} სექცია</span>
                <span className="tile-go">რედაქტირება →</span>
              </Link>
            </li>
          ))}
        </ol>

        <div className="home-more">
          <Link href="/admin/media" className="tile tile-small">
            <span className="tile-title heavy">ფოტოები</span>
            <span className="tile-about">ყველა ატვირთული ფოტო ერთ ადგილას.</span>
          </Link>
          <Link href="/admin/settings" className="tile tile-small">
            <span className="tile-title heavy">პარამეტრები</span>
            <span className="tile-about">მენიუ, Google-ში გამოჩენა, ტექნიკური წარწერები.</span>
          </Link>
        </div>

        {published && (
          <p className="muted small">ბოლო გამოქვეყნება: {new Date(published).toLocaleString("ka-GE", { timeZone: "Asia/Tbilisi" })}</p>
        )}
      </main>
    </>
  );
}
