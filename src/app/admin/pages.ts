/**
 * The admin panel follows the site: one editor per page, its sections in the order the page shows them.
 * Paths are into the current language's copy, or into the shared data when they start with "@".
 */

export type Field =
  | { type: "text"; path: string; label: string; hint?: string; long?: boolean }
  | { type: "image"; path: string; label: string; dir: string; ext?: string; hint?: string; logo?: boolean; optional?: boolean }
  | { type: "toggle"; path: string; label: string; hint?: string }
  | { type: "kinds"; path: string; label: string; hint?: string }
  | { type: "lines"; path: string; label: string; hint?: string; long?: boolean; add: string; item: string }
  | { type: "gallery"; path: string; label: string; dir: string; hint?: string; add: string }
  | { type: "phone"; path: string; label: string }
  | { type: "list"; path: string; label: string; hint?: string; add?: string; item: string; title: string[]; fields: Field[]; fixed?: boolean; startOpen?: boolean };

export type Section = {
  id: string;
  title: string;
  about: string;
  /** Where the preview scrolls when the section is opened, and what a click in the preview's pick mode matches. */
  target?: string;
  /** Picking inside the section opens one item of a list: the n-th match of `selector`, or its data-index. */
  pick?: { selector: string; list: string; by: "order" | "index" };
  note?: { text: string; href?: string; link?: string };
  fields: Field[];
};

export type PageSpec = {
  id: string;
  label: string;
  about: string;
  /** Preview path after /preview/<locale>. */
  preview: string;
  sections: Section[];
};

const servicesList: Field = {
  type: "list", path: "services.list", label: "სერვისები", item: "სერვისი", add: "სერვისის დამატება", title: ["name"],
  fields: [
    { type: "image", path: "photo", label: "ფოტო", dir: "services", hint: "ჰორიზონტალური ფოტო, რეკომენდებული ზომა 1280×800 (WEBP ან JPG)." },
    { type: "text", path: "name", label: "სახელი" },
    { type: "text", path: "sub", label: "მოკლე აღწერა", long: true },
    { type: "text", path: "body", label: "ვრცელი აღწერა", long: true },
    { type: "lines", path: "points", label: "ჩამონათვალი", item: "პუნქტი", add: "პუნქტის დამატება" },
  ],
};

const projectsList: Field = {
  type: "list", path: "projects.list", label: "პროექტები", item: "პროექტი", add: "პროექტის დამატება", title: ["name"],
  hint: "საიტზე ჩანს მხოლოდ ფოტოიანი პროექტები. პროექტზე დაჭერისას საიტზე იხსნება ფანჯარა ფოტოებით და აღწერით.",
  fields: [
    { type: "image", path: "photo", label: "მთავარი ფოტო", dir: "portfolio", optional: true, hint: "ფოტოს გარეშე პროექტი საიტზე არ ჩანს. რეკომენდებული ზომა 1280×800." },
    { type: "text", path: "name", label: "პროექტის სახელი" },
    { type: "text", path: "scope", label: "მოკლე აღწერა", long: true, hint: "ჩანს ფოტოზე მიტანისას და ფანჯრის თავში." },
    { type: "text", path: "description", label: "ვრცელი აღწერა (ფანჯარაში)", long: true, hint: "არასავალდებულო. ახალი აბზაცისთვის დატოვეთ ცარიელი ხაზი." },
    { type: "gallery", path: "gallery", label: "დამატებითი ფოტოები (ფანჯარაში)", dir: "portfolio", add: "ფოტოს დამატება", hint: "ფანჯარაში მთავარი ფოტოს შემდეგ ჩანს, ისრებით გადასაფურცლად." },
    { type: "kinds", path: "kinds", label: "მიმართულებები" },
    { type: "text", path: "vendor", label: "მწარმოებელი / ბრენდი (არასავალდებულო)" },
    { type: "toggle", path: "subcontractor", label: "შესრულებულია ქვეკონტრაქტორად" },
  ],
};

