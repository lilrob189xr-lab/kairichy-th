import type { ServiceCategory } from "@/data/services";
import { T } from "@/components/i18n/LangProvider";
import { ukSpelling } from "@/lib/uk";

/** One owner-approved services category (same markup as the Services page). Used by the WE BUY page. */
/** `enOverride`: page-specific English heading/intro (English pages only; the Thai text is unaffected). */
export default function ServiceCategorySection({ c, dark, enOverride }: { c: ServiceCategory; dark: boolean; enOverride?: { title: string; intro?: string } }) {
  return (
    <section id={c.id} className={`section svcx ${dark ? "section--white svcx--dark" : "section--ivory svcx--light"}`} aria-labelledby={`${c.id}-h`}>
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
              <ul className={g.variant === "brands" ? "svcx__brands" : "svcx__list"}>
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
        </div>
      </div>
    </section>
  );
}
