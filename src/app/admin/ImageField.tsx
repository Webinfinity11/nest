"use client";

import { useRef, useState } from "react";
import { asset } from "@/content/assets";
import { MediaPicker, uploadImage } from "./media/client";

/**
 * A photo or logo: a large preview with two clear actions, upload a new one or pick one already uploaded.
 * Logos also report their pixel size so the logo wall keeps their proportions.
 */
export function ImageField({ value, dir, ext, hint, logo, optional, onChange, onDims }: {
  value: string; dir: string; ext: string; hint: string; logo: boolean; optional: boolean;
  onChange: (v: string) => void; onDims: (w: number, h: number) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const src = value ? asset(dir, value, ext) : "";

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const res = await uploadImage(file);
      onChange(res.url);
      if (logo && res.width && res.height) onDims(res.width, res.height);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ატვირთვა ვერ მოხერხდა");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="img">
      <div className={`img-prev${logo ? " img-logo" : ""}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]); }}>
        {src ? (
          logo
            ? <i style={{ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` }} />
            // eslint-disable-next-line @next/next/no-img-element
            : <img src={src} alt="" />
        ) : (
          <span>{optional ? "ფოტო არ არის" : "აირჩიეთ ფოტო"}</span>
        )}
        {busy && <span className="img-busy">იტვირთება…</span>}
      </div>
      <div className="img-ctl">
        <button type="button" className="btn btn-ink" onClick={() => input.current?.click()} disabled={busy}>
          {src ? "ფოტოს შეცვლა" : "ფოტოს ატვირთვა"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setPicking(true)}>ატვირთულებიდან არჩევა</button>
        {optional && value && <button type="button" className="btn btn-link btn-danger" onClick={() => onChange("")}>ფოტოს მოხსნა</button>}
        <input ref={input} type="file" accept="image/webp,image/png,image/jpeg,image/avif,image/gif" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        {error && <p className="err">{error}</p>}
        {hint && <span className="hint">{hint}</span>}
      </div>
      {picking && (
        <MediaPicker onClose={() => setPicking(false)} onPick={(m) => {
          onChange(m.url);
          if (logo && m.width && m.height) onDims(m.width, m.height);
          setPicking(false);
        }} />
      )}
    </div>
  );
}