const contactFields: Field[] = [
  { type: "text", path: "contact.title", label: "სექციის სათაური", long: true },
  { type: "text", path: "@contact.email", label: "ელფოსტა", hint: "ეს მისამართი ჩანს კონტაქტში, მენიუში და ქვედა ნაწილში." },
  {
    type: "list", path: "@contact.phones", label: "ტელეფონის ნომრები", item: "ნომერი", add: "ნომრის დამატება", title: ["display"], startOpen: true,
    fields: [{ type: "phone", path: "display", label: "ნომერი (მაგ. +995 555 12 34 56)" }],
  },
  { type: "text", path: "contact.emailLabel", label: "ელფოსტის წარწერა" },
  { type: "text", path: "contact.write", label: "ელფოსტის ღილაკის ტექსტი" },
  { type: "text", path: "contact.phoneLabel", label: "ტელეფონის წარწერა" },
  { type: "text", path: "contact.call", label: "ტელეფონის ღილაკის ტექსტი" },
];

const logoList = (path: string, label: string, item: string): Field => ({
  type: "list", path, label, item, add: `${item}ს დამატება`, title: ["name"],
  fields: [
    { type: "text", path: "name", label: "დასახელება", hint: "ჩანს ეკრანის მკითხველისთვის და ლოგოზე მიტანისას." },
    { type: "image", path: "file", label: "ლოგო", dir: "logos", ext: "png", logo: true, hint: "PNG გამჭვირვალე ფონით. ფერს საიტი თვითონ ადებს, ამიტომ ჩანს მხოლოდ ლოგოს ფორმა." },
  ],
});

