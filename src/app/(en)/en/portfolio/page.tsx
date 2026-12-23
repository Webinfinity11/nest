import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import { metadataFor } from "@/app/Document";
import { PortfolioPage } from "@/components/site/PortfolioPage";

export async function generateMetadata(): Promise<Metadata> {
  return metadataFor(await getContent("en"), "portfolio");
}

export default async function Page() {
  return <PortfolioPage c={await getContent("en")} />;
}
