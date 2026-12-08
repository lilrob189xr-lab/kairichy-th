"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import StoryVideo, { type StoryVideoLabels } from "@/components/brand/StoryVideo";
import type { AboutVideo } from "@/data/about-videos";

/**
 * "More videos" on the About page: one stage player and a list of clips grouped by category.
 * Choosing a clip loads it on the stage (the visitor then presses play), so only one clip can play.
 * Not rendered until the owner supplies real clips and approves the wording (src/data/about-videos.ts).
 */
export default function VideoGallery({
  videos, labels, listLabel,
}: {
  videos: AboutVideo[];
  /** Control labels; `video` is replaced by each clip's title. */
  labels: Omit<StoryVideoLabels, "video">;
  /** Accessible name of the clip list. */
  listLabel: string;
}) {
  const [current, setCurrent] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const active = videos[current];
  if (!active) return null;

  const groups: { category: string; items: { video: AboutVideo; index: number }[] }[] = [];
  videos.forEach((video, index) => {
    const g = groups.find((x) => x.category === video.category);
    if (g) g.items.push({ video, index });
    else groups.push({ category: video.category, items: [{ video, index }] });
  });

  const choose = (index: number) => {
    setCurrent(index);
    // On a phone the list sits below the player: bring the player into view.
    const stage = stageRef.current;
    if (stage && stage.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      stage.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  };

  return (
    <div className="vgal">
      <div ref={stageRef} className="vgal__stage">
        <StoryVideo
          key={active.id}
          id={`about-${active.id}`}
          src={active.src}
          poster={active.poster}
          durationLabel={active.durationLabel}
          labels={{ ...labels, video: active.title }}
        />
      </div>
      <div className="vgal__list" role="group" aria-label={listLabel}>
        {groups.map((g) => (
          <div key={g.category} className="vgal__group">
            <h3 className="vgal__cat">{g.category}</h3>
            <ul>
              {g.items.map(({ video, index }) => (
                <li key={video.id}>
                  <button type="button" className={`vgal__item${index === current ? " is-active" : ""}`} aria-pressed={index === current} onClick={() => choose(index)}>
                    <span className="vgal__thumb" aria-hidden="true"><Image src={video.poster.src} alt="" width={video.poster.width} height={video.poster.height} sizes="64px" /></span>
                    <span className="vgal__text">
                      <span className="vgal__title">{video.title}</span>
                      <span className="vgal__dur">{video.durationLabel}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
