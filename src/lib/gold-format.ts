/**
 * Display of the gold announcement time. The source API sends Thai text: date "09/12/2569" (Buddhist era, dd/mm/yyyy)
 * and time "เวลา 12:49 น. (ครั้งที่ 27)". Thai pages show it exactly as received; English pages show a readable
 * English form. If the text does not match the expected shape, the original text is shown (never a guessed date).
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatGoldStamp(updateDate: string, updateTime: string, lang: "th" | "en"): string {
  const raw = `${updateDate} ${updateTime}`;
  if (lang !== "en") return raw;
  const d = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(updateDate.trim());
  const t = /(\d{1,2}):(\d{2})/.exec(updateTime);
  if (!d || !t) return raw;
  const day = Number(d[1]);
  const month = Number(d[2]);
  const year = Number(d[3]) - 543; // Buddhist era to Gregorian
  if (day < 1 || day > 31 || month < 1 || month > 12 || year < 1900 || year > 2200) return raw;
  const n = /ครั้งที่\s*(\d+)/.exec(updateTime);
  return `${day} ${MONTHS[month - 1]} ${year}, ${t[1].padStart(2, "0")}:${t[2]} (Thailand time)${n ? `, announcement no. ${n[1]}` : ""}`;
}
