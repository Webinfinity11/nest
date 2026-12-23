import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { hasDb } from "@/lib/db";
import { DEFAULTS, lastPublished, loadDrafts, loadPreviewStore, type StoreKey } from "@/lib/content";
import { listMedia } from "@/lib/media";
import { asset } from "@/content/assets";
import { AdminBar } from "./AdminBar";
import { MENU } from "./pages";
import { PublishNow } from "./PublishNow";

const KEY_NAMES: Record<StoreKey, string> = { ka: "ქართული ტექსტები", en: "ინგლისური ტექსტები", shared: "კონტაქტი, ლოგოები და ფოტოები" };
const fmt = (d: Date) => new Date(d).toLocaleString("ka-GE", { timeZone: "Asia/Tbilisi", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export default async function Dashboard() {
  await requireAdmin();
  const db = hasDb();
  const [store, drafts, published, media] = db
    ? await Promise.all([loadPreviewStore(), loadDrafts(), lastPublished(), listMedia()]).catch(() => [DEFAULTS, {}, null, []] as const)
    : ([DEFAULTS, {}, null, []] as const);

  const ka = store.ka;
  const projects = ka.projects.list;
  const shown = projects.filter((p) => p.photo).length;
  const pending = Object.keys(drafts) as StoreKey[];
  const today = new Date().toLocaleDateString("ka-GE", { timeZone: "Asia/Tbilisi", weekday: "long", day: "numeric", month: "long" });

  const stats = [
    { label: "პროექტები", value: projects.length, sub: `${shown} ჩანს საიტზე`, href: "/admin/portfolio?section=projects" },
    { label: "სერვისები", value: ka.services.list.length, sub: "სერვისების გვერდზე", href: "/admin/services?section=list" },
    { label: "ლოგოები", value: store.shared.clients.length + store.shared.partners.length, sub: `${store.shared.clients.length} კლიენტი · ${store.shared.partners.length} პარტნიორი`, href: "/admin/about?section=partners" },
    { label: "ატვირთული ფოტოები", value: media.length, sub: "ბიბლიოთეკაში", href: "/admin/media" },
  ];

  const actions = [
    { label: "პროექტის დამატება", about: "ახალი პროექტი ფოტოებით და აღწერით", href: "/admin/portfolio?section=projects" },
    { label: "ფოტოების ატვირთვა", about: "ბიბლიოთეკაში, შემდეგ ნებისმიერ ველში", href: "/admin/media" },
    { label: "მთავარი ბანერი", about: "სათაური, ტექსტი, სახლის ფოტო", href: "/admin/home?section=hero" },
    { label: "Google-ში გამოჩენა", about: "საიტის სათაური და აღწერა", href: "/admin/settings?section=seo" },
  ];

  return (
    <>
      <AdminBar current="" />
      <main className="dash">
        <header className="dash-head">
          <div>
            <p className="dash-date">{today}</p>
            <h1 className="dash-title"><span className="heavy">მართვის</span> <span className="light">პანელი</span></h1>
          </div>
          <div className="dash-head-btns">
            <a href="/" target="_blank" rel="noreferrer" className="btn btn-ghost">საიტის ნახვა ↗</a>
            <Link href="/admin/portfolio?section=projects" className="btn btn-ink">+ ახალი პროექტი</Link>
          </div>
        </header>

        {!db && <p className="notice">მონაცემთა ბაზა არ არის დაკავშირებული (<code>DATABASE_URL</code>): ცვლილებები ვერ შეინახება.</p>}

        <section className={`dash-status${pending.length ? " is-pending" : ""}`} aria-label="საიტის სტატუსი">
          <span className="dash-status-dot" aria-hidden />
          <div className="dash-status-text">
            {pending.length ? (
              <>
                <strong>გაქვთ გამოუქვეყნებელი ცვლილებები</strong>
                <span>{pending.map((k) => KEY_NAMES[k]).join(" · ")}. საიტზე გამოჩნდება გამოქვეყნების შემდეგ.</span>
              </>
            ) : (
              <>
                <strong>საიტი განახლებულია</strong>
                <span>{published ? `ბოლო გამოქვეყნება: ${fmt(published)}` : "საიტზე საწყისი ტექსტია, ჯერ არაფერი შეცვლილა."}</span>
              </>
            )}
          </div>
          {pending.length > 0 && <PublishNow />}
        </section>

        <section className="kpis" aria-label="სტატისტიკა">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className="kpi">
              <span className="kpi-label">{s.label}</span>
              <span className="kpi-value heavy">{s.value}</span>
              <span className="kpi-sub">{s.sub}</span>
            </Link>
          ))}
        </section>

        <div className="dash-grid">
          <section className="panel" aria-labelledby="dash-projects">
            <div className="panel-head">
              <h2 id="dash-projects">პროექტები</h2>
              <Link href="/admin/portfolio?section=projects" className="panel-link">ყველა {projects.length} →</Link>
            </div>
            <ul className="rows">
              {projects.slice(0, 7).map((p, i) => (
                <li key={`${p.name}-${i}`}>
                  <Link href={`/admin/portfolio?section=projects&item=${i}`} className="row">
                    {p.photo
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={asset("portfolio", p.photo)} alt="" className="row-thumb" loading="lazy" />
                      : <span className="row-thumb row-thumb-empty">ფოტო</span>}
                    <span className="row-main">
                      <span className="row-title">{p.name}</span>
                      <span className="row-sub">{p.kinds.map((k) => ka.projects.kinds[k]).join(" · ") || p.scope}</span>
                    </span>
                    <span className={`badge${p.photo ? " badge-ok" : ""}`}>{p.photo ? "ჩანს საიტზე" : "ფოტო აკლია"}</span>
                    <span className="row-go">შეცვლა</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <div className="dash-side">
            <section className="panel" aria-labelledby="dash-actions">
              <div className="panel-head"><h2 id="dash-actions">სწრაფი მოქმედებები</h2></div>
              <ul className="actions">
                {actions.map((a) => (
                  <li key={a.label}>
                    <Link href={a.href} className="action">
                      <span className="action-title">{a.label}</span>
                      <span className="action-about">{a.about}</span>
                      <span className="action-go" aria-hidden>→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel" aria-labelledby="dash-contact">
              <div className="panel-head">
                <h2 id="dash-contact">კონტაქტი საიტზე</h2>
                <Link href="/admin/contact" className="panel-link">შეცვლა →</Link>
              </div>
              <dl className="facts">
                <dt>ელფოსტა</dt><dd>{store.shared.contact.email}</dd>
                <dt>ტელეფონი</dt><dd>{store.shared.contact.phones.map((p) => <span key={p.href}>{p.display}</span>)}</dd>
              </dl>
            </section>
          </div>
        </div>

        <section className="panel" aria-labelledby="dash-pages">
          <div className="panel-head"><h2 id="dash-pages">საიტის გვერდები</h2></div>
          <ul className="pages">
            {MENU.map((p, i) => (
              <li key={p.id}>
                <Link href={`/admin/${p.id}`} className="pagecard">
                  <span className="pagecard-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="pagecard-title heavy">{p.label}</span>
                  <span className="pagecard-secs">{p.sections.map((s) => s.title).join(" · ")}</span>
                  <span className="pagecard-go">რედაქტირება →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
