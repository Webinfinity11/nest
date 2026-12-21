import { ka } from "@/content/ka";
import { metadataFor } from "@/app/Document";
import { AboutPage } from "@/components/site/AboutPage";

export const metadata = metadataFor(ka, "about");

export default function Page() {
  return <AboutPage c={ka} />;
}
