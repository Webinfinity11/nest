import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { loadPreviewStore } from "@/lib/content";
import type { Content } from "@/content/types";
import { Home } from "@/components/Home";
import { AboutPage } from "@/components/site/AboutPage";
import { ServicesPage } from "@/components/site/ServicesPage";
import { PortfolioPage } from "@/components/site/PortfolioPage";

const PAGES: Record<string, (props: { c: Content }) => React.ReactNode> = {
  "": Home,
  about: AboutPage,
  services: ServicesPage,
  portfolio: PortfolioPage,
};

export default async function PreviewPage({ params }: { params: Promise<{ locale: string; page?: string[] }> }) {
  await requireAdmin();
  const { locale, page } = await params;
  const View = PAGES[(page ?? []).join("/")];
  if ((locale !== "ka" && locale !== "en") || !View) notFound();
  const store = await loadPreviewStore();
  return <View c={{ ...store[locale], shared: store.shared }} />;
}
