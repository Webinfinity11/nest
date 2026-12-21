import { ka } from "@/content/ka";
import { Document, metadataFor } from "@/app/Document";

export { viewport } from "@/app/Document";
export const metadata = metadataFor(ka);

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang="ka">{children}</Document>;
}
