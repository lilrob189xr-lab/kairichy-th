"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Owner introduction video (vertical 9:16, self-hosted). Owner-approved behaviour:
 * - Muted autoplay only when the video is on screen (>= 50% visible); nothing is downloaded before that.
 * - Pauses when scrolled off screen (< 20% visible). Never loops: at the end the poster returns with "play again".
 * - Unmute continues from the current position (no restart).
 * - Once the visitor pauses, unmutes, presses play or watches to the end, it never starts by itself again
 *   (remembered for this browser tab, so leaving and coming back to the page does not restart it either).
 * - No autoplay with Reduce Motion, Save-Data or a slow connection, or when the browser blocks it
 *   (e.g. iPhone Low Power Mode): the poster and the play button are shown instead.
 */

export interface OwnerVideoLabels {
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

const AUTOPLAY_OFF_KEY = "kr-owner-video-autoplay";
const ENTER_RATIO = 0.5;
const LEAVE_RATIO = 0.2;

type NetworkInfo = { saveData?: boolean; effectiveType?: string };

/** Visitor settings that rule out autoplay. Checked in the browser only. */
function visitorAllowsAutoplay(): boolean {
  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
    const c = (navigator as Navigator & { connection?: NetworkInfo }).connection;
    if (c?.saveData) return false;
    if (c?.effectiveType && ["slow-2g", "2g", "3g"].includes(c.effectiveType)) return false;
    if (sessionStorage.getItem(AUTOPLAY_OFF_KEY) === "off") return false;
  } catch {
    return false;
  }
  return true;
}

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

export default function OwnerVideo({
  src, poster, labels, durationLabel,
}: {
  src: string;
  poster: { src: string; width: number; height: number };
  labels: OwnerVideoLabels;
  durationLabel?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pauseBtnRef = useRef<HTMLButtonElement>(null);
  const bigPlayRef = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<Phase>("poster");
  const [muted, setMuted] = useState(true);
  /** True once autoplay must never happen again (visitor took control, video ended, or settings rule it out). */
  const autoplayOff = useRef(true);
  /** Paused because it scrolled off screen (not by the visitor): may resume muted when it comes back. */
  const pausedByScroll = useRef(false);
  const inView = useRef(false);
  const focusControls = useRef(false);
  const refocusPlay = useRef(false);

  const turnAutoplayOff = useCallback(() => {
    autoplayOff.current = true;
    try { sessionStorage.setItem(AUTOPLAY_OFF_KEY, "off"); } catch {}
  }, []);

  const tryAutoplay = useCallback(() => {
    const v = videoRef.current;
    if (!v || autoplayOff.current) return;
    const resumable = phase === "poster" || (phase === "paused" && pausedByScroll.current);
    if (!resumable) return;
    v.muted = true; // iOS allows inline autoplay only while muted
    pausedByScroll.current = false;
    v.play().catch(() => { /* blocked by the browser: the poster and play button stay */ });
  }, [phase]);

  // Decide once, in the browser, whether this visitor gets autoplay.
  useEffect(() => {
    autoplayOff.current = !visitorAllowsAutoplay();
  }, []);

  // Start when on screen, pause when off screen.
  useEffect(() => {
    const el = frameRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
        const v = videoRef.current;
        if (!inView.current && ratio >= ENTER_RATIO) {
          inView.current = true;
          tryAutoplay();
        } else if (inView.current && ratio < LEAVE_RATIO) {
          inView.current = false;
          if (v && !v.paused) {
            // With sound on, leaving the screen ends autoplay for good (owner rule 3.2).
            if (!v.muted) turnAutoplayOff();
            pausedByScroll.current = true;
            v.pause();
          }
        }
      },
      { threshold: [0, LEAVE_RATIO, ENTER_RATIO, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [tryAutoplay, turnAutoplayOff]);

  // After the visitor starts playback from the poster, keep keyboard focus on the controls.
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
    turnAutoplayOff();
    pausedByScroll.current = false;
    if (phase === "poster" || phase === "ended" || phase === "error") {
      // Started by the visitor: with sound, from the start after the end.
      if (phase === "ended") v.currentTime = 0;
      v.muted = false;
      focusControls.current = true;
      if (phase === "error") v.load();
    }
    v.play().catch(() => { /* blocked or failed: the pause/error events keep the state right */ });
  };

  const pause = () => {
    const v = videoRef.current;
    if (!v) return;
    turnAutoplayOff(); // owner rule 3.1: a visitor's pause is remembered
    pausedByScroll.current = false;
    v.pause();
  };

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    turnAutoplayOff();
    v.muted = !v.muted; // continues from the current position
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
          muted
          playsInline
          aria-label={labels.video}
          onPlaying={() => setPhase("playing")}
          onPause={(e) => {
            // Not after the end or a load error (both fire "pause" too): those keep their own state.
            if (e.currentTarget.ended || e.currentTarget.error) return;
            setPhase((p) => (p === "poster" || p === "error" ? p : "paused"));
          }}
          onEnded={() => {
            turnAutoplayOff();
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
