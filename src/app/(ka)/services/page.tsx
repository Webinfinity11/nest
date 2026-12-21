import { ka } from "@/content/ka";
import { metadataFor } from "@/app/Document";
import { ServicesPage } from "@/components/site/ServicesPage";

export const metadata = metadataFor(ka, "services");

export default function Page() {
  return <ServicesPage c={ka} />;
}
