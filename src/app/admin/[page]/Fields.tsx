"use client";

import { useId } from "react";
import type { Store } from "@/lib/content";
import type { Field } from "../pages";
import { blank, itemShape } from "../schema";
import { ImageField } from "../ImageField";
import { GalleryField } from "./GalleryField";
import { getIn, resolve } from "./paths";

export type Ctx = {
  store: Store;
  defaults: Store;
  locale: "ka" | "en";
  update: (path: (string | number)[], value: unknown) => void;
  kinds: Record<string, string>;
  /** Which item of each list is open, by field path; lifted here so a click in the preview can open one. */
  openItems: Record<string, number | null>;
  setOpenItem: (path: string, index: number | null) => void;
};

/** DOM id of a list item, so the editor can scroll to it. */
export const itemId = (path: string, i: number) => `item-${path.replace(/[^a-zA-Z0-9]/g, "-")}-${i}`;

const join = (base: string, path: string) => (base ? `${base}.${path}` : path);

export function Fields({ fields, base, ctx }: { fields: Field[]; base: string; ctx: Ctx }) {
  return (
    <div className="fields">
      {fields.map((f) => <FieldView key={f.path} field={f} path={join(base, f.path)} ctx={ctx} />)}
    </div>
  );
}

function Label({ text, hint, htmlFor }: { text: string; hint?: string; htmlFor?: string }) {
  return (
    <div className="lbl">
      <label htmlFor={htmlFor}>{text}</label>
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

function FieldView({ field, path, ctx }: { field: Field; path: string; ctx: Ctx }) {
  const id = useId();
  const at = resolve(path, ctx.locale);
  const value = getIn(ctx.store, at);
  const set = (v: unknown) => ctx.update(at, v);

  switch (field.type) {
    case "text": {
      const text = String(value ?? "");
      return (
        <div className="field">
          <Label text={field.label} hint={field.hint} htmlFor={id} />
          {field.long
            ? <textarea id={id} className="input area" value={text} rows={3} onChange={(e) => set(e.target.value)} />
            : <input id={id} className="input" value={text} onChange={(e) => set(e.target.value)} />}
        </div>
      );
    }
    case "phone": {
      const text = String(value ?? "");
      return (
        <div className="field">
          <Label text={field.label} htmlFor={id} />
          <input id={id} className="input" value={text} inputMode="tel" onChange={(e) => {
            const display = e.target.value;
            set(display);
            // The call link follows the number as shown.
            ctx.update([...at.slice(0, -1), "href"], `tel:${display.replace(/[^\d+]/g, "")}`);
          }} />
        </div>
      );
    }
    case "toggle":
      return (
        <label className="toggle">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => set(e.target.checked)} />
          <span className="toggle-ui" aria-hidden />
          <span>{field.label}</span>
        </label>
      );
    case "kinds": {
      const chosen = new Set(Array.isArray(value) ? (value as string[]) : []);
      return (
        <div className="field">
          <Label text={field.label} hint={field.hint} />
          <div className="chips">
            {Object.entries(ctx.kinds).map(([k, name]) => (
              <button key={k} type="button" className="chip" aria-pressed={chosen.has(k)} onClick={() => {
                const next = new Set(chosen);
                if (next.has(k)) next.delete(k); else next.add(k);
                set(Object.keys(ctx.kinds).filter((x) => next.has(x)));
              }}>{name}</button>
            ))}
          </div>
        </div>
      );
    }
    case "image": {
      const parent = at.slice(0, -1);
      return (
        <div className="field">
          <Label text={field.label} />
          <ImageField value={String(value ?? "")} dir={field.dir} ext={field.ext ?? "webp"} hint={field.hint ?? ""} logo={Boolean(field.logo)}
            optional={Boolean(field.optional)} onChange={set}
            onDims={(w, h) => { ctx.update([...parent, "w"], w); ctx.update([...parent, "h"], h); }} />
        </div>
      );
    }
    case "lines": {
      const list = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div className="field">
          <Label text={field.label} hint={field.hint} />
          <div className="lines">
            {list.map((line, i) => (
              <div key={i} className="line">
                {field.long
                  ? <textarea className="input area" value={line} rows={3} aria-label={`${field.item} ${i + 1}`} onChange={(e) => set(list.map((l, k) => (k === i ? e.target.value : l)))} />
                  : <input className="input" value={line} aria-label={`${field.item} ${i + 1}`} onChange={(e) => set(list.map((l, k) => (k === i ? e.target.value : l)))} />}
                <Order i={i} n={list.length} onMove={(j) => set(swap(list, i, j))} onRemove={() => set(list.filter((_, k) => k !== i))} what={field.item} />
              </div>
            ))}
            <button type="button" className="btn btn-add" onClick={() => set([...list, ""])}>+ {field.add}</button>
          </div>
        </div>
      );
    }
    case "gallery":
      return (
        <div className="field">
          <Label text={field.label} hint={field.hint} />
          <GalleryField value={Array.isArray(value) ? (value as string[]) : []} dir={field.dir} add={field.add} onChange={set} />
        </div>
      );
    case "list":
      return <ListField field={field} path={path} ctx={ctx} />;
  }
}

