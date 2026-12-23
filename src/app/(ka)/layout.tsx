import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import { Document, metadataFor } from "@/app/Document";

export { viewport } from "@/app/Document";

/** Copy comes from Postgres and changes from the admin panel, so pages render per request (from an in-memory cache). */
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return metadataFor(await getContent("ka"));
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang="ka">{children}</Document>;
}
