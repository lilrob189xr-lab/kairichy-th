import type { Metadata } from "next";
import WeBuyPage from "@/components/pages/WeBuyPage";
import { localeAlternates } from "@/lib/i18n-routes";

export const metadata: Metadata = {
  title: "รับซื้อทอง เพชร ภูเก็ต | รับซื้อนาฬิกา Rolex | KAI RICHY",
  description:
    "รับซื้อทองคำ เพชร ทองเค ทองอิตาลี นาฬิกา Rolex Patek และเครื่องประดับในภูเก็ต ให้ราคาตามสมาคม มีบริการ X-Ray ตรวจสอบ สอบถาม LINE หรือโทรสาขา",
  alternates: localeAlternates("/we-buy", "th"),
};

export default function Page() {
  return <WeBuyPage lang="th" />;
}
