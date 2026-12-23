"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_DAYS, authConfigured, checkCredentials, createSession } from "@/lib/auth";
import { requireAdmin } from "@/lib/session";
import { DEFAULTS, STORE_KEYS, discardDrafts, publishDrafts, saveDraft, type Store, type StoreKey } from "@/lib/content";
import { deleteMedia } from "@/lib/media";
import { conforms } from "./schema";

export type LoginState = { error?: string };

const g = globalThis as unknown as { __nestLoginFails?: { n: number; until: number } };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  if (!authConfigured()) return { error: "ADMIN_PASSWORD და AUTH_SECRET არ არის მითითებული სერვერზე." };
  const lock = g.__nestLoginFails;
  if (lock && lock.until > Date.now()) return { error: "ბევრი მცდელობა. სცადეთ ერთ წუთში." };

  const ok = await checkCredentials(String(form.get("username") ?? ""), String(form.get("password") ?? ""));
  if (!ok) {
    const n = (lock?.n ?? 0) + 1;
    g.__nestLoginFails = { n, until: n >= 5 ? Date.now() + 60_000 : 0 };
    await new Promise((r) => setTimeout(r, 600));
    return { error: "მომხმარებელი ან პაროლი არასწორია." };
  }
  g.__nestLoginFails = undefined;

  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSession(), {
    httpOnly: true,
    sameSite: "lax",
    secure: (await headers()).get("x-forwarded-proto")?.split(",")[0].trim() === "https",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  redirect("/admin");
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/admin/login");
}


export type SaveResult = { ok: true } | { ok: false; error: string };

function isKey(k: string): k is StoreKey {
  return (STORE_KEYS as string[]).includes(k);
}

/** Every edit lands here (debounced); the preview shows it, the live site does not. */
export async function saveDraftAction(key: string, data: unknown): Promise<SaveResult> {
  await requireAdmin();
  if (!isKey(key)) return { ok: false, error: "უცნობი განყოფილება" };
  const problem = conforms(DEFAULTS[key], data, key);
  if (problem) return { ok: false, error: `მონაცემები არასწორია: ${problem}` };
  try {
    await saveDraft(key, data as Store[typeof key]);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "შენახვა ვერ მოხერხდა (მონაცემთა ბაზა)" };
  }
}

export async function publishAction(): Promise<SaveResult> {
  await requireAdmin();
  try {
    await publishDrafts();
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "გამოქვეყნება ვერ მოხერხდა" };
  }
}

export async function discardAction(): Promise<SaveResult> {
  await requireAdmin();
  await discardDrafts();
  return { ok: true };
}

export async function removeMedia(id: string): Promise<void> {
  await requireAdmin();
  await deleteMedia(id);
}
