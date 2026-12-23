import { randomBytes } from "node:crypto";
import { db } from "./db";

/** Photos uploaded in the admin panel live in Postgres, so they survive redeploys with no extra storage to set up. */
export const MEDIA_TYPES = ["image/webp", "image/png", "image/jpeg", "image/avif", "image/gif"] as const;
export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;

export type MediaItem = { id: string; name: string; mime: string; size: number; width: number | null; height: number | null; created_at: Date };

export function mediaUrl(id: string): string {
  return `/media/${id}`;
}

export async function saveMedia(file: File, width?: number, height?: number): Promise<MediaItem> {
  const sql = await db();
  const id = randomBytes(12).toString("hex");
  const data = Buffer.from(await file.arrayBuffer());
  const dims = (n?: number) => (n && Number.isFinite(n) && n > 0 && n < 20000 ? Math.round(n) : null);
  const [row] = await sql<MediaItem[]>`
    insert into media (id, name, mime, size, width, height, data)
    values (${id}, ${file.name.slice(0, 200)}, ${file.type}, ${data.length}, ${dims(width)}, ${dims(height)}, ${data})
    returning id, name, mime, size, width, height, created_at`;
  return row;
}

export async function getMedia(id: string): Promise<{ mime: string; data: Buffer } | null> {
  if (!/^[a-f0-9]{24}$/.test(id)) return null;
  const sql = await db();
  const [row] = await sql<{ mime: string; data: Buffer }[]>`select mime, data from media where id = ${id}`;
  return row ?? null;
}

export async function listMedia(): Promise<MediaItem[]> {
  const sql = await db();
  return sql<MediaItem[]>`select id, name, mime, size, width, height, created_at from media order by created_at desc`;
}

export async function deleteMedia(id: string): Promise<void> {
  const sql = await db();
  await sql`delete from media where id = ${id}`;
}
