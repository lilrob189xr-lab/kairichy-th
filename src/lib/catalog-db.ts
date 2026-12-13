// Reads the public catalog from Supabase Project A over its REST API, as the
// anon role (publishable key, RLS applies), and turns it into the website's
// shapes with rowsToCatalog().
//
// Server only. Each table is fetched through Next's data cache for
// CATALOG_REVALIDATE seconds under the tag "catalog". Any failure throws: at
// build time the build fails (the owner's rule: never publish without the
// database), and at runtime ISR keeps serving the last good page.
import { cache } from "react";
import { rowsToCatalog, SITE_COLUMNS, SITE_ORDER, SITE_PRIORITY_COLUMNS, type CatalogRows, type SiteCatalog, type SiteTable } from "./catalog-rows";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config";

/** Seconds a page or a catalog read may be served before it is refreshed. */
export const CATALOG_REVALIDATE = 300;
export const CATALOG_TAG = "catalog";

/** The database does not have the priority columns yet (migration 0006 not applied). */
class MissingPriorityColumns extends Error {}

async function fetchTable<T extends SiteTable>(table: T, columns: readonly string[] = SITE_COLUMNS[table]): Promise<CatalogRows[T]> {
  const url = new URL(`/rest/v1/${table}`, SUPABASE_URL);
  url.searchParams.set("select", columns.join(","));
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
    const body = await res.text();
    // Postgres 42703 = undefined column. Only for our own two columns, so no other error is hidden.
    if (res.status === 400 && /42703|does not exist/.test(body) && /luxury_brand|featured_rank/.test(body)) {
      throw new MissingPriorityColumns(body.slice(0, 200));
    }
    throw new Error(`catalog: reading ${table} failed with HTTP ${res.status}: ${body.slice(0, 300)}`);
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

/** Products with the priority columns; without them (migration 0006 not applied yet) the same rows as before. */
async function fetchProducts(): Promise<CatalogRows["products"]> {
  try {
    return await fetchTable("products", [...SITE_COLUMNS.products, ...SITE_PRIORITY_COLUMNS]);
  } catch (e) {
    if (e instanceof MissingPriorityColumns) return fetchTable("products");
    throw e;
  }
}

/** The published catalog. Once per request (React cache), refreshed every 5 minutes. */
export const loadSiteCatalog = cache(async (): Promise<SiteCatalog> => {
  const [categories, products, product_images, product_slug_redirects] = await Promise.all([
    fetchTable("categories"),
    fetchProducts(),
    fetchTable("product_images"),
    fetchTable("product_slug_redirects"),
  ]);
  return rowsToCatalog({ categories, products, product_images, product_slug_redirects });
});
