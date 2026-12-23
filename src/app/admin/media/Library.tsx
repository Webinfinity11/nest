"use client";

import { useState } from "react";
import { removeMedia } from "../actions";
import { uploadImage, type MediaJson } from "./client";

export function Library({ initial }: { initial: MediaJson[] }) {
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setMessage(null);
    const added: MediaJson[] = [];
    for (const file of Array.from(files)) {
      try {
        added.push(await uploadImage(file));
      } catch (e) {
        setMessage(`${file.name}: ${e instanceof Error ? e.message : "შეცდომა"}`);
      }
    }
    setItems((list) => [...added.reverse(), ...list]);
    setBusy(false);
  }

  async function remove(m: MediaJson) {
    if (!confirm(`წავშალო „${m.name}“? თუ ფოტო საიტზე გამოიყენება, ის იქიდანაც გაქრება.`)) return;
    await removeMedia(m.id);
    setItems((list) => list.filter((x) => x.id !== m.id));
  }

  return (
    <>
      <label className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}>
        {busy ? "იტვირთება…" : "ჩააგდეთ ფოტოები აქ ან დააჭირეთ ასარჩევად"}
        <input type="file" multiple hidden accept="image/webp,image/png,image/jpeg,image/avif,image/gif" onChange={(e) => upload(e.target.files)} />
      </label>
      {message && <p className="err">{message}</p>}
      <div className="media">
        {items.map((m) => (
          <figure key={m.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.url} alt={m.name} loading="lazy" />
            <figcaption>
              <span className="n" title={m.name}>{m.name}</span>
              <span className="hint">{m.width && m.height ? `${m.width}×${m.height} · ` : ""}{Math.round(m.size / 1024)} KB</span>
              <span className="btns">
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => navigator.clipboard.writeText(m.url)}>ბმულის კოპირება</button>
                <button type="button" className="btn btn-sm btn-link btn-danger" onClick={() => remove(m)}>წაშლა</button>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
