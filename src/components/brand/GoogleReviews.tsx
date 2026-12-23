"use client";

import { useEffect, useRef, useState } from "react";
import { branches, type Branch, type BranchId } from "@/data/branches";
import { T, useLang, type Lang } from "@/components/i18n/LangProvider";
import { formatSummary, type BranchReviewsData, type PublicReview } from "@/lib/reviews-core";
import s from "./GoogleReviews.module.css";

// Genuine Google reviews per branch, fetched through server-side /api/reviews (no-store)
// only when the visitor scrolls near the reviews section.
// - Shows up to 5 reviews per branch as returned by Google (all ratings 1-5, never filtered to 5 stars).
// - Original review text is shown untranslated and unedited.
// - On error, empty response, or missing key: hides review cards while keeping the branch link to Google Maps.
// - Shows the branch rating summary (average stars, average to 1 decimal, total review count) only when Google returns both values.
// - Reserves vertical height while idle/loading to minimize Cumulative Layout Shift (CLS);
//   once the fallback (error / empty / no key) is shown, the reserved height collapses to the content.

type FetchState = { status: "idle" | "loading" | "done"; data: BranchReviewsData | null };

function useNearViewport<T extends Element>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  return [ref, near];
}

function useBranchReviews(ids: BranchId[], lang: Lang, enabled: boolean) {
  const [state, setState] = useState<Record<string, FetchState>>({});
  const key = ids.join(",");

  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    for (const id of key.split(",") as BranchId[]) {
      setState((prev) => ({ ...prev, [id]: { status: "loading", data: null } }));
      fetch(`/api/reviews?branch=${encodeURIComponent(id)}&lang=${lang}`, {
        signal: ctrl.signal,
        cache: "no-store",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          const valid =
            json?.ok === true && Array.isArray(json.reviews) && json.reviews.length >= 1
              ? (json as BranchReviewsData)
              : null;
          setState((prev) => ({ ...prev, [id]: { status: "done", data: valid } }));
        })
        .catch(() => {
          if (!ctrl.signal.aborted) {
            setState((prev) => ({ ...prev, [id]: { status: "done", data: null } }));
          }
        });
    }
    return () => ctrl.abort();
  }, [key, lang, enabled]);

  return state;
}

function Stars({ rating, lang }: { rating: number; lang: Lang }) {
  const clamped = Math.max(1, Math.min(5, Math.round(rating)));
  const filled = "★".repeat(clamped);
  const empty = "☆".repeat(5 - clamped);
  return (
    <span
      className={s.stars}
      role="img"
      aria-label={lang === "en" ? `Rated ${clamped} out of 5 stars` : `ให้คะแนน ${clamped} จาก 5 ดาว`}
    >
      <span aria-hidden="true">{filled}</span>
      {empty && <span className={s.starsEmpty} aria-hidden="true">{empty}</span>}
    </span>
  );
}

/** Average rating as 5 gold stars with a partial fill for fractional averages (e.g. 4.8). */
function AverageStars({ rating, lang }: { rating: number; lang: Lang }) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  return (
    <span
      className={`${s.stars} ${s.avgStars}`}
      role="img"
      aria-label={
        lang === "en"
          ? "Average rating " + rating.toFixed(1) + " out of 5 stars"
          : "คะแนนเฉลี่ย " + rating.toFixed(1) + " จาก 5 ดาว"
      }
    >
      <span className={s.avgStarsBase} aria-hidden="true">☆☆☆☆☆</span>
      <span className={s.avgStarsFill} style={{ width: `${pct}%` }} aria-hidden="true">★★★★★</span>
    </span>
  );
}

function RatingSummary({ data, lang }: { data: BranchReviewsData; lang: Lang }) {
  const { rating, userRatingCount } = data;
  if (typeof rating !== "number" || typeof userRatingCount !== "number") return null;
  return (
    <p className={s.summary}>
      <AverageStars rating={rating} lang={lang} />
      <span className={s.summaryText}>{formatSummary(rating, userRatingCount, lang)}</span>
    </p>
  );
}

function formatDate(r: PublicReview, lang: Lang): string | null {
  if (r.relativeTime) return r.relativeTime;
  if (r.publishTime) {
    const d = new Date(r.publishTime);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString(lang === "en" ? "en-GB" : "th-TH", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "Asia/Bangkok",
      });
    }
  }
  return null;
}

function ReviewCard({ r, lang }: { r: PublicReview; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const long = r.text.length > 260;
  const date = formatDate(r, lang);
  const authorName = r.author.uri ? (
    <a href={r.author.uri} target="_blank" rel="noopener noreferrer nofollow" className={s.name}>
      {r.author.name}
    </a>
  ) : (
    <span className={s.name}>{r.author.name}</span>
  );

  return (
    <figure className={s.card}>
      <div className={s.cardTop}>
        <Stars rating={r.rating} lang={lang} />
        {date && <span className={s.date}>{date}</span>}
      </div>
      <blockquote className={`${s.quote} ${long && !open ? s.clamp : ""}`} lang={r.languageCode ?? undefined}>
        {r.text}
      </blockquote>
      {long && (
        <button type="button" className={s.more} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? (lang === "en" ? "Show less" : "ย่อ") : (lang === "en" ? "Read more" : "อ่านต่อ")}
        </button>
      )}
      <figcaption className={s.author}>
        {r.author.photoUri && (
          // Google-hosted profile photo, loaded directly as provided by Google Places API.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={r.author.photoUri}
            alt={r.author.name}
            width={36}
            height={36}
            className={s.avatar}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        )}
        <span className={s.meta}>{authorName}</span>
      </figcaption>
      {(r.reviewUri || r.flagUri) && (
        <p className={s.links}>
          {r.reviewUri && (
            <a href={r.reviewUri} target="_blank" rel="noopener noreferrer nofollow">
              {lang === "en" ? "View on Google Maps" : "ดูรีวิวนี้บน Google Maps"}
            </a>
          )}
          {r.flagUri && (
            <a href={r.flagUri} target="_blank" rel="noopener noreferrer nofollow">
              {lang === "en" ? "Report" : "รายงาน"}
            </a>
          )}
        </p>
      )}
    </figure>
  );
}

