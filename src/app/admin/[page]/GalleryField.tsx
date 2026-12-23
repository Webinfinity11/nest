"use client";

import { useRef, useState } from "react";
import { asset } from "@/content/assets";
import { MediaPicker, uploadImage } from "../media/client";

/** A row of photos: reorder, replace or remove each one; add several at once by upload or from the library. */
export function GalleryField({ value, dir, add, onChange }: { value: string[]; dir: string; add: string; onChange: (v: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // null: closed; -1: picking new photos to add; n: replacing photo n.
  const [picking, setPicking] = useState<number | null>(null);
  const replacing = useRef<number | null>(null);

  const swap = (i: number, j: number) => {
    const next = value.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      try { urls.push((await uploadImage(file)).url); }
      catch (e) { setError(`${file.name}: ${e instanceof Error ? e.message : "ატვირთვა ვერ მოხერხდა"}`); }
    }
    const at = replacing.current;
    if (at !== null && urls[0]) onChange(value.map((v, k) => (k === at ? urls[0] : v)));
    else onChange([...value, ...urls]);
    replacing.current = null;
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="gal">
      {value.length > 0 && (
        <ol className="gal-grid">
          {value.map((photo, i) => (
            <li key={`${photo}-${i}`} className="gal-item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(dir, photo)} alt="" loading="lazy" />
              <span className="gal-n">{i + 1}</span>
              <div className="gal-ctl">
                <button type="button" className="icon" onClick={() => swap(i, i - 1)} disabled={i === 0} aria-label="წინ გადატანა" title="წინ გადატანა">←</button>
                <button type="button" className="icon" onClick={() => swap(i, i + 1)} disabled={i === value.length - 1} aria-label="უკან გადატანა" title="უკან გადატანა">→</button>
                <button type="button" className="icon" title="შეცვლა" aria-label="ფოტოს შეცვლა" onClick={() => { replacing.current = i; input.current?.click(); }}>⟳</button>
                <button type="button" className="icon icon-del" title="წაშლა" aria-label="ფოტოს წაშლა" onClick={() => { if (confirm("წავშალო ეს ფოტო?")) onChange(value.filter((_, k) => k !== i)); }}>✕</button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="gal-add">
        <button type="button" className="btn btn-ink" disabled={busy} onClick={() => { replacing.current = null; input.current?.click(); }}>
          {busy ? "იტვირთება…" : `+ ${add}`}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setPicking(-1)}>ატვირთულებიდან არჩევა</button>
      </div>
      <input ref={input} type="file" multiple hidden accept="image/webp,image/png,image/jpeg,image/avif,image/gif" onChange={(e) => onFiles(e.target.files)} />
      {error && <p className="err">{error}</p>}
      {picking !== null && (
        <MediaPicker onClose={() => setPicking(null)} onPick={(m) => { onChange([...value, m.url]); setPicking(null); }} />
      )}
    </div>
  );
}
