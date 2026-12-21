import { en } from "@/content/en";
import { metadataFor } from "@/app/Document";
import { AboutPage } from "@/components/site/AboutPage";

export const metadata = metadataFor(en, "about");

export default function Page() {
  return <AboutPage c={en} />;
}
