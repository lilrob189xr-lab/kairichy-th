"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import DiamondMark from "./DiamondMark";
import { useLang } from "@/components/i18n/LangProvider";

type Status = "loading" | "loaded" | "error";

interface Props {
  src: string;
  alt: string;
  sizes: string;
  style?: CSSProperties;
  priority?: boolean;
  mat?: boolean;
}

/** Product card photo with Quiet Luxury loading and error states.
 *  - While the photo is loading, a subtle ivory shimmer with a hairline gold frame fills the 4:5 frame
 *    (the frame keeps its aspect ratio, so nothing shifts when the photo appears).
 *  - If the photo fails to load, a refined placeholder (hairline diamond mark + short note) replaces it.
 *    It is deliberately not a photograph, so it can never be mistaken for the real product.
 *  The real product photo, its crop and its alt text are unchanged. */
export default function ProductCardImage({ src, alt, sizes, style, priority = false, mat = false }: Props) {
  const { lang } = useLang();
  const [status, setStatus] = useState<Status>("loading");
  const ref = useRef<HTMLImageElement>(null);

  // A photo can finish (from cache) or fail before React hydrates, so the load/error events may be missed.
  const sync = useCallback((img: HTMLImageElement | null) => {
    if (!img || !img.complete) return;
    setStatus(img.naturalWidth > 0 ? "loaded" : "error");
  }, []);
  useEffect(() => { sync(ref.current); }, [sync, src]);

  const unavailable = lang === "en" ? "Photo unavailable" : "ไม่สามารถแสดงภาพได้";

  return (
    <>
      {status === "loading" && <span className="pcard__loading" aria-hidden="true" />}
      {status === "error" ? (
        <span className="placeholder pcard__error" role="img" aria-label={alt + " (" + unavailable + ")"}>
          <DiamondMark size={36} />
          <span className="pcard__error-text" aria-hidden="true">{unavailable}</span>
        </span>
      ) : (
        <Image
          ref={ref}
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          style={style}
          priority={priority}
          data-mat={mat ? "1" : undefined}
          data-loaded={status === "loaded" ? "1" : "0"}
          onLoad={(e) => setStatus(e.currentTarget.naturalWidth > 0 ? "loaded" : "error")}
          onError={() => setStatus("error")}
        />
      )}
    </>
  );
}
