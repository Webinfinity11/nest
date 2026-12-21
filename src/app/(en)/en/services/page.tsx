import { en } from "@/content/en";
import { metadataFor } from "@/app/Document";
import { ServicesPage } from "@/components/site/ServicesPage";

export const metadata = metadataFor(en, "services");

export default function Page() {
  return <ServicesPage c={en} />;
}