export const PAGES: PageSpec[] = [
  {
    id: "home", label: "მთავარი", about: "საიტის პირველი გვერდი, ზემოდან ქვემოთ.", preview: "",
    sections: [
      {
        id: "hero", title: "მთავარი ბანერი", target: ".hero",
        about: "პირველი ეკრანი: დიდი სათაური, ტექსტი, ღილაკი და სისტემების ბარათები სახლზე.",
        fields: [
          { type: "text", path: "hero.title", label: "სათაური", long: true, hint: "პირველ მძიმემდე ან წერტილამდე ნაწილი მსხვილად ჩანს, დანარჩენი თხლად." },
          { type: "text", path: "hero.sub", label: "ტექსტი სათაურის ქვეშ", long: true },
          { type: "text", path: "hero.cta", label: "ღილაკის ტექსტი", hint: "იგივე ტექსტი ჩანს მენიუს ღილაკზეც." },
          { type: "image", path: "@heroImage", label: "სახლის ფოტო", dir: "hero", hint: "ამოჭრილი ფოტო გამჭვირვალე ფონით (PNG ან WEBP), დაახლოებით კვადრატული. ჩანს ბანერის მარჯვენა ქვედა კუთხეში." },
          {
            type: "list", path: "hero.services", label: "სისტემების ბარათები სახლზე", item: "ბარათი", title: ["name"], fixed: true,
            hint: "თითოეული ბარათი სახლის კონკრეტულ ადგილზეა მიბმული, ამიტომ მათი რაოდენობა არ იცვლება.",
            fields: [
              { type: "text", path: "name", label: "სახელი" },
              { type: "text", path: "detail", label: "დეტალი (არასავალდებულო)" },
            ],
          },
        ],
      },
      {
        id: "about", title: "ჩვენ შესახებ", target: "section.about",
        about: "მოკლე ტექსტი კომპანიაზე და ღილაკი „ჩვენ შესახებ“ გვერდზე.",
        fields: [
          { type: "text", path: "about.statement", label: "მთავარი წინადადება", long: true },
          { type: "text", path: "about.body", label: "ტექსტი", long: true },
          { type: "text", path: "about.more", label: "ღილაკის ტექსტი" },
          { type: "gallery", path: "@aboutPhotos", label: "ფოტოები", dir: "about", add: "ფოტოს დამატება", hint: "ფოტოები ბადეში ჩანს და რამდენიმე წამში ერთხელ ადგილს იცვლის. რეკომენდებულია 9 ფოტო, ზომა 640×400." },
        ],
      },
      {
        id: "clients", title: "კლიენტების ლოგოები", target: ".clients",
        about: "მოძრავი ზოლი კლიენტების ლოგოებით.",
        note: { text: "იგივე ლოგოები ჩანს „ჩვენ შესახებ“ გვერდზეც." },
        fields: [
          { type: "text", path: "clients.title", label: "სათაური" },
          logoList("@clients", "კლიენტები", "კლიენტი"),
        ],
      },
      {
        id: "services", title: "სერვისები", target: "section.services",
        pick: { selector: ".stack-item", list: "services.list", by: "order" },
        about: "სერვისების ბარათები ფოტოებით.",
        note: { text: "ეს სერვისები „სერვისების“ გვერდზეც ჩანს, ცვლილება ორივეგან აისახება." },
        fields: [
          { type: "text", path: "services.title", label: "სათაური" },
          { type: "text", path: "services.intro", label: "შესავალი ტექსტი", long: true },
          servicesList,
        ],
      },
      {
        id: "projects", title: "პროექტები", target: "section.portfolio",
        about: "მბრუნავი კუბი პროექტების ფოტოებით.",
        note: { text: "იგივე პროექტები ჩანს „პორტფოლიოს“ გვერდზე, ცვლილება ორივეგან აისახება." },
        fields: [
          projectsList,
          { type: "text", path: "projects.title", label: "სათაური" },
          { type: "text", path: "projects.more", label: "„ყველა პროექტი“ ღილაკის ტექსტი" },
          { type: "text", path: "projects.prev", label: "„წინა“ ღილაკი (ეკრანის მკითხველისთვის)" },
          { type: "text", path: "projects.next", label: "„შემდეგი“ ღილაკი (ეკრანის მკითხველისთვის)" },
        ],
      },
      { id: "contact", title: "კონტაქტი", target: "#contact", about: "ელფოსტა და ტელეფონები გვერდის ბოლოს.", fields: contactFields },
      {
        id: "footer", title: "ქვედა ნაწილი", target: ".foot",
        about: "მოტო და საავტორო უფლებების ტექსტი. მოტო ჩანს ჩატვირთვის ეკრანზეც.",
        fields: [
          { type: "text", path: "footer.motto.0", label: "მოტო, პირველი ნაწილი (მსხვილად)" },
          { type: "text", path: "footer.motto.1", label: "მოტო, მეორე ნაწილი (თხლად)" },
          { type: "text", path: "footer.rights", label: "უფლებების ტექსტი" },
          { type: "text", path: "preloader.label", label: "ჩატვირთვის ეკრანის წარწერა" },
        ],
      },
    ],
  },
  {
    id: "about", label: "ჩვენ შესახებ", about: "ისტორია სრულეკრანიანი ფოტოებით, შემდეგ პარტნიორები და კლიენტები.", preview: "/about",
    sections: [
      {
        id: "story", title: "ისტორიის თავები", target: ".story-chapter",
        pick: { selector: ".story-chapter", list: "story.chapters", by: "order" },
        about: "თითოეული თავი: დიდი ფოტო, სათაური და ტექსტი.",
        fields: [{
          type: "list", path: "story.chapters", label: "თავები", item: "თავი", add: "თავის დამატება", title: ["heading"],
          fields: [
            { type: "image", path: "image", label: "ფოტო", dir: "about-page", hint: "სრულეკრანიანი ჰორიზონტალური ფოტო, რეკომენდებული ზომა 2048×1280." },
            { type: "text", path: "kicker", label: "ზედა წარწერა (არასავალდებულო)" },
            { type: "text", path: "heading", label: "სათაური", long: true },
            { type: "lines", path: "body", label: "ტექსტი", long: true, item: "აბზაცი", add: "აბზაცის დამატება" },
          ],
        }],
      },
      {
        id: "partners", title: "პარტნიორები", target: 'section[aria-labelledby="partners-title"]',
        about: "მოძრავი ზოლი პარტნიორი კომპანიების ლოგოებით.",
        fields: [{ type: "text", path: "story.partners", label: "სათაური" }, logoList("@partners", "პარტნიორები", "პარტნიორი")],
      },
      {
        id: "clients", title: "კლიენტები", target: 'section[aria-labelledby="clients-title"]',
        about: "კლიენტების ლოგოების ზოლი.",
        note: { text: "იგივე ლოგოები ჩანს მთავარ გვერდზეც." },
        fields: [{ type: "text", path: "clients.title", label: "სათაური" }, logoList("@clients", "კლიენტები", "კლიენტი")],
      },
    ],
  },
  {
    id: "services", label: "სერვისები", about: "სერვისების სრული ჩამონათვალი.", preview: "/services",
    sections: [
      {
        id: "head", title: "გვერდის სათაური", target: ".page",
        about: "სათაური და შესავალი ტექსტი გვერდის თავში.",
        fields: [
          { type: "text", path: "services.title", label: "სათაური" },
          { type: "text", path: "services.intro", label: "შესავალი ტექსტი", long: true },
        ],
      },
      {
        id: "list", title: "სერვისები", target: ".svc-grid",
        pick: { selector: ".svc-card", list: "services.list", by: "order" },
        about: "ბარათები ფოტოთი, აღწერითა და ჩამონათვალით.",
        note: { text: "იგივე სერვისები ჩანს მთავარ გვერდზეც." },
        fields: [servicesList],
      },
    ],
  },
  {
    id: "portfolio", label: "პორტფოლიო", about: "შესრულებული პროექტები.", preview: "/portfolio",
    sections: [
      {
        id: "head", title: "გვერდის სათაური", target: ".page",
        about: "სათაური და ქვესათაური გვერდის თავში.",
        fields: [
          { type: "text", path: "pages.portfolio", label: "სათაური", hint: "იგივე სახელი ჩანს მენიუში." },
          { type: "text", path: "projects.title", label: "ქვესათაური", hint: "იგივე ტექსტი არის მთავარი გვერდის პროექტების სათაურიც." },
        ],
      },
      {
        id: "projects", title: "პროექტები", target: ".work-grid",
        pick: { selector: ".work-card", list: "projects.list", by: "index" },
        about: "ყველა პროექტი. საიტზე ჩანს მხოლოდ ის, ვისაც ფოტო აქვს.",
        fields: [projectsList],
      },
    ],
  },
  {
    id: "contact", label: "კონტაქტი", about: "საკონტაქტო ინფორმაცია. ჩანს მთავარი გვერდის ბოლოს, მენიუში და ქვედა ნაწილში.", preview: "",
    sections: [{ id: "contact", title: "კონტაქტი", target: "#contact", about: "ელფოსტა, ტელეფონები და ღილაკების ტექსტები.", fields: contactFields }],
  },
  {
    id: "settings", label: "პარამეტრები", about: "მენიუ, Google-ში გამოჩენა და ტექნიკური წარწერები.", preview: "",
    sections: [
      {
        id: "menu", title: "მენიუ", target: ".site-header",
        about: "გვერდების სახელები ზედა მენიუში.",
        fields: [
          { type: "text", path: "pages.home", label: "მთავარი" },
          { type: "text", path: "pages.about", label: "ჩვენ შესახებ" },
          { type: "text", path: "pages.services", label: "სერვისები" },
          { type: "text", path: "pages.portfolio", label: "პორტფოლიო" },
          { type: "text", path: "pages.contact", label: "კონტაქტი" },
          { type: "text", path: "hero.cta", label: "მენიუს ღილაკი", hint: "იგივე ტექსტია მთავარი ბანერის ღილაკზე." },
        ],
      },
      {
        id: "seo", title: "Google და სოციალური ქსელები",
        about: "როგორ ჩანს საიტი Google-ის ძიებაში და ბმულის გაზიარებისას.",
        fields: [
          { type: "text", path: "meta.title", label: "სათაური", hint: "რეკომენდებულია 60 სიმბოლომდე." },
          { type: "text", path: "meta.description", label: "აღწერა", long: true, hint: "რეკომენდებულია 160 სიმბოლომდე." },
        ],
      },
      {
        id: "a11y", title: "ტექნიკური წარწერები",
        about: "ეკრანის მკითხველისა და მობილური მენიუს წარწერები. იშვიათად სჭირდება შეცვლა.",
        fields: [
          { type: "text", path: "nav.menu", label: "„მენიუ“ ღილაკი" },
          { type: "text", path: "nav.close", label: "„დახურვა“ ღილაკი" },
          { type: "text", path: "nav.skip", label: "„შინაარსზე გადასვლა“" },
          { type: "text", path: "footer.nav", label: "ქვედა ნავიგაციის სახელი" },
          { type: "text", path: "hero.servicesLabel", label: "სისტემების ბარათების სახელი" },
        ],
      },
    ],
  },
];

export const MENU = PAGES.filter((p) => p.id !== "settings");
