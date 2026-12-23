import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import { metadataFor } from "@/app/Document";
import { AboutPage } from "@/components/site/AboutPage";

export async function generateMetadata(): Promise<Metadata> {
  return metadataFor(await getContent("en"), "about");
}

export default async function Page() {
  return <AboutPage c={await getContent("en")} />;
}
