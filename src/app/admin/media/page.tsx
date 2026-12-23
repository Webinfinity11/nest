import { requireAdmin } from "@/lib/session";
import { hasDb } from "@/lib/db";
import { listMedia, mediaUrl } from "@/lib/media";
import { AdminBar } from "../AdminBar";
import { Library } from "./Library";

export default async function MediaPage() {
  await requireAdmin();
  const db = hasDb();
  const items = db ? await listMedia() : [];
  return (
    <>
      <AdminBar current="/admin/media" />
      <main className="adm-main">
        <h1>ფოტოები</h1>
        <p className="lead">აქ ატვირთული ფოტო ნებისმიერ ფოტოს ველში შეგიძლიათ აირჩიოთ „ბიბლიოთეკიდან“. რეკომენდებულია WEBP ფორმატი.</p>
        {!db && <div className="notice">მონაცემთა ბაზა არ არის დაკავშირებული, ატვირთვა არ იმუშავებს.</div>}
        <Library initial={items.map((m) => ({ id: m.id, name: m.name, mime: m.mime, size: m.size, width: m.width, height: m.height, url: mediaUrl(m.id) }))} />
      </main>
    </>
  );
}
