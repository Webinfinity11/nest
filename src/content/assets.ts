/**
 * Image fields hold either the name of a file that ships in /public (`"hilton-batumi"` → `/portfolio/hilton-batumi.webp`)
 * or a full path to a photo uploaded through the admin panel (`"/media/3f2a…"`), which is used as it is.
 */
export function asset(dir: string, name: string, ext = "webp"): string {
  if (name.startsWith("/") || /^https?:\/\//.test(name)) return name;
  return `/${dir}/${name}.${ext}`;
}
