import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import { metadataFor } from "@/app/Document";
import { ServicesPage } from "@/components/site/ServicesPage";

export async function generateMetadata(): Promise<Metadata> {
  return metadataFor(await getContent("ka"), "services");
}

export default async function Page() {
  return <ServicesPage c={await getContent("ka")} />;
}