function swap<T>(list: T[], i: number, j: number): T[] {
  const next = list.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function Order({ i, n, onMove, onRemove, what }: { i: number; n: number; onMove: (j: number) => void; onRemove: () => void; what: string }) {
  return (
    <span className="order">
      <button type="button" className="icon" onClick={() => onMove(i - 1)} disabled={i === 0} title="ზემოთ აწევა" aria-label="ზემოთ">↑</button>
      <button type="button" className="icon" onClick={() => onMove(i + 1)} disabled={i === n - 1} title="ქვემოთ ჩამოწევა" aria-label="ქვემოთ">↓</button>
      <button type="button" className="icon icon-del" onClick={() => { if (confirm(`წავშალო ${what}?`)) onRemove(); }} title="წაშლა" aria-label="წაშლა">✕</button>
    </span>
  );
}

function ListField({ field, path, ctx }: { field: Extract<Field, { type: "list" }>; path: string; ctx: Ctx }) {
  const at = resolve(path, ctx.locale);
  const list = (getIn(ctx.store, at) as unknown[] | undefined) ?? [];
  const open = path in ctx.openItems ? ctx.openItems[path] : field.startOpen ? 0 : null;
  const setOpen = (i: number | null) => ctx.setOpenItem(path, i);
  const set = (v: unknown[]) => ctx.update(at, v);

  const title = (item: unknown, i: number) => {
    for (const k of field.title) {
      const v = (item as Record<string, unknown>)?.[k];
      if (typeof v === "string" && v.trim()) return v;
    }
    return `${field.item} ${i + 1}`;
  };

  const add = () => {
    // A new item gets every field the existing ones have, empty.
    const fromDefaults = getIn(ctx.defaults, at);
    const { template } = itemShape(Array.isArray(fromDefaults) && fromDefaults.length ? fromDefaults : list);
    set([...list, blank(template)]);
    setOpen(list.length);
  };

  return (
    <div className="field">
      <Label text={field.label} hint={field.hint} />
      <div className="items">
        {list.map((item, i) => {
          const isOpen = open === i;
          return (
            <div key={i} id={itemId(path, i)} className="item" data-open={isOpen ? "" : undefined}>
              <div className="item-head">
                <button type="button" className="item-toggle" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : i)}>
                  <span className="item-n">{i + 1}</span>
                  <span className="item-t">{title(item, i)}</span>
                  <span className="item-go">{isOpen ? "დახურვა" : "შეცვლა"}</span>
                </button>
                {!field.fixed && (
                  <Order i={i} n={list.length} what={`„${title(item, i)}“`}
                    onMove={(j) => { set(swap(list, i, j)); if (open === i) setOpen(j); else if (open === j) setOpen(i); }}
                    onRemove={() => { set(list.filter((_, k) => k !== i)); setOpen(null); }} />
                )}
              </div>
              {isOpen && <div className="item-body"><Fields fields={field.fields} base={`${path}.${i}`} ctx={ctx} /></div>}
            </div>
          );
        })}
        {!field.fixed && field.add && <button type="button" className="btn btn-add" onClick={add}>+ {field.add}</button>}
      </div>
    </div>
  );
}
