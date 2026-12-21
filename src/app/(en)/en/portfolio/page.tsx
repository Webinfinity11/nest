import { en } from "@/content/en";
import { metadataFor } from "@/app/Document";
import { PortfolioPage } from "@/components/site/PortfolioPage";

export const metadata = metadataFor(en, "portfolio");

export default function Page() {
  return <PortfolioPage c={en} />;
}
