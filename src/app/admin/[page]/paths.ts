export type Locale = "ka" | "en";
export type Path = (string | number)[];

export function getIn(root: unknown, path: Path): unknown {
  return path.reduce<unknown>((v, k) => (v == null ? undefined : (v as Record<string, unknown>)[k as string]), root);
}

export function setIn(root: unknown, path: Path, value: unknown): unknown {
  if (!path.length) return value;
  const [head, ...rest] = path;
  if (Array.isArray(root)) {
    const copy = root.slice();
    copy[head as number] = setIn(copy[head as number], rest, value);
    return copy;
  }
  const obj = (root && typeof root === "object" ? root : {}) as Record<string, unknown>;
  return { ...obj, [head]: setIn(obj[head as string], rest, value) };
}

/** "@contact.email" → ["shared", "contact", "email"]; "hero.title" → [locale, "hero", "title"]. */
export function resolve(path: string, locale: Locale): Path {
  const shared = path.startsWith("@");
  const parts = (shared ? path.slice(1) : path).split(".").map((p) => (/^\d+$/.test(p) ? Number(p) : p));
  return [shared ? "shared" : locale, ...parts];
}
