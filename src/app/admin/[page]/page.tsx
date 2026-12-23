import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { hasDb } from "@/lib/db";
import { DEFAULTS, loadDrafts, loadPreviewStore } from "@/lib/content";
import { AdminBar } from "../AdminBar";
import { PAGES } from "../pages";
import { PageEditor } from "./PageEditor";

export default async function EditPage({ params }: { params: Promise<{ page: string }> }) {
  await requireAdmin();
  const { page } = await params;
  const spec = PAGES.find((p) => p.id === page);
  if (!spec) notFound();
  const db = hasDb();
  // The editor starts from what the preview shows: the live copy with any unpublished drafts on top.
  const [store, drafts] = db ? await Promise.all([loadPreviewStore(), loadDrafts()]) : [DEFAULTS, {}];

  return (
    <div className="shell-edit">
      <AdminBar current={spec.id} />
      <PageEditor spec={spec} initial={store} defaults={DEFAULTS} hasDrafts={Object.keys(drafts).length > 0} canSave={db} />
    </div>
  );
}
