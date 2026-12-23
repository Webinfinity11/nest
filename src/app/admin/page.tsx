import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { hasDb } from "@/lib/db";
import { updatedAt } from "@/lib/content";
import { AdminBar } from "./AdminBar";
import { SECTION_TITLES } from "./schema";

const CARDS = [
  { key: "ka", href: "/admin/ka", body: "ქართული ვერსიის ყველა ტექსტი: მთავარი ბანერი, სერვისები, პროექტები, ჩვენ შესახებ, SEO." },
  { key: "en", href: "/admin/en", body: "იგივე, ინგლისური ვერსიისთვის (/en)." },
  { key: "shared", href: "/admin/shared", body: "ელფოსტა, ტელეფონები, პარტნიორებისა და კლიენტების ლოგოები. ორივე ენისთვის საერთოა." },
] as const;

export default async function AdminHome() {
  await requireAdmin();
  const db = hasDb();
  const times = db ? await updatedAt().catch(() => ({})) : {};
  const fmt = (d?: Date) => (d ? `ბოლოს შეინახა: ${new Date(d).toLocaleString("ka-GE", { timeZone: "Asia/Tbilisi" })}` : "ჯერ არ შეცვლილა (საწყისი ტექსტი)");

  return (
    <>
      <AdminBar current="/admin" />
      <main className="adm-main">
        <h1>გამარჯობა 👋</h1>
        <p className="lead">აირჩიეთ, რისი რედაქტირება გსურთ. შენახული ცვლილება საიტზე მაშინვე ჩანს.</p>
        {!db && (
          <div className="notice">
            მონაცემთა ბაზა არ არის დაკავშირებული (<code>DATABASE_URL</code>). საიტი აჩვენებს კოდში ჩაწერილ ტექსტს, შენახვა არ იმუშავებს.
          </div>
        )}
        <div className="cards">
          {CARDS.map((c) => (
            <Link key={c.key} href={c.href} className="card">
              <h2>{SECTION_TITLES[c.key]}</h2>
              <p>{c.body}</p>
              <p className="hint" style={{ marginTop: 10 }}>{fmt((times as Record<string, Date>)[c.key])}</p>
            </Link>
          ))}
          <Link href="/admin/media" className="card">
            <h2>ფოტოები</h2>
            <p>ატვირთული ფოტოების ბიბლიოთეკა. ფოტოს ატვირთვა პირდაპირ ველიდანაც შეიძლება.</p>
          </Link>
        </div>
      </main>
    </>
  );
}
