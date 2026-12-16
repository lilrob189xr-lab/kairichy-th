import type { Metadata } from "next";
import ServicesPage from "@/components/pages/ServicesPage";
import { servicesEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";
import "../../services.css";

// DRAFT English page: the SEO copy and the few new English lines live in src/data/en-pages.ts (servicesEn); the rest
// is the English text already in src/data/services.ts. Awaits owner approval.
export const metadata: Metadata = enMetadata("/services", servicesEn.seo);

export default function Page() {
  return <ServicesPage lang="en" />;
}
