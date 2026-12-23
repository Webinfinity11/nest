"use client";

import { useEffect, useRef, useState } from "react";
import { asset } from "@/content/assets";
import type { Project, ProjectKind } from "@/content/types";

export type ModalLabels = { kinds: Record<ProjectKind, string>; subcontractor: string; close: string; prev: string; next: string };

/**
 * One project, opened from the portfolio: its photos (main one first) beside the name, scope and description.
 * A native dialog, so focus is trapped, Escape closes it and the page behind is inert.
 */
export function ProjectModal({ project, labels, onClose }: { project: Project; labels: ModalLabels; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const photos = [project.photo, ...(project.gallery ?? [])].filter((p): p is string => Boolean(p));
  const [at, setAt] = useState(0);
  const step = (d: number) => setAt((i) => (i + d + photos.length) % photos.length);

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, []);

  return (
    <dialog ref={dialog} className="pm" aria-labelledby="pm-title" onClose={onClose}
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
      onKeyDown={(e) => {
        if (photos.length < 2) return;
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}>
      <div className="pm-panel">
        <div className="pm-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photos[at] && <img key={photos[at]} src={asset("portfolio", photos[at])} alt="" className="pm-photo" />}
          {photos.length > 1 && (
            <>
              <button type="button" className="pm-nav pm-prev" onClick={() => step(-1)} aria-label={labels.prev}>←</button>
              <button type="button" className="pm-nav pm-next" onClick={() => step(1)} aria-label={labels.next}>→</button>
              <ol className="pm-thumbs">
                {photos.map((p, i) => (
                  <li key={`${p}-${i}`}>
                    <button type="button" aria-current={i === at} onClick={() => setAt(i)} aria-label={`${i + 1} / ${photos.length}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={asset("portfolio", p)} alt="" loading="lazy" />
                    </button>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
        <div className="pm-copy">
          <button type="button" className="pm-close" onClick={() => dialog.current?.close()} aria-label={labels.close}>✕</button>
          {project.kinds.length > 0 && (
            <ul className="pm-kinds">{project.kinds.map((k) => <li key={k}>{labels.kinds[k]}</li>)}</ul>
          )}
          <h2 id="pm-title" className="pm-name heavy">{project.name}</h2>
          <p className="pm-scope">{project.scope}</p>
          {project.description && project.description.split(/\n{2,}/).map((para, i) => <p key={i} className="pm-text">{para}</p>)}
          {(project.vendor || project.subcontractor) && (
            <p className="pm-meta">
              {project.vendor && <span>{project.vendor}</span>}
              {project.subcontractor && <span>{labels.subcontractor}</span>}
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
