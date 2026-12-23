import { isAdmin } from "@/lib/session";
import { hasDb } from "@/lib/db";
import { listMedia, mediaUrl } from "@/lib/media";

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!hasDb()) return Response.json([]);
  const items = await listMedia();
  return Response.json(items.map((m) => ({ ...m, url: mediaUrl(m.id) })));
}
