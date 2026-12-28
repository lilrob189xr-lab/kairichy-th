// Turns a quoted market price into the THB price of ONE GRAM OF PURE METAL,
// the only unit the pricing data store accepts. No price is stored here.
//   node pricing.mjs baht-bar 965 <THB per baht-weight>
//   node pricing.mjs ozt <USD per troy ounce> <THB per USD>
//   node pricing.mjs gram <fineness 1-1000 (or 9999)> <THB per gram at that fineness>
import { pathToFileURL } from "node:url";

export const GRAMS_PER_TROY_OUNCE = 31.1034768;
export const GRAMS_PER_BAHT = { bar: 15.244, ornament: 15.16 };
// Karat stamps use their legal fineness (18K = 750), not 18/24 rounded by hand.
export const FRACTION = {
  9999: 0.9999, 999: 0.999, 990: 0.99, 965: 0.965, 950: 0.95, 925: 0.925,
  916: 0.916, 900: 0.9, 750: 0.75, 585: 0.585, 375: 0.375,
};

const pos = (n, what) => {
  if (typeof n !== "number" || !Number.isFinite(n) || n <= 0) throw new Error(`${what} must be a positive number`);
  return n;
};
const fraction = (grade) => {
  const f = FRACTION[grade];
  if (!f) throw new Error(`unknown purity grade: ${grade}`);
  return f;
};

export const pureFromBahtWeight = (thb, grade = 965, kind = "bar") => {
  if (!GRAMS_PER_BAHT[kind]) throw new Error(`unknown baht-weight kind: ${kind}`);
  return pos(thb, "price") / (GRAMS_PER_BAHT[kind] * fraction(grade));
};
export const pureFromTroyOunce = (usd, thbPerUsd) => (pos(usd, "price") * pos(thbPerUsd, "fx")) / GRAMS_PER_TROY_OUNCE;
export const pureFromGram = (thb, grade) => pos(thb, "price") / fraction(grade);

/** Reference for the formula used in the scenario. */
export function value({ grams, purityFraction, purePerGram, buyPerGram }) {
  const metalValue = pos(grams, "weight") * pos(purityFraction, "purity") * pos(purePerGram, "pure price");
  const estimate = grams * pos(buyPerGram, "buy price");
  if (purityFraction > 1) throw new Error("purity above 1");
  if (estimate > metalValue) throw new Error("buy price above metal value");
  const r = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  return { metalValue: r(metalValue), estimate: r(estimate), spread: r(metalValue - estimate) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, a, b] = process.argv.slice(2);
  const out =
    mode === "baht-bar" ? pureFromBahtWeight(Number(b), a, "bar")
    : mode === "ozt" ? pureFromTroyOunce(Number(a), Number(b))
    : mode === "gram" ? pureFromGram(Number(b), a)
    : null;
  if (out === null) { console.error("usage: baht-bar <grade> <thb> | ozt <usd> <thbPerUsd> | gram <grade> <thb>"); process.exit(2); }
  console.log(`pure_price_per_gram (THB) = ${out.toFixed(4)}`);
}
