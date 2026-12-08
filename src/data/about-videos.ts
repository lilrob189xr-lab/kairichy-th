/**
 * Additional videos for the About page (store story, services, RICHY GOLD branch).
 *
 * Empty on purpose: the owner has not supplied these clips yet. The About page shows the
 * "more videos" section only when BOTH of these are filled in with owner-approved content:
 * - `aboutVideoSection`: section label, heading and intro (owner-approved wording), and
 * - `aboutVideos`: at least one real clip (owner-approved web file and poster in /public).
 * Never add placeholder clips, sample text or made-up URLs here.
 */

export interface AboutVideo {
  /** Unique id, e.g. the file name without extension. */
  id: string;
  /** Group heading in the list (owner-approved), e.g. a category name. Clips are grouped in listed order. */
  category: string;
  /** Owner-approved title, shown in the list and used as the video's accessible name. */
  title: string;
  /** Measured from the file, e.g. "0:45 นาที". */
  durationLabel: string;
  /** Path under /public, e.g. "/videos/....mp4". */
  src: string;
  poster: { src: string; width: number; height: number };
}

export interface AboutVideoSection {
  label: string;
  heading: string;
  intro?: string;
}

export const aboutVideoSection: AboutVideoSection | null = null;

export const aboutVideos: AboutVideo[] = [];
