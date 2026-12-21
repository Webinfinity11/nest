import { ka } from "@/content/ka";
import { metadataFor } from "@/app/Document";
import { PortfolioPage } from "@/components/site/PortfolioPage";

export const metadata = metadataFor(ka, "portfolio");

export default function Page() {
  return <PortfolioPage c={ka} />;
}
