import { en } from "@/content/en";
import { Document, metadataFor } from "@/app/Document";

export { viewport } from "@/app/Document";
export const metadata = metadataFor(en);

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang="en">{children}</Document>;
}
