"use client";

import { useEffect, useRef, useState } from "react";

export type MediaJson = { id: string; name: string; mime: string; size: number; width: number | null; height: number | null; url: string };

async function dimensions(file: File): Promise<{ width?: number; height?: number }> {
  try {
    const bmp = await createImageBitmap(file);
    const d = { width: bmp.width, height: bmp.height };
    bmp.close();
    return d;
  } catch {
    return {};
  }
}

export async function uploadImage(file: File): Promise<MediaJson> {
  const { width, height } = await dimensions(file);
  const body = new FormData();
  body.set("file", file);
  if (width && height) { body.set("width", String(width)); body.set("height", String(height)); }
  const res = await fetch("/api/admin/upload", { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "ატვირთვა ვერ მოხერხდა");
  return json as MediaJson;
}

/** Lists the library in a dialog; clicking a photo picks it. */
export function MediaPicker({ onPick, onClose }: { onPick: (m: MediaJson) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<MediaJson[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dialog.current?.showModal();
    fetch("/api/admin/media").then(async (r) => {
      if (!r.ok) throw new Error();
      setItems(await r.json());
    }).catch(() => setError("ბიბლიოთეკა ვერ ჩაიტვირთა"));
  }, []);

  return (
    <dialog ref={dialog} className="pick" onClose={onClose}>
      <div className="pick-head">
        <strong>ფოტოს არჩევა</strong>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => dialog.current?.close()}>დახურვა</button>
      </div>
      {error && <p className="err" style={{ padding: 18 }}>{error}</p>}
      {items && !items.length && <p style={{ padding: 18 }}>ბიბლიოთეკა ცარიელია. ატვირთეთ ფოტო ველის „ატვირთვა“ ღილაკით.</p>}
      <div className="pick-grid">
        {items?.map((m) => (
          <button key={m.id} type="button" onClick={() => onPick(m)} title={m.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.url} alt={m.name} loading="lazy" />
          </button>
        ))}
      </div>
    </dialog>
  );
}
