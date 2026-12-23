/**
 * The shape of the site's data is the shape of the defaults in src/content. Saved data must match it, so the panel
 * cannot write something the pages cannot render. Shared by the editor (client) and the save action (server).
 */

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

/** For a list of objects: every key any item has (with its value, as a template) and the keys all items have. */
export function itemShape(list: unknown[]): { template: unknown; required: Set<string> } {
  if (!list.length) return { template: undefined, required: new Set() };
  if (!list.every(isObj)) return { template: list[0], required: new Set() };
  const template: Obj = {};
  let required = null as Set<string> | null;
  for (const item of list as Obj[]) {
    for (const [k, v] of Object.entries(item)) if (!(k in template)) template[k] = v;
    const keys = new Set(Object.keys(item));
    required = required ? new Set([...required].filter((k) => keys.has(k))) : keys;
  }
  return { template, required: required ?? new Set() };
}

/** Returns what is wrong (a path and a reason), or null when `value` has the shape of `template`. */
export function conforms(template: unknown, value: unknown, path = "", required?: Set<string>): string | null {
  if (typeof template === "string") return typeof value === "string" && value.length <= 20000 ? null : `${path}: ტექსტი`;
  if (typeof template === "number") return typeof value === "number" && Number.isFinite(value) ? null : `${path}: რიცხვი`;
  if (typeof template === "boolean") return typeof value === "boolean" ? null : `${path}: კი/არა`;
  if (Array.isArray(template)) {
    if (!Array.isArray(value) || value.length > 500) return `${path}: სია`;
    const { template: t, required: req } = itemShape(template);
    if (t === undefined) return null;
    for (let i = 0; i < value.length; i++) {
      const p = conforms(t, value[i], `${path}[${i + 1}]`, req);
      if (p) return p;
    }
    return null;
  }
  if (isObj(template)) {
    if (!isObj(value)) return `${path}: ობიექტი`;
    for (const k of Object.keys(value)) if (!(k in template)) return `${path}.${k}: ზედმეტი ველი`;
    for (const [k, t] of Object.entries(template)) {
      if (!(k in value)) {
        if (required && !required.has(k)) continue;
        return `${path}.${k}: აკლია`;
      }
      const p = conforms(t, value[k], `${path}.${k}`);
      if (p) return p;
    }
    return null;
  }
  return null;
}

/** An empty copy of a template: "" for text, 0 for numbers, false for flags, [] for lists. */
export function blank(template: unknown): Json {
  if (typeof template === "string") return "";
  if (typeof template === "number") return 0;
  if (typeof template === "boolean") return false;
  if (Array.isArray(template)) return [];
  if (isObj(template)) return Object.fromEntries(Object.entries(template).map(([k, v]) => [k, blank(v)]));
  return null;
}

/** Optional fields left empty are dropped on save, so the pages see them as absent (as in src/content). */
export function prune(value: unknown, template: unknown, required?: Set<string>): unknown {
  if (Array.isArray(value) && Array.isArray(template)) {
    const { template: t, required: req } = itemShape(template);
    return value.map((v) => prune(v, t, req));
  }
  if (isObj(value) && isObj(template)) {
    const out: Obj = {};
    for (const [k, v] of Object.entries(value)) {
      const optional = required !== undefined && !required.has(k);
      if (optional && (v === "" || v === false || v === null)) continue;
      out[k] = prune(v, template[k]);
    }
    return out;
  }
  return value;
}

/** Fields that tie to code (the 3D building, the filter groups) and cannot change. */
export const READONLY_KEYS = new Set(["id", "locale"]);
export const HIDDEN_KEYS = new Set(["locale"]);

/** Lists whose length is fixed by the code: each item drives a part of the building or a fixed slot. */
export const FIXED_LISTS = new Set(["hero.services", "systems.list", "footer.motto"]);

/** Where each image field's built-in files live in /public, for previews of names like "hilton-batumi". */
export function imageDir(path: string): { dir: string; ext: string; hint: string } | null {
  if (/^projects\.list\.\d+\.photo$/.test(path)) return { dir: "portfolio", ext: "webp", hint: "ფოტოთი მონიშნული პროექტები მთავარ გვერდზე და პორტფოლიოში ჩანს. რეკომენდებული ზომა 1280×800." };
  if (/^services\.list\.\d+\.photo$/.test(path)) return { dir: "services", ext: "webp", hint: "რეკომენდებული ზომა 1280×800." };
  if (/^story\.chapters\.\d+\.image$/.test(path)) return { dir: "about-page", ext: "webp", hint: "სრულეკრანიანი ფოტო, რეკომენდებული ზომა 2048×1280." };
  if (/^(partners|clients)\.\d+\.file$/.test(path)) return { dir: "logos", ext: "png", hint: "თეთრი ლოგო გამჭვირვალე ფონზე (PNG). საიტი ფერს თვითონ ადებს." };
  return null;
}

