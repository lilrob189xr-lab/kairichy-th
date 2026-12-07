"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Click-to-play video for content pages (About). Owner-approved behaviour:
 * - Never starts by itself and downloads nothing until the visitor presses play.
 * - Pauses when scrolled off screen (< 20% visible) and does not resume by itself.
 * - Only one video plays at a time: starting one pauses every other StoryVideo on the page.
 * - No loop: at the end the poster returns with "play again".
 * Uses the same .owner-video styles as the home page player, so both look identical.
 */

export interface StoryVideoLabels {
  /** Accessible name of the video, e.g. its title. */
  video: string;
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  replay: string;
  error: string;
  openFile: string;
}

type Phase = "poster" | "playing" | "paused" | "ended" | "error";

/** Window event announcing which video started, so the others pause. */
const PLAY_EVENT = "kr-story-video-play";
const LEAVE_RATIO = 0.2;

function PlayIcon() {
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8.5 5.8v12.4L18.6 12z" fill="currentColor" /></svg>;
}
function PauseIcon() {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 5.5h3.2v13H7zM13.8 5.5H17v13h-3.2z" fill="currentColor" /></svg>;
}
function SoundOffIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" /><path d="m16 9.5 5 5M21 9.5l-5 5" />
    </svg>
  );
}
function SoundOnIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
    </svg>
  );
}

export default function StoryVideo({
  id, src, poster, labels, durationLabel,
}: {
  /** Unique on the page; used to pause the other videos. */
  id: string;
  src: string;
  poster: { src: string; width: number; height: number };
  labels: StoryVideoLabels;
  durationLabel?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pauseBtnRef = useRef<HTMLButtonElement>(null);
  const bigPlayRef = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<Phase>("poster");
  const [muted, setMuted] = useState(false);
  const focusControls = useRef(false);
  const refocusPlay = useRef(false);

  // Another video started: pause this one.
  useEffect(() => {
    const onOtherPlay = (e: Event) => {
      const v = videoRef.current;
      if (v && (e as CustomEvent<string>).detail !== id && !v.paused) v.pause();
    };
    window.addEventListener(PLAY_EVENT, onOtherPlay);
    return () => window.removeEventListener(PLAY_EVENT, onOtherPlay);
  }, [id]);

  // Scrolled off screen: pause (no automatic resume).
  useEffect(() => {
    const el = frameRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
        const v = videoRef.current;
        if (ratio < LEAVE_RATIO && v && !v.paused) v.pause();
      },
      { threshold: [0, LEAVE_RATIO, 0.5, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Keep keyboard focus on the controls when the poster button disappears, and back on it at the end.
  useEffect(() => {
    if (focusControls.current && (phase === "playing" || phase === "paused")) {
      focusControls.current = false;
      pauseBtnRef.current?.focus();
    }
    if (refocusPlay.current && phase === "ended") {
      refocusPlay.current = false;
      bigPlayRef.current?.focus();
    }
  }, [phase]);

  const play = () => {
    const v = videoRef.current;
    if (!v) return;
    if (phase === "poster" || phase === "ended" || phase === "error") {
      // Started by the visitor from the poster: with sound, from the start after the end.
      if (phase === "ended") v.currentTime = 0;
      v.muted = false;
      focusControls.current = true;
      if (phase === "error") v.load();
    }
    v.play().catch(() => { /* blocked or failed: the pause/error events keep the state right */ });
  };

  const pause = () => videoRef.current?.pause();

  const toggleSound = () => {
    const v = videoRef.current;
    if (v) v.muted = !v.muted; // continues from the current position
  };

  const showPoster = phase === "poster" || phase === "ended" || phase === "error";
  const running = phase === "playing";

  return (
    <figure className="owner-video">
      <div ref={frameRef} className={`owner-video__frame${showPoster ? " is-poster" : ""}`}>
        <video
          ref={videoRef}
          className="owner-video__video"
          src={src}
          preload="none"
          playsInline
          aria-label={labels.video}
          onPlay={() => window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: id }))}
          onPlaying={() => setPhase("playing")}
          onPause={(e) => {
            // Not after the end or a load error (both fire "pause" too): those keep their own state.
            if (e.currentTarget.ended || e.currentTarget.error) return;
            setPhase((p) => (p === "poster" || p === "error" ? p : "paused"));
          }}
          onEnded={() => {
            refocusPlay.current = !!frameRef.current?.contains(document.activeElement);
            setPhase("ended");
          }}
          onError={() => setPhase("error")}
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
        >
          <a href={src}>{labels.openFile}</a>
        </video>

        {showPoster && (
          <div className="owner-video__poster">
            <Image src={poster.src} alt="" width={poster.width} height={poster.height} sizes="(min-width: 1024px) 340px, min(68vw, 280px)" />
            {phase === "error" ? (
              <p className="owner-video__error" role="status">
                {labels.error} <a href={src}>{labels.openFile}</a>
              </p>
            ) : (
              <button ref={bigPlayRef} type="button" className="owner-video__big-play" onClick={play} aria-label={phase === "ended" ? labels.replay : labels.play}>
                <PlayIcon />
              </button>
            )}
          </div>
        )}

        {!showPoster && (
          <div className="owner-video__controls">
            <button ref={pauseBtnRef} type="button" className="owner-video__btn" onClick={running ? pause : play} aria-label={running ? labels.pause : labels.play}>
              {running ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button type="button" className={`owner-video__btn owner-video__btn--sound${muted ? " is-muted" : ""}`} onClick={toggleSound} aria-label={muted ? labels.unmute : labels.mute}>
              {muted ? <SoundOffIcon /> : <SoundOnIcon />}
              {muted && <span className="owner-video__btn-text" aria-hidden="true">{labels.unmute}</span>}
            </button>
          </div>
        )}
      </div>
      {durationLabel && <figcaption className="owner-video__cap">{durationLabel}</figcaption>}
    </figure>
  );
}
