import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import WeBuyPage from "@/components/pages/WeBuyPage";

// Rebuilt Nov 30 2026. Buying categories (01-03) are the owner-approved texts in src/data/services.ts, rendered verbatim;
// steps and FAQ come from src/data/webuy.ts; the hero line is the existing Home WE BUY copy.
// Absolute: the title already ends with the brand, so the layout's "%s | KAI RICHY" template must not add it again.
// Primary page for "รับซื้อทอง ภูเก็ต" (the keyword leads the title). /richy-gold targets gold melting at Naka instead.
const pageTitle = { absolute: "รับซื้อทอง ภูเก็ต | รับซื้อนาฬิกา Rolex เพชร เทิร์น | KAI RICHY" };
const pageDescription =
  "รับซื้อทอง ภูเก็ต และรับเทิร์นทองคำ เพชร แหวนเพชร ทองเค ทองอิตาลี นาฬิกา Rolex Patek เหรียญเก่า และเครื่องประดับในภูเก็ต ให้ราคาตามสมาคม มีบริการ X-Ray ตรวจสอบ สอบถาม LINE หรือโทรสาขา";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/we-buy", pageSocial("/we-buy", { title: pageTitle, description: pageDescription })),
};

export default function Page() {
  return <WeBuyPage lang="th" />;
}
