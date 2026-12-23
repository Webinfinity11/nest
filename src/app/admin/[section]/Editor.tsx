"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { resetContent, saveContent } from "../actions";
import { FIXED_LISTS, HIDDEN_KEYS, READONLY_KEYS, blank, imageDir, itemShape, label, prune } from "../schema";
import { ImageField } from "./ImageField";

type Path = (string | number)[];
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

function setIn(root: unknown, path: Path, value: unknown): unknown {
  if (!path.length) return value;
  const [head, ...rest] = path;
  if (Array.isArray(root)) {
    const copy = root.slice();
    copy[head as number] = setIn(copy[head as number], rest, value);
    return copy;
  }
  const obj = (isObj(root) ? root : {}) as Obj;
  return { ...obj, [head]: setIn(obj[head as string], rest, value) };
}

/** "projects.list.3.photo": the form image fields and fixed lists are matched against. */
const dotted = (p: Path) => p.join(".");
const shapeKey = (p: Path) => p.filter((s) => typeof s === "string").join(".");

const LONG = new Set(["body", "sub", "description", "statement", "scope", "intro", "detail"]);

type Ctx = { update: (path: Path, v: unknown) => void; kinds?: Record<string, string> };

export function Editor({ sectionKey, initial, defaults, kinds, canSave }: {
  sectionKey: string; initial: unknown; defaults: unknown; kinds?: Record<string, string>; canSave: boolean;
}) {
  const [data, setData] = useState<unknown>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [status, setStatus] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const groups = useMemo(() => Object.keys(defaults as Obj).filter((k) => !HIDDEN_KEYS.has(k)), [defaults]);
  const [tab, setTab] = useState(groups[0]);
  const dirty = JSON.stringify(data) !== saved;

  const update = useCallback((path: Path, v: unknown) => {
    setData((d: unknown) => setIn(d, path, v));
    setStatus(null);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    setBusy(true);
    const clean = prune(data, defaults);
    const res = await saveContent(sectionKey, clean).catch(() => ({ ok: false as const, error: "კავშირის შეცდომა" }));
    setBusy(false);
    if (res.ok) {
      setData(clean);
      setSaved(JSON.stringify(clean));
      setStatus({ kind: "ok", text: "შენახულია ✓ საიტზე უკვე ჩანს." });
    } else setStatus({ kind: "bad", text: res.error });
  }

  async function reset() {
    if (!confirm("ამ განყოფილების ყველა ცვლილება წაიშლება და დაბრუნდება საწყისი ტექსტი. გავაგრძელო?")) return;
    setBusy(true);
    await resetContent(sectionKey);
    window.location.reload();
  }

  const ctx: Ctx = { update, kinds };
  const root = data as Obj;

  return (
    <>
      <div className="ed">
        <nav className="ed-side" aria-label="განყოფილებები">
          {groups.map((g) => (
            <button key={g} type="button" aria-current={g === tab} onClick={() => setTab(g)}>{label(g)}</button>
          ))}
        </nav>
        <section className="ed-panel">
          <h2>{label(tab)}</h2>
          <Node path={[tab]} value={root[tab]} template={(defaults as Obj)[tab]} ctx={ctx} />
        </section>
      </div>
      <div className="savebar">
        <span className={`status ${status ? status.kind : dirty ? "dirty" : ""}`}>
          {status ? status.text : dirty ? "შეუნახავი ცვლილებებია" : "ცვლილებები არ არის"}
        </span>
        <button type="button" className="btn btn-danger" onClick={reset} disabled={busy || !canSave}>საწყისზე დაბრუნება</button>
        <button type="button" className="btn" onClick={() => { setData(JSON.parse(saved)); setStatus(null); }} disabled={busy || !dirty}>გაუქმება</button>
        <button type="button" className="btn btn-primary" onClick={save} disabled={busy || !dirty || !canSave}
          title={canSave ? undefined : "მონაცემთა ბაზა არ არის დაკავშირებული"}>
          {busy ? "ინახება…" : "შენახვა"}
        </button>
      </div>
    </>
  );
}

function Node({ path, value, template, ctx, required }: { path: Path; value: unknown; template: unknown; ctx: Ctx; required?: Set<string> }) {
  const key = String(path[path.length - 1]);
  const img = imageDir(dotted(path));

  if (img) return <ImageField value={String(value ?? "")} dir={img.dir} ext={img.ext} hint={img.hint} logo={img.dir === "logos"}
    optional={required !== undefined && !required.has(key)}
    onChange={(v) => ctx.update(path, v)}
    onDims={(w, h) => { ctx.update([...path.slice(0, -1), "w"], w); ctx.update([...path.slice(0, -1), "h"], h); }} />;

  if (key === "kinds" && Array.isArray(value) && ctx.kinds) {
    const set = new Set(value as string[]);
    return (
      <div className="chips">
        {Object.entries(ctx.kinds).map(([k, name]) => (
          <label key={k} className="check">
            <input type="checkbox" checked={set.has(k)} onChange={(e) => {
              const next = new Set(set);
              if (e.target.checked) next.add(k); else next.delete(k);
              ctx.update(path, Object.keys(ctx.kinds!).filter((x) => next.has(x)));
            }} />
            {name}
          </label>
        ))}
      </div>
    );
  }

  if (typeof template === "boolean" || typeof value === "boolean")
    return <label className="check"><input type="checkbox" checked={Boolean(value)} onChange={(e) => ctx.update(path, e.target.checked)} /> კი</label>;

  if (typeof template === "number")
    return <input className="in" type="number" value={Number(value ?? 0)} onChange={(e) => ctx.update(path, Number(e.target.value))} style={{ maxWidth: 160 }} />;

  if (typeof template === "string") {
    const text = String(value ?? "");
    if (READONLY_KEYS.has(key)) return <input className="in" value={text} readOnly title="ეს ველი კოდთანაა მიბმული და არ იცვლება" />;
    return LONG.has(key) || text.length > 90 || text.includes("\n")
      ? <textarea className="ta" value={text} onChange={(e) => ctx.update(path, e.target.value)} rows={3} />
      : <input className="in" value={text} onChange={(e) => ctx.update(path, e.target.value)} />;
  }

  if (Array.isArray(template)) return <ListNode path={path} value={Array.isArray(value) ? value : []} template={template} ctx={ctx} />;

  if (isObj(template)) {
    const obj = (isObj(value) ? value : {}) as Obj;
    const keys = Object.keys(template).filter((k) => !HIDDEN_KEYS.has(k));
    return (
      <>
        {keys.map((k) => {
          const child = template[k];
          const nested = isObj(child) || Array.isArray(child);
          const v = k in obj ? obj[k] : blank(child);
          return nested ? (
            <fieldset key={k} className="group">
              <legend>{label(k, shapeKey([...path, k]))}</legend>
              <Node path={[...path, k]} value={v} template={child} ctx={ctx} />
            </fieldset>
          ) : (
            <div key={k} className="f">
              <span className="f-label">{label(k, shapeKey([...path, k]))}{required && !required.has(k) ? " (არასავალდებულო)" : ""}</span>
              <Node path={[...path, k]} value={v} template={child} ctx={ctx} required={required} />
            </div>
          );
        })}
      </>
    );
  }
  return null;
}

function titleOf(item: unknown, i: number): string {
  if (typeof item === "string") return item || `#${i + 1}`;
  if (isObj(item)) for (const k of ["name", "heading", "title", "display", "file"]) if (typeof item[k] === "string" && item[k]) return `${i + 1}. ${item[k]}`;
  return `#${i + 1}`;
}

function ListNode({ path, value, template, ctx }: { path: Path; value: unknown[]; template: unknown[]; ctx: Ctx }) {
  const { template: itemTemplate, required } = useMemo(() => itemShape(template), [template]);
  const fixed = FIXED_LISTS.has(shapeKey(path));
  const [open, setOpen] = useState<Set<number>>(() => new Set(value.length <= 3 ? value.map((_, i) => i) : []));

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = value.slice();
    [next[i], next[j]] = [next[j], next[i]];
    ctx.update(path, next);
    setOpen((o) => { const n = new Set(o); const a = n.has(i), b = n.has(j); n.delete(i); n.delete(j); if (a) n.add(j); if (b) n.add(i); return n; });
  };
  const remove = (i: number) => {
    if (!confirm(`წავშალო „${titleOf(value[i], i)}“?`)) return;
    ctx.update(path, value.filter((_, k) => k !== i));
    setOpen((o) => new Set([...o].filter((k) => k !== i).map((k) => (k > i ? k - 1 : k))));
  };
  const add = () => {
    ctx.update(path, [...value, blank(itemTemplate)]);
    setOpen((o) => new Set(o).add(value.length));
  };

  const controls = (i: number) => !fixed && (
    <>
      <button type="button" className="btn btn-sm btn-icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label="ზემოთ">↑</button>
      <button type="button" className="btn btn-sm btn-icon" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="ქვემოთ">↓</button>
      <button type="button" className="btn btn-sm btn-icon btn-danger" onClick={() => remove(i)} aria-label="წაშლა">✕</button>
    </>
  );

  const primitive = !isObj(itemTemplate);
  return (
    <div className="list">
      {value.map((item, i) =>
        primitive ? (
          <div key={i} className="row-str">
            <Node path={[...path, i]} value={item} template={itemTemplate} ctx={ctx} />
            {controls(i)}
          </div>
        ) : (
          <div key={i} className="item" data-closed={open.has(i) ? undefined : ""}>
            <div className="item-head">
              <span className="t" onClick={() => setOpen((o) => { const n = new Set(o); if (n.has(i)) n.delete(i); else n.add(i); return n; })}>
                {open.has(i) ? "▾" : "▸"} {titleOf(item, i)}
              </span>
              {controls(i)}
            </div>
            {open.has(i) && (
              <div className="item-body">
                <Node path={[...path, i]} value={item} template={itemTemplate} ctx={ctx} required={required} />
              </div>
            )}
          </div>
        ),
      )}
      {!fixed && itemTemplate !== undefined && (
        <div><button type="button" className="btn btn-sm" onClick={add}>+ დამატება</button></div>
      )}
    </div>
  );
}

