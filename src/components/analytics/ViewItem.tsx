"use client";

import { useEffect, useRef } from "react";
import { trackEvent } from "@/lib/analytics";

/** Sends GA4 view_item once per product page view. Only catalog fields; no visitor data. */
export default function ViewItem({ id, name, category, price }: { id: string; name: string; category?: string; price?: number }) {
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (sent.current === id) return; // React Strict Mode runs effects twice in development
    sent.current = id;
    const item = { item_id: id, item_name: name, ...(category ? { item_category: category } : {}), ...(price !== undefined ? { price } : {}) };
    trackEvent(
      "view_item",
      { currency: "THB", ...(price !== undefined ? { value: price } : {}), items: [item] },
      { afterPageView: true },
    );
  }, [id, name, category, price]);
  return null;
}