const LABELS: Record<string, string> = {
  meta: "SEO (Google-ის სათაური და აღწერა)",
  nav: "მენიუ",
  pages: "გვერდების სახელები",
  langSwitch: "ენის გადამრთველი",
  preloader: "ჩატვირთვის ეკრანი",
  hero: "მთავარი ბანერი",
  about: "ჩვენ შესახებ (მთავარ გვერდზე)",
  story: "ჩვენ შესახებ გვერდი",
  systems: "მიმართულებები / სისტემები",
  services: "სერვისები",
  process: "სამუშაო პროცესი",
  projects: "პროექტები / პორტფოლიო",
  clients: "კლიენტები",
  partners: "პარტნიორები",
  sectors: "სექტორები",
  contact: "კონტაქტი",
  footer: "ქვედა ნაწილი (Footer)",
  title: "სათაური",
  description: "აღწერა",
  sub: "ქვესათაური",
  body: "ტექსტი",
  name: "სახელი",
  scope: "სამუშაოს აღწერა",
  kinds: "კატეგორიები",
  vendor: "მწარმოებელი / ბრენდი",
  subcontractor: "შესრულებულია ქვეკონტრაქტორად",
  photo: "ფოტო",
  image: "ფოტო",
  file: "ლოგოს ფაილი",
  list: "სია",
  items: "პუნქტები",
  points: "პუნქტები",
  steps: "ეტაპები",
  chapters: "თავები",
  heading: "სათაური",
  kicker: "ზედა წარწერა",
  detail: "დეტალი",
  cta: "ღილაკის ტექსტი",
  secondary: "მეორე ღილაკი",
  statement: "მთავარი წინადადება",
  more: "„მეტი“ ბმულის ტექსტი",
  intro: "შესავალი",
  email: "ელფოსტა",
  phones: "ტელეფონები",
  display: "როგორ ჩანს",
  href: "ბმული (tel:+995...)",
  w: "სიგანე (px)",
  h: "სიმაღლე (px)",
  label: "წარწერა",
  motto: "მოტო",
  rights: "უფლებების ტექსტი",
  emailLabel: "ელფოსტის წარწერა",
  phoneLabel: "ტელეფონის წარწერა",
  copy: "„კოპირება“ ღილაკი",
  copied: "„დაკოპირდა“ შეტყობინება",
  write: "„მოგვწერეთ“ ღილაკი",
  call: "„დაგვირეკეთ“ ღილაკი",
  menu: "„მენიუ“ ღილაკი",
  close: "„დახურვა“ ღილაკი",
  skip: "„შინაარსზე გადასვლა“ (ეკრანის მკითხველისთვის)",
  company: "კომპანია",
};


/** Labels for one place in the data, where the plain key would mislead (e.g. the filter names vs a project's categories). */
const PATH_LABELS: Record<string, string> = {
  "projects.kinds": "ფილტრის ღილაკების სახელები",
  "projects.subcontractor": "„ქვეკონტრაქტორის“ ნიშნის წარწერა",
  "projects.all": "„ყველა“ ფილტრის წარწერა",
  "projects.more": "„მეტის ჩვენება“ ღილაკი",
  "projects.less": "„ნაკლების ჩვენება“ ღილაკი",
  "projects.prev": "„წინა“ ღილაკი",
  "projects.next": "„შემდეგი“ ღილაკი",
  "projects.list": "პროექტები",
  "projects.kinds.bms": "შენობის მართვა (bms)",
  "projects.kinds.scada": "SCADA (scada)",
  "projects.kinds.ev": "EV დამტენები (ev)",
  "projects.kinds.design": "პროექტირება (design)",
  "projects.kinds.power": "ელექტრომომარაგება (power)",
  "projects.kinds.lowvoltage": "სუსტი დენები (lowvoltage)",
  "services.pointsLabel": "პუნქტების სათაური",
  "hero.servicesLabel": "სისტემების ბარათების სათაური",
  "hero.services": "სისტემების ბარათები (შენობაზე)",
  "story.partners": "პარტნიორების ზოლის სათაური",
  "nav.systems": "„მიმართულებები“ ბმული",
  "nav.projects": "„პროექტები“ ბმული",
  "nav.contact": "„კონტაქტი“ ბმული",
  "contact.title": "სათაური",
};

export function label(key: string, path?: string): string {
  return (path && PATH_LABELS[path]) ?? LABELS[key] ?? key;
}

export const SECTION_TITLES: Record<string, string> = {
  ka: "ქართული ტექსტები",
  en: "English ტექსტები",
  shared: "კონტაქტი და ლოგოები",
};
