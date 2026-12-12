import type { ReactNode } from "react";
import type { ServiceCategory } from "@/data/services";
import { T } from "@/components/i18n/LangProvider";
import { ukSpelling } from "@/lib/uk";

/** One owner-approved services category (same markup as the Services page). Used by the WE BUY page. */
/** `enOverride`: page-specific English heading/intro (English pages only; the Thai text is unaffected). */
/** Optional layout hooks (WE BUY only; without them the markup is unchanged):
 *  `twoCol`: lists whose items are all at most `maxChars` long in that language get the extra class `lux-ed-2col`;
 *  `more`: an element appended at the end of the body column. */
export default function ServiceCategorySection({ c, dark, enOverride, twoCol, more }: {
  c: ServiceCategory; dark: boolean; enOverride?: { title: string; intro?: string };
  twoCol?: { lang: "th" | "en"; maxChars: number }; more?: ReactNode;
}) {
  return (
    <section id={c.id} className={`section svcx ${dark ? "section--dark svcx--dark" : "section--ivory svcx--light"}`} aria-labelledby={`${c.id}-h`}>
      <div className="container svcx__grid">
        <header className="svcx__head">
          <span className="svcx__no en" aria-hidden="true">{c.no}</span>
          <p className="svcx__eyebrow en"><T th={c.labelEn} en={ukSpelling(c.labelEn)} /></p>
          <h2 id={`${c.id}-h`} className="svcx__title"><T th={c.title.th} en={enOverride?.title ?? c.title.en} /></h2>
          <span className="eyebrow-rule" />
          <p className="svcx__intro"><T th={c.intro.th} en={enOverride?.intro ?? c.intro.en} /></p>
        </header>
        <div className="svcx__body">
          {c.groups.map((g, gi) => (
            <div key={gi} className="svcx__group">
              {g.title && <h3 className="svcx__gtitle"><T th={g.title.th} en={g.title.en} /></h3>}
              <ul className={g.variant === "brands" ? "svcx__brands" : twoCol && g.items.every((it) => it[twoCol.lang].length <= twoCol.maxChars) ? "svcx__list lux-ed-2col" : "svcx__list"}>
                {g.items.map((it, ii) => (
                  <li key={ii}>{g.variant === "brands" ? <span className="en">{it.th}</span> : <T th={it.th} en={it.en} />}</li>
                ))}
              </ul>
            </div>
          ))}
          {c.callout && (
            <aside className="svcx__callout">
              <h3 className="svcx__gtitle"><T th={c.callout.title.th} en={c.callout.title.en} /></h3>
              <p><T th={c.callout.body.th} en={c.callout.body.en} /></p>
            </aside>
          )}
          {more}
        </div>
      </div>
    </section>
  );
}
