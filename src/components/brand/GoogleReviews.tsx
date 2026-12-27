"use client";

import { useEffect, useState } from "react";
import { branches, type Branch, type BranchId } from "@/data/branches";
import { homepageSelectedReviewIds } from "@/data/review-places";
import { T, useLang, type Lang } from "@/components/i18n/LangProvider";
import {
  formatSummary,
  selectHomepageReviews,
  type BranchReviewsData,
  type PublicReview,
} from "@/lib/reviews-core";
import s from "./GoogleReviews.module.css";

type FetchState = {
  status: "idle" | "loading" | "done";
  data: BranchReviewsData | null;
  /** Server reason when no reviews are available (e.g. "no-key", "upstream"); null otherwise. */
  reason: string | null;
};
type PresentationMode = "selected" | "all";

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

function AverageStars({ rating, lang }: { rating: number; lang: Lang }) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  return (
    <span
      className={`${s.stars} ${s.avgStars}`}
      role="img"
      aria-label={
        lang === "en"
          ? `Average rating ${rating.toFixed(1)} out of 5 stars`
          : `คะแนนเฉลี่ย ${rating.toFixed(1)} จาก 5 ดาว`
      }
    >
      <span className={s.avgStarsBase} aria-hidden="true">☆☆☆☆☆</span>
      <span className={s.avgStarsFill} style={{ width: `${pct}%` }} aria-hidden="true">★★★★★</span>
    </span>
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

function DrawerCard({ r, lang }: { r: PublicReview; lang: Lang }) {
  const date = formatDate(r, lang);
  const authorName = r.author.uri ? (
    <a href={r.author.uri} target="_blank" rel="noopener noreferrer nofollow" className={s.name}>
      {r.author.name}
    </a>
  ) : (
    <span className={s.name}>{r.author.name}</span>
  );

  return (
    <figure className={s.card} data-gr-rating={r.rating}>
      <div className={s.cardTop}>
        <Stars rating={r.rating} lang={lang} />
        {date && <span className={s.date}>{date}</span>}
      </div>
      <blockquote className={s.quote} lang={r.languageCode ?? undefined}>
        {r.text}
      </blockquote>
      <figcaption className={s.author}>
        {r.author.photoUri && (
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

function ReviewsDrawer({
  branch,
  lang,
  mode,
  state,
  onClose,
}: {
  branch: Branch;
  lang: Lang;
  mode: PresentationMode;
  state: FetchState;
  onClose: () => void;
}) {

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const data = state.data;
  const mapsHref = data?.placeUri ?? branch.mapsUrl;
  const hasSummary = data && typeof data.rating === "number" && typeof data.userRatingCount === "number";

  const homepageSelection = data
    ? selectHomepageReviews(data.reviews, homepageSelectedReviewIds[branch.id])
    : null;
  const displayedReviews = data ? (mode === "selected" && homepageSelection ? homepageSelection.reviews : data.reviews) : [];

  // Homepage: say "selected" only when an owner-approved list actually produced the displayed subset.
  const showAsSelected = mode === "selected" && Boolean(homepageSelection?.isCuratedSubset);
  // Homepage only: when no API key is configured, show a clear empty state (not an error message).
  const showNoKeyEmptyState = mode === "selected" && !data && state.status === "done" && state.reason === "no-key";

  const drawerLabel = showAsSelected
    ? lang === "en"
      ? "Selected Customer Reviews · Google"
      : "รีวิวลูกค้าที่คัดเลือก · Google"
    : mode === "selected"
      ? lang === "en"
        ? "Reviews from customers on Google"
        : "รีวิวจากลูกค้าบน Google"
      : lang === "en"
        ? "Google Reviews · All Ratings"
        : "รีวิวลูกค้าจาก Google · ทุกคะแนน";

  return (
    <div className={s.backdrop} role="dialog" aria-modal="true" aria-labelledby="gr-drawer-title" onClick={onClose}>
      <div className={s.drawer} onClick={(e) => e.stopPropagation()} data-gr-drawer="open" data-gr-mode={mode}>
        <header className={s.drawerHead}>
          <div>
            <p className={s.drawerLabel}>{drawerLabel}</p>
            <h3 id="gr-drawer-title" className={s.drawerTitle}>
              {branch.brandName} · <T th={branch.nameTh} en={branch.nameEn ?? branch.nameTh} />
            </h3>
          </div>
          <button
            type="button"
            className={s.closeBtn}
            onClick={onClose}
            aria-label={lang === "en" ? "Close reviews" : "ปิดหน้าต่างรีวิว"}
          >
            ✕
          </button>
        </header>

        <div className={s.drawerBody}>
          {state.status === "loading" ? (
            <p className={s.drawerStatus}>
              {lang === "en" ? "Loading customer reviews from Google…" : "กำลังโหลดรีวิวจากลูกค้าบน Google…"}
            </p>
          ) : data ? (
            <>
              {hasSummary && (
                <div className={s.summaryBlock} data-gr-summary="google">
                  <p className={s.summary}>
                    <AverageStars rating={data.rating!} lang={lang} />
                    <span className={s.summaryText}>{formatSummary(data.rating!, data.userRatingCount!, lang)}</span>
                  </p>
                  {showAsSelected && (
                    <p className={s.summaryNote}>
                      {lang === "en"
                        ? "Average rating and total review count are real figures from Google across all reviews, not calculated from the selected reviews shown below."
                        : "คะแนนเฉลี่ยและจำนวนรีวิวรวมเป็นข้อมูลจริงทั้งหมดจาก Google ไม่ได้คำนวณจากรีวิวที่คัดเลือกด้านล่าง"}
                    </p>
                  )}
                </div>
              )}

              {showAsSelected && (
                <p className={s.selectedNotice} data-gr-selected-notice="true">
                  {lang === "en"
                    ? "Selected Customer Reviews (not all reviews): chosen for service relevance and usefulness to customers, not limited to 5-star reviews."
                    : "รีวิวลูกค้าที่คัดเลือก (ไม่ใช่รีวิวทั้งหมด): คัดเลือกตามเนื้อหา ความเกี่ยวข้องกับบริการ และประโยชน์ต่อลูกค้า ไม่จำกัดเฉพาะ 5 ดาว"}
                </p>
              )}

              <div className={s.drawerList}>
                {displayedReviews.map((r, i) => (
                  <DrawerCard key={`${r.id ?? r.author.name}-${r.publishTime ?? i}`} r={r} lang={lang} />
                ))}
              </div>

              <p className={s.note}>
                {showAsSelected
                  ? lang === "en"
                    ? "Showing selected customer reviews from those returned by Google Places API (up to 5 reviews per branch), not all reviews. Original review text is shown unedited and untranslated."
                    : "แสดงรีวิวลูกค้าที่คัดเลือกจากรีวิวที่ Google Places API ส่งกลับมา (สูงสุด 5 รีวิวต่อสาขา) จึงไม่ใช่รีวิวทั้งหมด ข้อความแสดงตามต้นฉบับโดยไม่แก้ไขหรือแปล"
                  : lang === "en"
                    ? "Showing customer reviews of all ratings as returned by Google Places API with no rating filter (the API returns up to 5 reviews per branch, sorted by relevance, so this is not all reviews). Original review text is shown unedited and untranslated."
                    : "แสดงรีวิวทุกคะแนนตามที่ Google Places API ส่งกลับมาโดยไม่กรองคะแนน (API ส่งกลับได้สูงสุด 5 รีวิวต่อสาขาตามความเกี่ยวข้อง จึงไม่ใช่รีวิวทั้งหมด) ข้อความแสดงตามต้นฉบับโดยไม่แก้ไขหรือแปล"}
              </p>
            </>
          ) : showNoKeyEmptyState ? (
            <div className={s.drawerFallback} data-gr-empty="no-key">
              <p className={s.emptyTitle}>
                {lang === "en"
                  ? "Customer reviews from Google are not shown here yet."
                  : "ยังไม่มีรีวิวจากลูกค้าบน Google แสดงในหน้านี้"}
              </p>
              <p>
                {lang === "en"
                  ? "You can read customer reviews of this branch directly on Google Maps."
                  : "คุณสามารถอ่านรีวิวของลูกค้าสำหรับสาขานี้ได้โดยตรงบน Google Maps"}
              </p>
              <a className={s.triggerPrimary} href={mapsHref} target="_blank" rel="noopener noreferrer">
                {lang === "en" ? "Open Google Maps" : "เปิดดูบน Google Maps"} <span aria-hidden="true">→</span>
              </a>
            </div>
          ) : (
            <div className={s.drawerFallback}>
              <p>
                {lang === "en"
                  ? "Reviews could not be loaded right now. You can read all customer reviews directly on Google Maps."
                  : "ยังไม่สามารถโหลดรีวิวได้ในขณะนี้ คุณสามารถอ่านรีวิวลูกค้าทั้งหมดได้โดยตรงบน Google Maps"}
              </p>
              <a className={s.triggerPrimary} href={mapsHref} target="_blank" rel="noopener noreferrer">
                {lang === "en" ? "Open Google Maps" : "เปิดดูบน Google Maps"} <span aria-hidden="true">→</span>
              </a>
            </div>
          )}
        </div>

        <footer className={s.drawerFoot}>
          <a className={s.all} href={mapsHref} target="_blank" rel="noopener noreferrer">
            {lang === "en" ? "See all reviews on Google Maps" : "ดูรีวิวทั้งหมดบน Google Maps"}{" "}
            <span aria-hidden="true">→</span>
          </a>
          <span className={s.attribution} translate="no">
            Google Maps
          </span>
        </footer>
      </div>
    </div>
  );
}

function BranchReviewBar({
  branch,
  lang,
  mode,
  showBranchHeader,
}: {
  branch: Branch;
  lang: Lang;
  mode: PresentationMode;
  showBranchHeader: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<FetchState>({ status: "idle", data: null, reason: null });

  const openDrawer = () => {
    setOpen(true);
    if (state.status !== "idle") return;
    setState({ status: "loading", data: null, reason: null });
    fetch(`/api/reviews?branch=${encodeURIComponent(branch.id)}&lang=${lang}`, {
      cache: "no-store",
    })
      .then((res) => res.json().catch(() => null))
      .then((json) => {
        const valid =
          json?.ok === true && Array.isArray(json.reviews) && json.reviews.length >= 1
            ? (json as BranchReviewsData)
            : null;
        const reason = valid ? null : typeof json?.reason === "string" ? json.reason : "upstream";
        setState({ status: "done", data: valid, reason });
      })
      .catch(() => {
        setState({ status: "done", data: null, reason: "upstream" });
      });
  };

  const buttonLabel =
    mode === "selected"
      ? lang === "en"
        ? "Read reviews on Google"
        : "อ่านรีวิวบน Google"
      : lang === "en"
        ? "Read Google customer reviews"
        : "อ่านรีวิวลูกค้าจาก Google";

  return (
    <div
      className={s.branch}
      aria-label={lang === "en" ? `Google reviews: ${branch.nameEn ?? branch.brandName}` : `รีวิวจาก Google: ${branch.nameTh}`}
      role="group"
      data-gr-mode={mode}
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

      <div className={s.triggerBar} data-gr-stage="drawer-bar">
        <div className={s.triggerActions}>
          <button
            type="button"
            className={s.triggerPrimary}
            onClick={openDrawer}
            data-gr-open={branch.id}
          >
            {buttonLabel}
          </button>
          <a className={s.all} href={branch.mapsUrl} target="_blank" rel="noopener noreferrer">
            {lang === "en" ? "See all on Google Maps" : "ดูรีวิวทั้งหมดบน Google Maps"}{" "}
            <span aria-hidden="true">→</span>
          </a>
        </div>
        <span className={s.attribution} translate="no">
          Google Maps
        </span>
      </div>

      {open && (
        <ReviewsDrawer
          branch={branch}
          lang={lang}
          mode={mode}
          state={state}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

export function HomeReviews() {
  const { lang } = useLang();
  return (
    <div>
      <section className={`section section--ivory ${s.section}`} aria-labelledby="google-reviews-h">
        <div className="container">
          <header className="shead">
            <p className="label shead__label">
              <T th="Google Reviews" en="Google Reviews" />
            </p>
            <h2 id="google-reviews-h">
              <T th="รีวิวจากลูกค้าบน Google" en="Reviews from customers on Google" />
            </h2>
          </header>
          {branches.map((b) => (
            <BranchReviewBar key={b.id} branch={b} lang={lang} mode="selected" showBranchHeader />
          ))}
        </div>
      </section>
    </div>
  );
}

export function BranchReviews({ branchId }: { branchId: BranchId }) {
  const { lang } = useLang();
  const branch = branches.find((b) => b.id === branchId)!;
  return (
    <div className="container">
      <div className={s.inline}>
        <p className="label">
          <T th="รีวิวลูกค้าจาก Google" en="Google Reviews" />
        </p>
        <BranchReviewBar branch={branch} lang={lang} mode="all" showBranchHeader={false} />
      </div>
    </div>
  );
}
