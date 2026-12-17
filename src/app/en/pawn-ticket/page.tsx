import type { Metadata } from "next";
import PawnTicketEnPage from "@/components/pages/PawnTicketEnPage";
import { pawnTicketEn } from "@/data/en-pages";
import { enMetadata } from "@/lib/en-metadata";

// English page (owner-approved 2026-12-18, review PT-01 to PT-69): copy lives in src/data/en-pages.ts.
export const metadata: Metadata = enMetadata("/pawn-ticket", pawnTicketEn.seo);

export default function Page() {
  return <PawnTicketEnPage />;
}
