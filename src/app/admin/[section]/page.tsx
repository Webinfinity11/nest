import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { hasDb } from "@/lib/db";
import { DEFAULTS, STORE_KEYS, loadStore, type StoreKey } from "@/lib/content";
import { AdminBar } from "../AdminBar";
import { SECTION_TITLES } from "../schema";
import { Editor } from "./Editor";

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  await requireAdmin();
  const { section } = await params;
  if (!(STORE_KEYS as string[]).includes(section)) notFound();
  const key = section as StoreKey;
  const store = await loadStore();
  // The project filter labels, for the category checkboxes on each project.
  const kinds = key === "shared" ? undefined : store[key].projects.kinds;

  return (
    <>
      <AdminBar current={`/admin/${key}`} />
      <main className="adm-main">
        <h1>{SECTION_TITLES[key]}</h1>
        <p className="lead">
          {key === "shared" ? "ეს მონაცემები ქართულ და ინგლისურ ვერსიას ერთნაირად ეხება." : key === "ka" ? "საიტის ქართული ვერსია (nestgroup.ge/)." : "საიტის ინგლისური ვერსია (nestgroup.ge/en)."}
        </p>
        <Editor sectionKey={key} initial={store[key]} defaults={DEFAULTS[key]} kinds={kinds} canSave={hasDb()} />
      </main>
    </>
  );
}
