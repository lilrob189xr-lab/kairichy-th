"use client";

import { useEffect, useMemo, useState } from "react";
import type { CardModel } from "@/lib/catalog";
import { comparePriority } from "@/lib/catalog-priority";
import ProductCard from "./ProductCard";
import EmptyState from "./EmptyState";
import { useLang } from "@/components/i18n/LangProvider";
import { ukSpelling } from "@/lib/uk";

interface Props {
  items: CardModel[];
  categories: { slug: string; nameTh: string; nameEn: string }[];
  /** null = product-type filter hidden (types not yet confirmed by the owner) */
  types: { id: string; nameTh: string }[] | null;
  /** keep ?category= in the address bar (off in the static review preview) */
  syncUrl?: boolean;
}

type Sort = "featured" | "name-asc" | "name-desc" | "category";

export default function CatalogBrowser({ items: rawItems, categories, types, syncUrl = true }: Props) {
  const { lang } = useLang();
  // English pages: British spelling for the English names shown (display only; the database is unchanged), and search
  // also matches the British spelling ("jewellery"). Thai pages get the items exactly as before.
  const items = useMemo(
    () => lang === "en"
      ? rawItems.map((i) => ({
          ...i,
          titleEn: i.titleEn ? ukSpelling(i.titleEn) : i.titleEn,
          searchText: i.searchText + " " + ukSpelling(i.searchText),
        }))
      : rawItems,
    [rawItems, lang]
  );
  const t = (th: string, en: string) => (lang === "en" ? en : th);
  // The server renders the full list ("all"), so the products are in the HTML for search engines and
  // first paint; a ?category= link is applied right after the page loads in the browser.
  const [category, setCategory] = useState<string>("all");
  const [urlRead, setUrlRead] = useState(false);
  const [type, setType] = useState<string>("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("featured");

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("category");
    if (initial && categories.some((c) => c.slug === initial)) setCategory(initial);
    setUrlRead(true);
  }, [categories]);

  // Keep the category in the URL so the browser Back button and shared links return to the same view.
  // Waits until the ?category= of the address has been read, so it is never cleared on load.
  useEffect(() => {
    if (!syncUrl || !urlRead) return;
    const url = new URL(window.location.href);
    if (category === "all") url.searchParams.delete("category"); else url.searchParams.set("category", category);
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, [category, syncUrl, urlRead]);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const i of items) if (i.categorySlug) m[i.categorySlug] = (m[i.categorySlug] ?? 0) + 1;
    return m;
  }, [items]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = items.filter(
      (i) =>
        (category === "all" || i.categorySlug === category) &&
        (type === "all" || i.typeId === type) &&
        (!term || i.searchText.includes(term))
    );
    // English pages sort by the name the card shows (English name where the product has one); Thai is unchanged.
    const byName = lang === "en"
      ? (a: CardModel, b: CardModel) => (a.titleEn ?? a.title).localeCompare(b.titleEn ?? b.title, "en", { numeric: true })
      : (a: CardModel, b: CardModel) => a.title.localeCompare(b.title, "th", { numeric: true });
    // Sort runs after the filters, so the priority order also applies inside a category and to search results.
    return [...list].sort((a, b) =>
      sort === "featured" ? comparePriority(a, b)
        : sort === "name-desc" ? byName(b, a)
        : sort === "category" ? a.categoryOrder - b.categoryOrder || byName(a, b)
        : byName(a, b)
    );
  }, [items, category, type, q, sort, lang]);

  const filtered = category !== "all" || type !== "all" || q.trim() !== "";
  const reset = () => { setCategory("all"); setType("all"); setQ(""); };

  const emptyMessage =
    items.length === 0 || (category !== "all" && !q.trim() && type === "all")
      ? t("ขณะนี้ยังไม่มีสินค้าที่พร้อมแสดงในหมวดหมู่นี้", "No products in this category yet")
      : t("ไม่พบสินค้าที่ตรงกับการค้นหา", "No matching products");

  return (
    <div>
      <div className="catalog-toolbar" role="search">
        <label className="field field--grow field--search">
          <span className="sr-only">{t("ค้นหาสินค้า", "Search products")}</span>
          <input type="search" placeholder={t("ค้นหาสินค้า", "Search products")} value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button type="button" className="field__clear" aria-label={t("ล้างคำค้นหา", "Clear search")} onClick={() => setQ("")}>×</button>}
        </label>
        <label className="field">
          <span className="sr-only">{t("เรียงลำดับ", "Sort by")}</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="featured">{t("สินค้าแนะนำ", "Featured")}</option>
            <option value="name-asc">{t("ชื่อสินค้า A–Z", "Name A–Z")}</option>
            <option value="name-desc">{t("ชื่อสินค้า Z–A", "Name Z–A")}</option>
            <option value="category">{t("หมวดหมู่", "Category")}</option>
          </select>
        </label>
      </div>

      <div className="chips" role="group" aria-label={t("กรองตามหมวดหมู่", "Filter by category")}>
        <button type="button" className="chip" aria-pressed={category === "all"} onClick={() => setCategory("all")}>
          {t("ทั้งหมด", "All")} <span className="chip__n">{items.length}</span>
        </button>
        {categories.map((c) => (
          <button key={c.slug} type="button" className="chip" aria-pressed={category === c.slug} onClick={() => setCategory(c.slug)}>
            {t(c.nameTh, ukSpelling(c.nameEn))} <span className="chip__n">{counts[c.slug] ?? 0}</span>
          </button>
        ))}
      </div>

      {types && (
        <div className="chips chips--sub" role="group" aria-label="กรองตามประเภท">
          <button type="button" className="chip" aria-pressed={type === "all"} onClick={() => setType("all")}>ทุกประเภท</button>
          {types.map((t) => (
            <button key={t.id} type="button" className="chip" aria-pressed={type === t.id} onClick={() => setType(t.id)}>{t.nameTh}</button>
          ))}
        </div>
      )}

      <div className="catalog-status">
        <p className="catalog-count" aria-live="polite">{t(`แสดง ${results.length} รายการ`, `Showing ${results.length} items`)}</p>
        {filtered && <button type="button" className="catalog-reset" onClick={reset}>{t("ล้างตัวกรอง", "Clear filters")}</button>}
      </div>

      {results.length > 0 ? (
        <div className="pgrid">
          {results.map((i, idx) => <ProductCard key={i.id} item={i} priority={idx < 4} lang={lang === "en" ? "en" : undefined} />)}
        </div>
      ) : (
        <EmptyState message={emptyMessage} />
      )}
    </div>
  );
}
