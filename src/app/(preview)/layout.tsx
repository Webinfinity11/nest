import type { Metadata } from "next";
import { Document } from "@/app/Document";

export { viewport } from "@/app/Document";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "გადახედვა | Nest Group", robots: { index: false, follow: false } };

/** The admin panel's preview frame: the real pages, rendered from the drafts. Behind the admin session (see proxy). */
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return <Document lang="ka">{children}</Document>;
}
