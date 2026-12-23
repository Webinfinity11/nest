"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { publishAction } from "./actions";

/** The dashboard's publish button for drafts left from any page. */
export function PublishNow() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="dash-status-btns">
      <a href="/preview/ka" target="_blank" rel="noreferrer" className="btn btn-ghost">გადახედვა ↗</a>
      <button type="button" className="btn btn-lamp" disabled={busy} onClick={async () => {
        setBusy(true);
        const res = await publishAction().catch(() => ({ ok: false as const, error: "კავშირის შეცდომა" }));
        setBusy(false);
        if (res.ok) router.refresh(); else setError(res.error);
      }}>{busy ? "ქვეყნდება…" : "გამოქვეყნება"}</button>
      {error && <p className="err">{error}</p>}
    </div>
  );
}
