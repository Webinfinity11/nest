import { asset } from "@/content/assets";
import type { Content } from "@/content/types";
import { PageShell } from "./PageShell";

export function ServicesPage({ c }: { c: Content }) {
  const s = c.services;
  return (
    <PageShell c={c} page="services" title={s.title} lead={s.intro}>
      <ul className="svc-grid">
        {s.list.map((item, i) => (
          <li key={item.photo} className="svc-card" data-wide={i === 0 ? "" : undefined}>
            <div className="svc-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={asset("services", item.photo)}
                alt=""
                width={1280}
                height={800}
                loading={i < 2 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : undefined}
                decoding="async"
                className="svc-photo"
              />
            </div>
            <div className="svc-copy">
              <h2 className="svc-name heavy">{item.name}</h2>
              <p className="svc-sub">{item.sub}</p>
              <p className="svc-body">{item.body}</p>
              <h3 className="svc-label heavy">{s.pointsLabel}</h3>
              <ul className="svc-points">
                {item.points.map((pt) => <li key={pt}>{pt}</li>)}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
