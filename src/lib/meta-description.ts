/**
 * A meta description as search engines show it: whitespace and line breaks collapsed to single spaces, and cut to
 * `max` characters (ellipsis included) at a word boundary. Thai has no spaces, so a Thai word segmenter finds the cut.
 * Display text only: the stored description is never changed.
 */
export function metaDescription(text: string | undefined, max = 160): string | undefined {
  if (!text) return text;
  const s = text.replace(/\s+/g, " ").trim();
  if (!s) return undefined;
  if (s.length <= max) return s;
  const limit = max - 1;
  let cut = 0;
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    for (const { segment, index } of new Intl.Segmenter("th", { granularity: "word" }).segment(s)) {
      if (index + segment.length > limit) break;
      cut = index + segment.length;
    }
  }
  if (cut < limit / 2) cut = limit; // no usable boundary: plain cut
  return `${s.slice(0, cut).trimEnd()}…`;
}
