"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Store, StoreKey } from "@/lib/content";
import { discardAction, publishAction, saveDraftAction } from "../actions";
import { prune } from "../schema";
import type { PageSpec } from "../pages";
import { Fields, type Ctx } from "./Fields";
import { Preview, type PreviewHandle } from "./Preview";
import { setIn, type Locale } from "./paths";

type Status = { kind: "idle" | "saving" | "saved" | "error" | "published"; text?: string };

export function PageEditor({ spec, initial, defaults, hasDrafts, canSave }: {
  spec: PageSpec; initial: Store; defaults: Store; hasDrafts: boolean; canSave: boolean;
}) {
  const [store, setStore] = useState<Store>(initial);
  const [locale, setLocale] = useState<Locale>("ka");
  const [open, setOpen] = useState<string | null>(spec.sections[0]?.id ?? null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [unpublished, setUnpublished] = useState(hasDrafts);
  const preview = useRef<PreviewHandle>(null);

  // Edits are saved as a draft a moment after the last keystroke; the preview reloads once the draft is in.
  const pending = useRef<Set<StoreKey>>(new Set());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The newest copy for the debounced save; every edit goes through update(), which keeps it current.
  const latest = useRef(initial);

  const flush = useCallback(async () => {
    timer.current = null;
    const keys = [...pending.current];
    pending.current.clear();
    if (!keys.length) return;
    setStatus({ kind: "saving" });
    for (const key of keys) {
      const res = await saveDraftAction(key, prune(latest.current[key], defaults[key])).catch(() => ({ ok: false as const, error: "კავშირის შეცდომა" }));
      if (!res.ok) {
        setStatus({ kind: "error", text: res.error });
        return;
      }
    }
    setUnpublished(true);
    setStatus({ kind: "saved" });
    preview.current?.reload();
  }, [defaults]);

  const update = useCallback((path: (string | number)[], value: unknown) => {
    latest.current = setIn(latest.current, path, value) as Store;
    setStore(latest.current);
    if (!canSave) return;
    pending.current.add(path[0] as StoreKey);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 700);
    setStatus({ kind: "saving" });
  }, [canSave, flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (timer.current) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  async function publish() {
    if (timer.current) { clearTimeout(timer.current); await flush(); }
    setStatus({ kind: "saving", text: "ქვეყნდება…" });
    const res = await publishAction().catch(() => ({ ok: false as const, error: "კავშირის შეცდომა" }));
    if (res.ok) { setUnpublished(false); setStatus({ kind: "published" }); }
    else setStatus({ kind: "error", text: res.error });
  }

  async function discard() {
    if (!confirm("ყველა გამოუქვეყნებელი ცვლილება წაიშლება, ყველა გვერდზე. გავაგრძელო?")) return;
    if (timer.current) clearTimeout(timer.current);
    pending.current.clear();
    await discardAction();
    window.location.reload();
  }

  const ctx: Ctx = { store, defaults, locale, update, kinds: store[locale].projects.kinds };
  const statusText = {
    idle: unpublished ? "გაქვთ გამოუქვეყნებელი ცვლილებები" : "ყველაფერი გამოქვეყნებულია",
    saving: status.text ?? "ინახება…",
    saved: "მონახაზი შენახულია. საიტზე გამოჩნდება „გამოქვეყნების“ შემდეგ.",
    error: status.text ?? "შეცდომა",
    published: "გამოქვეყნდა ✓ ცვლილებები უკვე საიტზეა.",
  }[status.kind];

  return (
    <div className="edit">
      <section className="edit-side" aria-label="რედაქტორი">
        <div className="edit-head">
          <div>
            <h1 className="h1"><span className="heavy">{spec.label}</span></h1>
            <p className="muted">{spec.about}</p>
          </div>
          <div className="seg" role="group" aria-label="ენა">
            {(["ka", "en"] as const).map((l) => (
              <button key={l} type="button" aria-pressed={locale === l} onClick={() => setLocale(l)}>{l === "ka" ? "ქართული" : "English"}</button>
            ))}
          </div>
        </div>

        {!canSave && <p className="notice">მონაცემთა ბაზა არ არის დაკავშირებული: ცვლილებები ვერ შეინახება.</p>}

        <ol className="sections">
          {spec.sections.map((s, i) => {
            const isOpen = open === s.id;
            return (
              <li key={s.id} id={`sec-${s.id}`} className="sec" data-open={isOpen ? "" : undefined}>
                <button type="button" className="sec-head" aria-expanded={isOpen}
                  onClick={() => {
                    setOpen(isOpen ? null : s.id);
                    if (isOpen) return;
                    if (s.target) preview.current?.show(s.target);
                    // The section the user opened comes to the top of the editor column.
                    requestAnimationFrame(() => document.getElementById(`sec-${s.id}`)?.scrollIntoView({ block: "start", behavior: "smooth" }));
                  }}>
                  <span className="sec-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="sec-text">
                    <span className="sec-title">{s.title}</span>
                    <span className="sec-about">{s.about}</span>
                  </span>
                  <span className="sec-go">{isOpen ? "დახურვა" : "შეცვლა"}</span>
                </button>
                {isOpen && (
                  <div className="sec-body">
                    {s.note && (
                      <p className="note">{s.note.text} {s.note.href && <Link href={s.note.href}>{s.note.link}</Link>}</p>
                    )}
                    <Fields fields={s.fields} base="" ctx={ctx} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <div className="publish">
          <span className={`publish-status s-${status.kind}`} role="status">{statusText}</span>
          <div className="publish-btns">
            <button type="button" className="btn btn-ghost" onClick={discard} disabled={!unpublished || !canSave}>ცვლილებების გაუქმება</button>
            <button type="button" className="btn btn-lamp" onClick={publish} disabled={!canSave || (!unpublished && status.kind !== "saving")}>გამოქვეყნება</button>
          </div>
        </div>
      </section>

      <Preview ref={preview} src={`/preview/${locale}${spec.preview}`} target={spec.sections.find((s) => s.id === open)?.target} />
    </div>
  );
}
