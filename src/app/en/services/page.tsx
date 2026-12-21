import type { Metadata } from "next";
import ServicesPage from "@/components/pages/ServicesPage";
import { servicesEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";
import "../../services.css";

// English page (owner-approved 2026-12-17): the SEO copy and the few new English lines live in src/data/en-pages.ts (servicesEn); the rest
// is the English text already in src/data/services.ts.
export const metadata: Metadata = enMetadata("/services", servicesEn.seo);

export default function Page() {
  return <ServicesPage lang="en" />;
}

// P1 gold price SSR (owner-approved 2026-12-20): regenerate so the reference price in the first HTML stays fresh.
export const revalidate = 300;
