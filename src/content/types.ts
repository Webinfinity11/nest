export type Locale = "ka" | "en";

/** Each system owns one part of the 3D building (see DESIGN.md, "The building"). */
export type SystemId = "bms" | "automation" | "scada" | "energy" | "solar" | "ev" | "lowvoltage";

export type ServiceCard = { photo: string; name: string; sub: string; body: string; points: string[] };
export type System = { id: SystemId; name: string; body: string; items: string[] };

/** Filter groups for the project list. */
export type ProjectKind = "bms" | "scada" | "ev" | "design" | "power" | "lowvoltage";

export type Project = {
  name: string;
  scope: string;
  kinds: ProjectKind[];
  vendor?: string;
  subcontractor?: boolean;
  /** File in /public/portfolio; projects with a photo appear in the home portfolio. */
  photo?: string;
  /** Longer text, shown in the project's popup on the portfolio page. */
  description?: string;
  /** More photos for the popup, after the main one. */
  gallery?: string[];
};

export type Logo = { file: string; name: string; w: number; h: number };

export type ServiceId = "bms" | "scada" | "energy" | "lowvoltage" | "solar" | "ev" | "workshop";

/** The site's pages, in header order. */
export type PageId = "home" | "about" | "portfolio" | "services" | "contact";

export type Phone = { display: string; href: string };

/** Data both languages share: contact details and the two logo walls. */
export type Shared = {
  contact: { email: string; phones: Phone[] };
  /** The house on the home hero (a cut-out on a transparent background), in /public/hero or uploaded. */
  heroImage: string;
  /** The reshuffling photo grid next to the home "about" text, in /public/about or uploaded. */
  aboutPhotos: string[];
  partners: Logo[];
  clients: Logo[];
};

/** What every page and component receives: one language plus the shared data. */
export type Content = LocaleContent & { shared: Shared };

/** One language's copy, as stored in Postgres under its locale (seeded from ka.ts / en.ts). */
export type LocaleContent = {
  locale: Locale;
  meta: { title: string; description: string };
  nav: { systems: string; projects: string; company: string; contact: string; menu: string; close: string; skip: string };
  pages: Record<PageId, string>;
  langSwitch: { label: string; href: string };
  preloader: { label: string };
  hero: { title: string; sub: string; cta: string; secondary: string; servicesLabel: string; services: { id: ServiceId; name: string; detail?: string }[] };
  about: { statement: string; body: string; more: string };
  /** The About page: full-screen photo chapters, each followed by its text, then a closing line. */
  story: { chapters: { image: string; kicker?: string; heading: string; body: string[] }[]; partners: string };
  systems: { title: string; list: System[] };
  services: { title: string; intro: string; pointsLabel: string; list: ServiceCard[] };
  process: { title: string; steps: { name: string; body: string }[] };
  projects: { title: string; all: string; kinds: Record<ProjectKind, string>; subcontractor: string; more: string; open: string; less: string; prev: string; next: string; list: Project[] };
  clients: { title: string };
  partners: { title: string; body: string };
  sectors: { title: string; list: string[] };
  contact: { title: string; body: string; emailLabel: string; phoneLabel: string; copy: string; copied: string; write: string; call: string };
  footer: { motto: [string, string]; rights: string; nav: string };
};
