// The spec cleaning rules of migration 0004 (private.spec_clean, spec_key and
// normalized_specs), in TypeScript, so the Admin UI can show the same error
// before saving. The database trigger stays the real rule; this copy only
// gives earlier feedback. supabase/scripts/check-spec-rules.mjs runs the same
// cases through both and fails on any difference (Docker test section 7g).
//
// Pure: no imports, no network.

/** Labels that have their own column (dedicatedSpecs), then their synonyms. Same list as 0004. */
export const BLOCKED_LABELS = [
  "วัสดุ", "น้ำหนักทอง", "น้ำหนักเพชร", "ไซซ์",
  "ไซส์", "ขนาดแหวน", "size", "ring size",
  "วัสดุทำ", "material",
  "น้ำหนักทองคำ", "gold weight",
  "น้ำหนักเพชร (กะรัต)", "diamond weight",
] as const;

export const SPEC_LIMITS = { label: 40, value: 120, items: 20 } as const;

const INVISIBLE = /[\u200B\u2060\uFEFF]/g;
const SPACES = /[\t\n\r\f\v \u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/g;
const BLANK = /^[\u200C\u200D]*$/;

/** private.spec_clean: NFC, drop invisible marks, one plain space, trimmed. */
export function specClean(t: string): string {
  return t
    .normalize("NFC")
    .replace(INVISIBLE, "")
    .replace(SPACES, " ")
    .replace(/ {2,}/g, " ")
    .replace(/^ +| +$/g, "");
}

/** private.spec_key: match key for labels (never stored). */
export function specKey(t: string): string {
  return specClean(t).replaceAll("\u0E4D\u0E32", "\u0E33").replaceAll(" ", "").toLowerCase();
}

/** Characters as Postgres counts them (code points). */
const chars = (s: string) => [...s].length;

export type SpecConstraint =
  | "products_spec_blank"
  | "products_spec_too_long"
  | "products_attributes_too_many"
  | "products_attributes_item_shape"
  | "products_attributes_dedicated_label"
  | "products_attributes_duplicate_label";

export class SpecError extends Error {
  constructor(public constraint: SpecConstraint, message: string) {
    super(message);
  }
}

export interface SpecInput {
  material: string | null;
  gold_weight: string | null;
  diamond_weight: string | null;
  ring_size: string | null;
  attributes: unknown;
}

export interface CleanSpecs {
  material: string | null;
  gold_weight: string | null;
  diamond_weight: string | null;
  ring_size: string | null;
  attributes: { label: string; value: string }[];
}

const COLUMNS = ["material", "gold_weight", "diamond_weight", "ring_size"] as const;
const blockedKeys = new Set(BLOCKED_LABELS.map(specKey));

/** private.normalized_specs: cleaned values, or SpecError with the same constraint name. */
export function normalizeSpecs(input: SpecInput): CleanSpecs {
  const out = { material: null, gold_weight: null, diamond_weight: null, ring_size: null, attributes: [] } as CleanSpecs;
  for (const col of COLUMNS) {
    const v = input[col];
    if (v === null) continue;
    const c = specClean(v);
    if (BLANK.test(c)) throw new SpecError("products_spec_blank", `products_spec_blank: ${col} is blank after cleaning`);
    if (chars(c) > SPEC_LIMITS.value) {
      throw new SpecError("products_spec_too_long", `products_spec_too_long: ${col} is longer than ${SPEC_LIMITS.value} characters`);
    }
    out[col] = c;
  }

  const attrs = input.attributes;
  if (!Array.isArray(attrs)) {
    // The 0002 CHECK on the column refuses a non-array; nothing to clean.
    throw new SpecError("products_attributes_item_shape", "products_attributes_item_shape: attributes must be a list");
  }
  if (attrs.length > SPEC_LIMITS.items) {
    throw new SpecError("products_attributes_too_many", `products_attributes_too_many: more than ${SPEC_LIMITS.items} additional specs`);
  }
  const seen = new Set<string>();
  attrs.forEach((item, i) => {
    const pos = i + 1;
    const ok =
      item !== null && typeof item === "object" && !Array.isArray(item) &&
      Object.keys(item).sort().join(",") === "label,value" &&
      typeof (item as Record<string, unknown>).label === "string" &&
      typeof (item as Record<string, unknown>).value === "string";
    if (!ok) {
      throw new SpecError("products_attributes_item_shape",
        `products_attributes_item_shape: spec ${pos} must be exactly {"label": text, "value": text}`);
    }
    const { label, value } = item as { label: string; value: string };
    const lbl = specClean(label);
    const val = specClean(value);
    if (BLANK.test(lbl) || BLANK.test(val)) {
      throw new SpecError("products_spec_blank", `products_spec_blank: spec ${pos} has a blank label or value after cleaning`);
    }
    if (chars(lbl) > SPEC_LIMITS.label || chars(val) > SPEC_LIMITS.value) {
      throw new SpecError("products_spec_too_long",
        `products_spec_too_long: spec ${pos} label is longer than ${SPEC_LIMITS.label} or value longer than ${SPEC_LIMITS.value} characters`);
    }
    const k = specKey(lbl);
    if (blockedKeys.has(k)) {
      throw new SpecError("products_attributes_dedicated_label",
        `products_attributes_dedicated_label: spec ${pos} label "${lbl}" is a dedicated spec; use its own column`);
    }
    if (seen.has(k)) {
      throw new SpecError("products_attributes_duplicate_label", `products_attributes_duplicate_label: spec ${pos} label "${lbl}" is already used`);
    }
    seen.add(k);
    out.attributes.push({ label: lbl, value: val });
  });
  return out;
}
