"use client";

import { useEffect, useRef, useState } from "react";
import { branches, type Branch, type BranchId } from "@/data/branches";
import { T, useLang, type Lang } from "@/components/i18n/LangProvider";
import type { BranchReviews, PublicReview } from "@/lib/reviews-core";
import s from "./GoogleReviews.module.css";

// Genuine Google reviews per branch, fetched through /api/reviews (server-side key) only when the block nears the
// viewport. Nothing is shown until a branch has at least 2 five-star reviews; any error, missing key or unverified
// Place ID simply renders nothing. Review text, names, ratings and dates come from Google unchanged.

type State = { status: "idle" | "loading" | "done"; data: BranchReviews | null };

function useNearViewport<T extends Element>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return [ref, near];
}

function useBranchReviews(ids: BranchId[], lang: Lang, enabled: boolean) {
  const [state, setState] = useState<Record<string, State>>({});
  const key = ids.join(",");
  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    for (const id of key.split(",") as BranchId[]) {
      setState((p) => ({ ...p, [id]: { status: "loading", data: null } }));
      fetch(`/api/reviews?branch=${id}&lang=${lang}`, { signal: ctrl.signal, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => setState((p) => ({ ...p, [id]: { status: "done", data: j?.ok && Array.isArray(j.reviews) && j.reviews.length >= 2 ? (j as BranchReviews) : null } })))
        .catch(() => { if (!ctrl.signal.aborted) setState((p) => ({ ...p, [id]: { status: "done", data: null } })); });
    }
    return () => ctrl.abort();
  }, [key, lang, enabled]);
  return state;
}

const Stars = ({ lang }: { lang: Lang }) => (
  <span className={s.stars} role="img" aria-label={lang === "en" ? "Rated 5 out of 5 stars" : "ให้คะแนน 5 จาก 5 ดาว"}>
    {"★★★★★"}
  </span>
);

function formatDate(r: PublicReview, lang: Lang) {
  if (r.publishTime) {
    const d = new Date(r.publishTime);
    if (!Number.isNaN(d.getTime()))
      return d.toLocaleDateString(lang === "en" ? "en-GB" : "th-TH", { year: "numeric", month: "long", timeZone: "Asia/Bangkok" });
  }
  return r.relativeTime;
}

function ReviewCard({ r, lang }: { r: PublicReview; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const long = r.text.length > 280;
  const date = formatDate(r, lang);
  const Name = r.author.uri
    ? <a href={r.author.uri} target="_blank" rel="noopener noreferrer nofollow" className={s.name}>{r.author.name}</a>
    : <span className={s.name}>{r.author.name}</span>;
  return (
    <figure className={s.card}>
      <Stars lang={lang} />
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
          // Google-hosted profile photo, shown as provided (no next/image proxying of third-party content).
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.author.photoUri} alt="" width={36} height={36} className={s.avatar} loading="lazy" referrerPolicy="no-referrer" />
        )}
        <span className={s.meta}>
          {Name}
          {date && <span className={s.date}>{date}</span>}
        </span>
      </figcaption>
      {(r.reviewUri || r.flagUri) && (
        <p className={s.links}>
          {r.reviewUri && <a href={r.reviewUri} target="_blank" rel="noopener noreferrer nofollow">{lang === "en" ? "View on Google Maps" : "ดูรีวิวนี้บน Google Maps"}</a>}
          {r.flagUri && <a href={r.flagUri} target="_blank" rel="noopener noreferrer nofollow">{lang === "en" ? "Report" : "รายงาน"}</a>}
        </p>
      )}
    </figure>
  );
}

function BranchBlock({ branch, data, lang, showBranch }: { branch: Branch; data: BranchReviews; lang: Lang; showBranch: boolean }) {
  return (
    <div className={s.branch} aria-label={lang === "en" ? `Google reviews: ${branch.nameEn ?? branch.brandName}` : `รีวิวจาก Google: ${branch.nameTh}`} role="group">
      {showBranch && (
        <header className={s.branchHead}>
          <span className={s.branchNo}>{branch.number}</span>
          <span>
            <span className={s.branchBrand}>{branch.brandName}</span>
            <span className={s.branchName}><T th={branch.nameTh} en={branch.nameEn ?? branch.nameTh} /></span>
          </span>
        </header>
      )}
      <div className={s.grid}>
        {data.reviews.map((r, i) => <ReviewCard key={`${r.author.name}-${r.publishTime ?? i}`} r={r} lang={lang} />)}
      </div>
      <footer className={s.foot}>
        <a className={s.all} href={data.placeUri ?? branch.mapsUrl} target="_blank" rel="noopener noreferrer">
          {lang === "en" ? "See all reviews on Google Maps" : "ดูรีวิวทั้งหมดบน Google Maps"} <span aria-hidden="true">→</span>
        </a>
        <span className={s.attribution} translate="no">Google Maps</span>
      </footer>
    </div>
  );
}

const Disclosure = ({ lang }: { lang: Lang }) => (
  <p className={s.note}>
    {lang === "en"
      ? "Five-star reviews from those Google shows for each branch (Google selects and orders them). Text unedited."
      : "คัดเฉพาะรีวิว 5 ดาว จากรีวิวที่ Google เลือกแสดงของแต่ละสาขา (Google เป็นผู้เลือกและเรียงลำดับ) ข้อความไม่ได้แก้ไข"}
  </p>
);

/** Home page: one section, a block per branch. Renders nothing unless at least one branch qualifies. */
export function HomeReviews() {
  const { lang } = useLang();
  const [ref, near] = useNearViewport<HTMLDivElement>();
  const st = useBranchReviews(branches.map((b) => b.id), lang, near);
  const ready = branches.filter((b) => st[b.id]?.data);
  return (
    <div ref={ref}>
      {ready.length > 0 && (
        <section className={`section section--ivory ${s.section}`} aria-labelledby="google-reviews-h">
          <div className="container">
            <header className="shead">
              <p className="label shead__label">Google Reviews</p>
              <h2 id="google-reviews-h"><T th="เสียงจากลูกค้าของเรา" en="From our customers" /></h2>
            </header>
            {ready.map((b) => <BranchBlock key={b.id} branch={b} data={st[b.id]!.data!} lang={lang} showBranch />)}
            <Disclosure lang={lang} />
          </div>
        </section>
      )}
    </div>
  );
}

/** Branch section (Locations page): that branch's reviews only. */
export function BranchReviews({ branchId }: { branchId: BranchId }) {
  const { lang } = useLang();
  const [ref, near] = useNearViewport<HTMLDivElement>();
  const st = useBranchReviews([branchId], lang, near);
  const branch = branches.find((b) => b.id === branchId)!;
  const data = st[branchId]?.data;
  return (
    <div ref={ref} className="container">
      {data && (
        <div className={s.inline}>
          <p className="label"><T th="รีวิวจาก Google" en="Google Reviews" /></p>
          <BranchBlock branch={branch} data={data} lang={lang} showBranch={false} />
          <Disclosure lang={lang} />
        </div>
      )}
    </div>
  );
}
