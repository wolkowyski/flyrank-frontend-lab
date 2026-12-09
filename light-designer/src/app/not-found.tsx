import Link from "next/link";
import { PageIntro } from "@/components/PageIntro";

export default function NotFound() {
  return (
    <PageIntro title="Nothing here">
      This address has no screen. <Link href="/">Go to the designer</Link>.
    </PageIntro>
  );
}
