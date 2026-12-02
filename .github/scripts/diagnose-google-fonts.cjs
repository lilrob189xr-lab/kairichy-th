// CI diagnostic only: it does not change the website.
// Calls Next.js's own next/font/google helpers for the four fonts in src/app/layout.tsx,
// so the URL and User-Agent sent to Google Fonts are identical to a real `next build`.
// For each font it prints every font file URL Google returns, and flags any URL that does
// not end in a font file extension (next/font fails on those with
// "TypeError: Cannot read properties of null (reading '1')").
// Keep the options below in sync with src/app/layout.tsx.
const base = "next/dist/compiled/@next/font/dist/google/";
const { validateGoogleFontFunctionCall } = require(base + "validate-google-font-function-call");
const { getFontAxes } = require(base + "get-font-axes");
const { getGoogleFontsUrl } = require(base + "get-google-fonts-url");
const { fetchCSSFromGoogleFonts } = require(base + "fetch-css-from-google-fonts");
const { findFontFilesInCss } = require(base + "find-font-files-in-css");

const fonts = [
  ["Cormorant_Garamond", { subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-cormorant", display: "swap" }],
  ["Inter", { subsets: ["latin"], variable: "--font-inter", display: "swap" }],
  ["IBM_Plex_Sans_Thai", { subsets: ["thai", "latin"], weight: ["300", "400", "500", "600"], variable: "--font-plex-thai", display: "swap" }],
  ["Noto_Sans_Thai", { subsets: ["thai"], variable: "--font-noto-thai", display: "swap" }],
];

const FONT_EXT = /\.(woff|woff2|eot|ttf|otf)$/;

(async () => {
  let bad = 0;
  for (const [fn, opts] of fonts) {
    const v = validateGoogleFontFunctionCall(fn, opts);
    const url = getGoogleFontsUrl(v.fontFamily, getFontAxes(v.fontFamily, v.weights, v.styles, v.selectedVariableAxes), v.display);
    console.log(`\n=== ${v.fontFamily}\nCSS URL: ${url}`);
    try {
      const css = await fetchCSSFromGoogleFonts(url, v.fontFamily, false);
      const files = findFontFilesInCss(css, v.subsets);
      console.log(`CSS bytes: ${css.length}, font files: ${files.length}`);
      for (const { googleFontFileUrl } of files) {
        const ok = FONT_EXT.test(googleFontFileUrl);
        if (!ok) bad++;
        console.log(`${ok ? "  ok " : "  BAD"} ${googleFontFileUrl}`);
      }
      if (files.length === 0) console.log(css.slice(0, 1500));
    } catch (e) {
      bad++;
      console.log(`  FETCH ERROR: ${e && e.message}`);
    }
  }
  console.log(`\nSummary: ${bad} problem URL(s)`);
})();
