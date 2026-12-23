import type { Logo, Shared } from "./types";

export const CONTACT = {
  email: "info@nestgroup.ge",
  phones: [
    { display: "+995 555 94 68 10", href: "tel:+995555946810" },
    { display: "+995 591 60 90 10", href: "tel:+995591609010" },
  ],
};

/** White-on-transparent alpha masks in /public/logos: tint them with CSS `mask-image`. */
export const PARTNER_LOGOS: Logo[] = [
  { file: "schneider", name: "Schneider Electric", w: 718, h: 212 },
  { file: "abb", name: "ABB", w: 454, h: 174 },
  { file: "honeywell", name: "Honeywell", w: 518, h: 97 },
  { file: "bosch", name: "Bosch", w: 1058, h: 262 },
  { file: "huawei", name: "Huawei", w: 242, h: 248 },
  { file: "dahua", name: "Dahua Technology", w: 382, h: 114 },
  { file: "starcharge", name: "Star Charge", w: 323, h: 289 },
  { file: "regin", name: "Regin", w: 699, h: 164 },
  { file: "deos", name: "DEOS Controls", w: 545, h: 212 },
  { file: "eelectron", name: "Eelectron", w: 468, h: 96 },
  { file: "zeybek", name: "Zeybek Elektrik", w: 860, h: 234 },
  { file: "enclo", name: "Enclo", w: 890, h: 329 },
];

export const CLIENT_LOGOS: Logo[] = [
  { file: "bog", name: "Bank of Georgia", w: 384, h: 281 },
  { file: "hilton", name: "Hilton Batumi", w: 465, h: 422 },
  { file: "galleria", name: "Galleria Tbilisi", w: 840, h: 314 },
  { file: "astrazeneca", name: "AstraZeneca", w: 907, h: 225 },
  { file: "citymall", name: "City Mall", w: 815, h: 289 },
  { file: "hiltongardeninn", name: "Hilton Garden Inn", w: 890, h: 300 },
  { file: "tegeta", name: "Tegeta Motors", w: 325, h: 64 },
  { file: "midea", name: "Midea", w: 608, h: 236 },
  { file: "bedegi", name: "Bedegi", w: 260, h: 318 },
  { file: "nsstudio", name: "NS Studio", w: 1287, h: 308 },
];

/** Seed for the shared row in Postgres; the admin panel edits the live copy. */
export const SHARED: Shared = {
  contact: CONTACT,
  heroImage: "house",
  aboutPhotos: ["bms-1", "solar-1", "ev-1", "power-1", "home-1", "bms-2", "solar-2", "power-2", "home-2"],
  partners: PARTNER_LOGOS,
  clients: CLIENT_LOGOS,
};
