// Reads the public catalog from Supabase Project A over its REST API, as the
// anon role (publishable key, RLS applies), and turns it into the website's
// shapes with rowsToCatalog().
//
// Server only. Each table is fetched through Next's data cache for
// CATALOG_REVALIDATE seconds under the tag "catalog". Any failure throws: at
// build time the build fails (the owner's rule: never publish without the
// database), and at runtime ISR keeps serving the last good page.
import { cache } from "react";
import { rowsToCatalog, SITE_COLUMNS, SITE_ORDER, type CatalogRows, type SiteCatalog, type SiteTable } from "./catalog-rows";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config";

/** Seconds a page or a catalog read may be served before it is refreshed. */
export const CATALOG_REVALIDATE = 300;
export const CATALOG_TAG = "catalog";

async function fetchTable<T extends SiteTable>(table: T): Promise<CatalogRows[T]> {
  const url = new URL(`/rest/v1/${table}`, SUPABASE_URL);
  url.searchParams.set("select", SITE_COLUMNS[table].join(","));
  url.searchParams.set("order", SITE_ORDER[table]);
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Accept: "application/json", Prefer: "count=exact" },
      next: { revalidate: CATALOG_REVALIDATE, tags: [CATALOG_TAG] },
    });
  } catch (e) {
    throw new Error(`catalog: cannot reach the database for ${table}: ${(e as Error).message}`);
  }
  if (!res.ok) {
    throw new Error(`catalog: reading ${table} failed with HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const rows = (await res.json()) as CatalogRows[T];
  if (!Array.isArray(rows)) throw new Error(`catalog: ${table} did not return a list`);
  // Never build from a partial list (PostgREST caps rows per request).
  const total = Number(res.headers.get("content-range")?.split("/")[1]);
  if (Number.isFinite(total) && total !== rows.length) {
    throw new Error(`catalog: ${table} returned ${rows.length} of ${total} rows`);
  }
  return rows;
}

/** The published catalog. Once per request (React cache), refreshed every 5 minutes. */
export const loadSiteCatalog = cache(async (): Promise<SiteCatalog> => {
  const [categories, products, product_images, product_slug_redirects] = await Promise.all([
    fetchTable("categories"),
    fetchTable("products"),
    fetchTable("product_images"),
    fetchTable("product_slug_redirects"),
  ]);
  return rowsToCatalog({ categories, products, product_images, product_slug_redirects });
});
