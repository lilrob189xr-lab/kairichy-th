import { NextResponse, type NextRequest } from "next/server";
import { branches, type BranchId } from "@/data/branches";
import { getBranchReviews } from "@/lib/google-reviews";

// GET /api/reviews?branch=<branch id>&lang=th|en
// Server-side proxy to Google Places API (New). The API key stays on the server.
// Responses are strictly uncached (no-store) per Google Maps Platform terms.
export const dynamic = "force-dynamic";

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export async function GET(req: NextRequest) {
  const branch = req.nextUrl.searchParams.get("branch") as BranchId | null;
  const lang = req.nextUrl.searchParams.get("lang") === "en" ? "en" : "th";

  if (!branch || !branches.some((b) => b.id === branch)) {
    return NextResponse.json(
      { ok: false, reason: "unknown-branch" },
      { status: 400, headers: noStoreHeaders }
    );
  }

  const result = await getBranchReviews(branch, lang);
  const status = result.ok || result.reason !== "upstream" ? 200 : 503;

  return NextResponse.json(result, { status, headers: noStoreHeaders });
}
