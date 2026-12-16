"use client";

import Link from "@/components/i18n/LocalLink";
import type { Branch } from "@/data/branches";
import { photosOf, type Photo as PhotoData } from "@/data/photos";
import OpenStatus from "@/components/i18n/OpenStatus";
import Photo from "@/components/ui/Photo";
import { T, useLang } from "@/components/i18n/LangProvider";
import Icon from "@/components/ui/Icon";

/** `nativeRatio` (home page): the photo keeps its own proportions instead of the 4:3 crop. Default output is unchanged. */
export default function BranchCard({ branch, cover, detailLink = true, nativeRatio = false }: { branch: Branch; cover?: PhotoData; detailLink?: boolean; nativeRatio?: boolean }) {
  const { lang } = useLang();
  const photo = cover ?? photosOf(branch.id)[0];
  return (
    <article className="bcard">
      <div className="bcard__media">
        {photo ? (
          <Photo photo={photo} ratio={nativeRatio ? `${photo.width} / ${photo.height}` : "4 / 3"} sizes="(min-width:1024px) 45vw, 100vw" />
        ) : (
          <div className="photo__frame placeholder placeholder--green" style={{ aspectRatio: "4 / 3" }} />
        )}
      </div>
      <div className="bcard__body">
        <p className="label gold"><T th={`สาขา ${branch.number}`} en={`Branch ${branch.number}`} /></p>
        <h3>{branch.brandName}</h3>
        {/* Thai: the name on the branch's Google Business Profile first, as on /locations, so the page and the listing read alike. */}
        <p className="bcard__name">{lang === "th" && branch.gbpName && <>{branch.gbpName}<br /></>}<T th={branch.nameTh} en={branch.nameEn ?? branch.nameTh} /></p>
        <dl className="facts">
          <dt><T th="ที่อยู่" en="Address" /></dt><dd><T th={branch.address} en={branch.addressEn ?? branch.address} /></dd>
          <dt><T th="เวลาเปิดทำการ" en="Opening hours" /></dt><dd><T th={branch.hours} en={branch.hoursEn} /><OpenStatus openMin={branch.openMin} closeMin={branch.closeMin} /></dd>
          <dt><T th="โทรศัพท์" en="Telephone" /></dt><dd><a href={branch.phoneHref}>{branch.phoneDisplay}</a></dd>
        </dl>
        <div className="inquiry">
          <a className="btn btn--primary" href={branch.phoneHref} aria-label={lang === "en" ? `Call ${branch.phoneDisplay}` : `โทร ${branch.phoneDisplay}`}><Icon name="phone" size={16} /><T th="โทรหาสาขา" en="Call" /></a>
          <a className="btn btn--secondary" href={branch.mapsUrl} target="_blank" rel="noopener noreferrer"><T th="นำทาง" en="Directions" /></a>
          {/* Reviews live on the branch's own Google Business Profile; the site never copies ratings or review text. */}
          <a className="link-gold" href={branch.mapsUrl} target="_blank" rel="noopener noreferrer"><T th="อ่านรีวิวลูกค้าบน Google" en="Customer reviews on Google" /></a>
          {detailLink && <Link className="link-gold bcard__more" href={`/locations#${branch.id}`}><T th="ข้อมูลสาขา" en="Branch Details" /></Link>}
        </div>
      </div>
    </article>
  );
}
