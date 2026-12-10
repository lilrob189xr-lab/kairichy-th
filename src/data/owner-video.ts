/**
 * Owner introduction video (home page, Our Story section). Owner-approved facts only.
 *
 * - File: web copy made from the owner's 1080p master (720x1280, 30 fps, H.264 + AAC).
 *   v2 (owner-approved 2026-12-08, option B): re-encoded for mobile, 19.8 MB -> 7.2 MB (H.264 CRF 28, AAC 96 kbps,
 *   faststart), same size, length, picture and sound. SSIM 0.981 against v1. The v1 file was removed.
 *   Picture, sound, on-screen text and editing are the owner's original; nothing was cut or retouched.
 * - Poster: owner-approved still (0:42.2) with the approved KAI RICHY typography (layout A).
 * - Speaker wording is fixed by the owner: "คุณไก่ — ผู้ก่อตั้ง KAI RICHY".
 * - The opening on-screen title says RICHY GOLD (owner decision C: kept, because Khun Kai says it aloud).
 * - No subtitles yet: a Thai track is added only after the owner approves a transcript.
 */
export const ownerVideo = {
  src: "/videos/kai-richy-owner-intro-v2.mp4",
  poster: { src: "/images/video/kai-richy-owner-intro-poster.jpg", width: 941, height: 1672 },
  /** Measured from the file: 66.8 s. */
  durationIso: "PT1M7S",
  durationLabel: { th: "1:07 นาที", en: "1:07" },
  /**
   * First public release date, confirmed by the owner (2026-12-08). Full ISO 8601 with the Thailand time zone:
   * Google requires a time zone on VideoObject.uploadDate ("missing a timezone" otherwise).
   */
  uploadDate: "2026-12-08T00:00:00+07:00",
  title: {
    th: "รู้จัก KAI RICHY ผ่านเรื่องราวของผู้ก่อตั้ง",
    en: "Meet KAI RICHY through its founder's story",
  },
  speaker: {
    th: "คุณไก่ — ผู้ก่อตั้ง KAI RICHY",
    en: "Khun Kai — Founder of KAI RICHY",
  },
  /** Owner-approved draft (Google VideoObject description). */
  description:
    "คุณไก่ ผู้ก่อตั้ง KAI RICHY เล่าเรื่องราวของ KAI RICHY และสองสาขาในภูเก็ต: KAI RICHY เซ็นทรัล ภูเก็ต ฟลอเรสต้า และ RICHY GOLD นาคา",
} as const;
