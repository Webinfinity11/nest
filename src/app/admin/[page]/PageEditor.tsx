"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Store, StoreKey } from "@/lib/content";
import { discardAction, publishAction, saveDraftAction } from "../actions";
import { prune } from "../schema";
import type { PageSpec } from "../pages";
import { Fields, itemId, type Ctx } from "./Fields";
import { Preview, type PreviewHandle } from "./Preview";
import { setIn, type Locale } from "./paths";

type Status = { kind: "idle" | "saving" | "saved" | "error" | "published"; text?: string };

/** The list field a section's preview picks open (its `pick.list`), as Fields keys it. */
const listKey = (list: string) => list;

export function PageEditor({ spec, initial, defaults, hasDrafts, canSave, startSection, startItem }: {
  spec: PageSpec; initial: Store; defaults: Store; hasDrafts: boolean; canSave: boolean; startSection?: string; startItem?: number;
}) {
  const [store, setStore] = useState<Store>(initial);
  const [locale, setLocale] = useState<Locale>("ka");
  const first = spec.sections.find((s) => s.id === startSection) ?? spec.sections[0];
  const [open, setOpen] = useState<string | null>(first?.id ?? null);
  const [openItems, setOpenItems] = useState<Record<string, number | null>>(() =>
    first?.pick && startItem !== undefined ? { [listKey(first.pick.list)]: startItem } : {});
  const setOpenItem = useCallback((path: string, i: number | null) => setOpenItems((o) => ({ ...o, [path]: i })), []);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // Phones show the editor or the preview, one at a time; wider screens show both and ignore this.
  const [view, setView] = useState<"edit" | "preview">("edit");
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

  // Opened from a link with ?section=&item= (e.g. the dashboard): bring that item into view.
  useEffect(() => {
    const id = first?.pick && startItem !== undefined ? itemId(listKey(first.pick.list), startItem) : first ? `sec-${first.id}` : null;
    if (!id || (!startSection && startItem === undefined)) return;
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const ctx: Ctx = { store, defaults, locale, update, kinds: store[locale].projects.kinds, openItems, setOpenItem };

  /** Opens a section (and one of its list items), scrolls the editor to it and, unless the click came from there, the preview. */
  function openSection(id: string, item?: number, fromPreview = false) {
    const s = spec.sections.find((x) => x.id === id);
    if (!s) return;
    setOpen(id);
    if (s.pick && item !== undefined) setOpenItem(listKey(s.pick.list), item);
    if (!fromPreview && s.target) preview.current?.show(s.target);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = (s.pick && item !== undefined && document.getElementById(itemId(listKey(s.pick.list), item))) || document.getElementById(`sec-${id}`);
      el?.scrollIntoView({ block: "start", behavior: "smooth" });
      if (fromPreview && el) { el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1200); }
    }));
  }
  const statusText = {
    idle: unpublished ? "გაქვთ გამოუქვეყნებელი ცვლილებები" : "ყველაფერი გამოქვეყნებულია",
    saving: status.text ?? "ინახება…",
    saved: "მონახაზი შენახულია. საიტზე გამოჩნდება „გამოქვეყნების“ შემდეგ.",
    error: status.text ?? "შეცდომა",
    published: "გამოქვეყნდა ✓ ცვლილებები უკვე საიტზეა.",
  }[status.kind];

  return (
    <div className="edit" data-view={view}>
      <div className="mtabs" role="tablist" aria-label="ხედი">
        <button type="button" role="tab" aria-selected={view === "edit"} onClick={() => setView("edit")}>რედაქტირება</button>
        <button type="button" role="tab" aria-selected={view === "preview"} onClick={() => setView("preview")}>
          გადახედვა{unpublished ? <span className="mtabs-dot" aria-label="გამოუქვეყნებელი ცვლილებებით" /> : null}
        </button>
      </div>
      <section className="edit-side" aria-label="რედაქტორი">
        <div className="edit-head">
          <div>
            <h1 className="h1"><span className="heavy">{spec.label}</span></h1>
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
                  onClick={() => (isOpen ? setOpen(null) : openSection(s.id))}>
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

      <Preview ref={preview} src={`/preview/${locale}${spec.preview}`} target={spec.sections.find((s) => s.id === open)?.target}
        sections={spec.sections} onPick={(id, item) => { setView("edit"); openSection(id, item, true); }} />
    </div>
  );
}
