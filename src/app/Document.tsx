import { Noto_Sans_Georgian } from "next/font/google";
import type { Metadata, Viewport } from "next";
import type { Content, PageId } from "@/content/types";
import { pageHref } from "@/content/pages";
import "./globals.css";

const noto = Noto_Sans_Georgian({ subsets: ["georgian", "latin"], variable: "--font-noto", display: "swap" });

export const viewport: Viewport = { themeColor: "#edf0f8", viewportFit: "cover" };

export function metadataFor(c: Content, page: PageId = "home"): Metadata {
  const title = page === "home" ? c.meta.title : `${c.pages[page]} | Nest Group`;
  return {
    title,
    description: c.meta.description,
    metadataBase: new URL("https://nestgroup.ge"),
    alternates: { canonical: pageHref(c.locale, page), languages: { ka: pageHref("ka", page), en: pageHref("en", page) } },
    openGraph: { title, description: c.meta.description, type: "website", locale: c.locale === "ka" ? "ka_GE" : "en_US" },
  };
}

/**
 * Runs before the first paint. Without JS or with reduced motion the attribute is never set and the page is simply there.
 * Moving inside the site (the language switch) does not replay the preloader; a reload does. It belongs to the home
 * page only: elsewhere the attribute would lock the scroll with nothing to lift it.
 */
const introGate = `(function(){var p=location.pathname.replace(/\\/$/,"");if(p!==""&&p!=="/en")return;var seen=0,n=performance.getEntriesByType("navigation")[0];try{seen=sessionStorage.getItem("nest-intro");sessionStorage.setItem("nest-intro","1")}catch(e){}if((!seen||(n&&n.type==="reload"))&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro=""})()`;

export function Document({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <html lang={lang} className={noto.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introGate }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