function BranchReviewBlock({
  branch,
  state,
  lang,
  showBranchHeader,
}: {
  branch: Branch;
  state: FetchState | undefined;
  lang: Lang;
  showBranchHeader: boolean;
}) {
  const status = state?.status ?? "idle";
  const data = state?.data ?? null;
  const mapsHref = data?.placeUri ?? branch.mapsUrl;
  const isFallback = status === "done" && !data;
  const reserved = showBranchHeader ? s.branchReserved : s.branchInlineReserved;

  return (
    <div
      className={`${s.branch} ${isFallback ? "" : reserved}`}
      aria-label={lang === "en" ? `Google reviews: ${branch.nameEn ?? branch.brandName}` : `รีวิวจาก Google: ${branch.nameTh}`}
      role="group"
    >
      {showBranchHeader && (
        <header className={s.branchHead}>
          <span className={s.branchNo}>{branch.number}</span>
          <span>
            <span className={s.branchBrand}>{branch.brandName}</span>
            <span className={s.branchName}>
              <T th={branch.nameTh} en={branch.nameEn ?? branch.nameTh} />
            </span>
          </span>
        </header>
      )}

      {data ? (
        <>
          <RatingSummary data={data} lang={lang} />
          <div className={s.grid}>
            {data.reviews.map((r, i) => (
              <ReviewCard key={`${r.author.name}-${r.publishTime ?? i}`} r={r} lang={lang} />
            ))}
          </div>
          <footer className={s.foot}>
            <a className={s.all} href={mapsHref} target="_blank" rel="noopener noreferrer">
              {lang === "en" ? "See all reviews on Google Maps" : "ดูรีวิวทั้งหมดบน Google Maps"}{" "}
              <span aria-hidden="true">→</span>
            </a>
            <span className={s.attribution} translate="no">
              Google Maps
            </span>
          </footer>
        </>
      ) : (
        <div className={s.fallback}>
          {!isFallback && (
            <div className={s.statusSlot} aria-live="polite">
              {status === "loading" && (
                <p className={s.loadingText}>
                  {lang === "en" ? "Loading Google reviews" : "กำลังโหลดรีวิวจาก Google"}
                </p>
              )}
            </div>
          )}
          <footer className={s.footCompact}>
            <a className={s.all} href={mapsHref} target="_blank" rel="noopener noreferrer">
              {lang === "en" ? "Read customer reviews on Google" : "อ่านรีวิวลูกค้าบน Google"}{" "}
              <span aria-hidden="true">→</span>
            </a>
          </footer>
        </div>
      )}
    </div>
  );
}

function Disclosure({ lang }: { lang: Lang }) {
  return (
    <p className={s.note}>
      {lang === "en"
        ? "Showing customer reviews selected and ordered by relevance by Google (up to 5 reviews per branch). Original review text is shown unedited and untranslated."
        : "แสดงรีวิวจากลูกค้าตามที่ Google เลือกและเรียงลำดับตามความเกี่ยวข้อง (สูงสุด 5 รีวิวต่อสาขา) ข้อความแสดงตามต้นฉบับโดยไม่แก้ไขหรือแปล"}
    </p>
  );
}

/** Home page: dedicated Quiet Luxury section with separate blocks for Central Phuket and Naka Market. */
export function HomeReviews() {
  const { lang } = useLang();
  const [ref, near] = useNearViewport<HTMLDivElement>();
  const states = useBranchReviews(
    branches.map((b) => b.id),
    lang,
    near
  );
  const hasAnyReviews = branches.some((b) => Boolean(states[b.id]?.data));

  return (
    <div ref={ref}>
      <section className={`section section--ivory ${s.section}`} aria-labelledby="google-reviews-h">
        <div className="container">
          <header className="shead">
            <p className="label shead__label">Google Reviews</p>
            <h2 id="google-reviews-h">
              <T th="เสียงจากลูกค้าของเรา" en="From our customers" />
            </h2>
          </header>
          {branches.map((b) => (
            <BranchReviewBlock key={b.id} branch={b} state={states[b.id]} lang={lang} showBranchHeader />
          ))}
          {hasAnyReviews && <Disclosure lang={lang} />}
        </div>
      </section>
    </div>
  );
}

/** Locations page: displays only the given branch's Google reviews. */
export function BranchReviews({ branchId }: { branchId: BranchId }) {
  const { lang } = useLang();
  const [ref, near] = useNearViewport<HTMLDivElement>();
  const states = useBranchReviews([branchId], lang, near);
  const branch = branches.find((b) => b.id === branchId)!;
  const hasReviews = Boolean(states[branchId]?.data);

  return (
    <div ref={ref} className="container">
      <div className={s.inline}>
        <p className="label">
          <T th="รีวิวจากลูกค้าบน Google" en="Google Reviews" />
        </p>
        <BranchReviewBlock branch={branch} state={states[branchId]} lang={lang} showBranchHeader={false} />
        {hasReviews && <Disclosure lang={lang} />}
      </div>
    </div>
  );
}
