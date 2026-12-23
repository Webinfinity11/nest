import { getContent } from "@/lib/content";
import { Home } from "@/components/Home";

export default async function Page() {
  return <Home c={await getContent("ka")} />;
}
