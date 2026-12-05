import type { Metadata } from "next";
import LocationsPage from "@/components/pages/LocationsPage";
import { localeAlternates } from "@/lib/i18n-routes";

export const metadata: Metadata = {
  title: "สาขาในภูเก็ต",
  description: "สองสาขาในภูเก็ต: KAI RICHY เซ็นทรัล ภูเก็ต ฟลอเรสต้า และริชชี่โกลด์หลอมทอง ตลาดท้ายรถนาคา ที่อยู่ เวลาเปิดทำการ และเบอร์โทรศัพท์",
  alternates: localeAlternates("/locations", "th"),
};

export default function Page() {
  return <LocationsPage lang="th" />;
}
