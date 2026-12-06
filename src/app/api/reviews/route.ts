import { NextResponse, type NextRequest } from "next/server";
import { branches, type BranchId } from "@/data/branches";
import { getBranchReviews } from "@/lib/google-reviews";

// GET /api/reviews?branch=<branch id>&lang=th|en
// Server-side proxy to Google Places API (New). The key stays on the server. Responses are not cached
// (Google's terms restrict caching Places content), so the browser asks only when the section scrolls into view.
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
  const branch = req.nextUrl.searchParams.get("branch") as BranchId | null;
  const lang = req.nextUrl.searchParams.get("lang") === "en" ? "en" : "th";
  if (!branch || !branches.some((b) => b.id === branch)) {
    return NextResponse.json({ ok: false, reason: "unknown-branch" }, { status: 400, headers: noStore });
  }
  const r = await getBranchReviews(branch, lang);
  // Reasons are generic (no upstream detail); "hidden" outcomes answer 200 so the page simply shows nothing.
  return NextResponse.json(r, { status: r.ok || r.reason !== "upstream" ? 200 : 503, headers: noStore });
}
