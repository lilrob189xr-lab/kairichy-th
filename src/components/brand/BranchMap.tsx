import type { Branch } from "@/data/branches";

/**
 * Embedded Google Map for a branch (owner-provided embed URL; no API key).
 * Loads lazily, so it costs nothing until the visitor scrolls to it. English pages ask Google for English map labels.
 */
export default function BranchMap({ branch: b, lang = "th" }: { branch: Branch; lang?: "th" | "en" }) {
  const src = lang === "en" ? b.mapEmbedUrl.replace(/!1sth!2sth/g, "!1sen!2sth") : b.mapEmbedUrl;
  return (
    <div className="bmap">
      <iframe
        src={src}
        title={lang === "en" ? `Map: ${b.brandName}` : `แผนที่ ${b.brandName}`}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
