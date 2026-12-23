import { isAdmin } from "@/lib/session";
import { hasDb } from "@/lib/db";
import { MEDIA_MAX_BYTES, MEDIA_TYPES, mediaUrl, saveMedia } from "@/lib/media";

export async function POST(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!hasDb()) return Response.json({ error: "მონაცემთა ბაზა არ არის დაკავშირებული" }, { status: 503 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "ფაილი არ არის არჩეული" }, { status: 400 });
  if (!(MEDIA_TYPES as readonly string[]).includes(file.type))
    return Response.json({ error: "დასაშვებია მხოლოდ WEBP, PNG, JPG, AVIF ან GIF" }, { status: 400 });
  if (file.size > MEDIA_MAX_BYTES) return Response.json({ error: "ფაილი 10 MB-ზე დიდია" }, { status: 400 });

  const item = await saveMedia(file, Number(form.get("width")), Number(form.get("height")));
  return Response.json({ ...item, url: mediaUrl(item.id) });
}
