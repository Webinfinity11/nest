import { ka } from "@/content/ka";
import { en } from "@/content/en";
import { SHARED } from "@/content/shared";
import type { Content, Locale, LocaleContent, Shared } from "@/content/types";
import { db, hasDb } from "./db";

export type Store = { ka: LocaleContent; en: LocaleContent; shared: Shared };
export type StoreKey = keyof Store;
export const STORE_KEYS: StoreKey[] = ["ka", "en", "shared"];

/** Every project carries the popup fields, empty until filled in, so the admin panel's shape check knows them. */
const withProjectFields = (c: LocaleContent): LocaleContent => ({
  ...c,
  projects: { ...c.projects, list: c.projects.list.map((p) => ({ description: "", gallery: [], ...p })) },
});

/** The copy in src/content: what the site shows until something is saved in the admin panel. */
export const DEFAULTS: Store = { ka: withProjectFields(ka), en: withProjectFields(en), shared: SHARED };

/**
 * Saved data over the defaults. Objects merge key by key, so a field added to the code later still has a value
 * on a database saved before it existed; arrays and plain values come from the database as they are.
 */
function merge<T>(base: T, saved: unknown): T {
  if (saved === undefined || saved === null) return base;
  if (Array.isArray(base) || typeof base !== "object" || base === null) return saved as T;
  if (typeof saved !== "object" || Array.isArray(saved)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(saved as Record<string, unknown>)) out[k] = merge(out[k], v);
  return out as T;
}

/** Lists come from the database whole, so items saved before a field existed get it here. */
function normalize(s: Store): Store {
  return { ka: withProjectFields(s.ka), en: withProjectFields(s.en), shared: s.shared };
}

const TTL = 30_000;
const g = globalThis as unknown as { __nestStore?: { at: number; value: Promise<Store> } };

async function read(): Promise<Store> {
  if (!hasDb()) return DEFAULTS;
  const sql = await db();
  const rows = await sql<{ key: StoreKey; data: unknown }[]>`select key, data from site_content`;
  const saved = Object.fromEntries(rows.map((r) => [r.key, r.data]));
  return normalize({ ka: merge(DEFAULTS.ka, saved.ka), en: merge(DEFAULTS.en, saved.en), shared: merge(DEFAULTS.shared, saved.shared) });
}

/** Every page reads this; one process serves the site, so a short in-memory cache is enough and a save clears it. */
export function loadStore(): Promise<Store> {
  const hit = g.__nestStore;
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const value = read().catch((e) => {
    console.error("[content] database read failed, serving defaults:", e);
    g.__nestStore = undefined;
    return DEFAULTS;
  });
  g.__nestStore = { at: Date.now(), value };
  return value;
}

export async function getContent(locale: Locale): Promise<Content> {
  const store = await loadStore();
  return { ...store[locale], shared: store.shared };
}

export async function saveSection<K extends StoreKey>(key: K, data: Store[K]): Promise<void> {
  const sql = await db();
  await sql`
    insert into site_content (key, data, updated_at) values (${key}, ${sql.json(data as never)}, now())
    on conflict (key) do update set data = excluded.data, updated_at = now()`;
  g.__nestStore = undefined;
}

/*
 * Drafts: the admin panel saves every edit here first. The preview renders published data with drafts on top;
 * "publish" copies drafts into site_content and the live site changes only then.
 */

export async function loadDrafts(): Promise<Partial<Store>> {
  if (!hasDb()) return {};
  const sql = await db();
  const rows = await sql<{ key: StoreKey; data: unknown }[]>`select key, data from site_draft`;
  return Object.fromEntries(rows.map((r) => [r.key, r.data])) as Partial<Store>;
}

/** What the preview shows: the live store with every draft applied. */
export async function loadPreviewStore(): Promise<Store> {
  const [store, drafts] = await Promise.all([read(), loadDrafts()]);
  return normalize({
    ka: merge(store.ka, drafts.ka),
    en: merge(store.en, drafts.en),
    shared: merge(store.shared, drafts.shared),
  });
}

export async function saveDraft<K extends StoreKey>(key: K, data: Store[K]): Promise<void> {
  const sql = await db();
  await sql`
    insert into site_draft (key, data, updated_at) values (${key}, ${sql.json(data as never)}, now())
    on conflict (key) do update set data = excluded.data, updated_at = now()`;
}

/** Publishes every draft in one transaction. */
export async function publishDrafts(): Promise<StoreKey[]> {
  const sql = await db();
  const keys = await sql.begin(async (tx) => {
    const rows = await tx<{ key: StoreKey }[]>`
      insert into site_content (key, data, updated_at)
      select key, data, now() from site_draft
      on conflict (key) do update set data = excluded.data, updated_at = now()
      returning key`;
    await tx`delete from site_draft`;
    return rows.map((r) => r.key);
  });
  g.__nestStore = undefined;
  return keys;
}

export async function discardDrafts(): Promise<void> {
  const sql = await db();
  await sql`delete from site_draft`;
}

export async function lastPublished(): Promise<Date | null> {
  if (!hasDb()) return null;
  const sql = await db();
  const [row] = await sql<{ at: Date | null }[]>`select max(updated_at) as at from site_content`;
  return row?.at ?? null;
}
