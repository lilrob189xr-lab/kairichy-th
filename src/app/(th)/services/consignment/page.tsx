import type { Metadata } from "next";
import { consignment as cn } from "@/data/consignment";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import ConsignmentPage from "@/components/pages/ConsignmentPage";
import "../../../services.css";

// รับฝากขาย (consignment): both branches, owner-confirmed terms 2026-12-08. Copy and terms live in src/data/consignment.ts.
const pageTitle = { absolute: cn.seo.title };
const pageDescription = cn.seo.description;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages(cn.path, pageSocial(cn.path, { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <ConsignmentPage lang="th" />;
}
