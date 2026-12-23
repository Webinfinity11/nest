"use client";

import { useRef, useState } from "react";
import { asset } from "@/content/assets";
import { MediaPicker, uploadImage } from "../media/client";

/**
 * A photo or logo: preview, upload, pick from the library, or type a built-in file name.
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
      {logo ? (
        <div className="img-prev logo">{src ? <i style={{ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` }} /> : "ლოგო არ არის"}</div>
      ) : (
        <div className="img-prev" style={src ? { backgroundImage: `url(${src})` } : undefined}>{src ? null : "ფოტო არ არის"}</div>
      )}
      <div className="img-ctl">
        <input className="in" value={value} onChange={(e) => onChange(e.target.value)} placeholder={optional ? "ფოტოს გარეშე" : ""} />
        <div className="btns">
          <button type="button" className="btn btn-sm" onClick={() => input.current?.click()} disabled={busy}>{busy ? "იტვირთება…" : "ატვირთვა"}</button>
          <button type="button" className="btn btn-sm" onClick={() => setPicking(true)}>ბიბლიოთეკიდან</button>
          {optional && value && <button type="button" className="btn btn-sm btn-danger" onClick={() => onChange("")}>მოხსნა</button>}
        </div>
        <input ref={input} type="file" accept="image/webp,image/png,image/jpeg,image/avif,image/gif" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        {error && <p className="err">{error}</p>}
        <span className="hint">{hint}</span>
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
