"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowLeft, Pause, Play, X } from "lucide-react";
import Image from "next/image";
import Brand from "@/components/EditorialWordmark";
import media from "./landing-media.json";

function usePreference(query: string) {
  const [value, set] = useState<boolean | null>(null);
  useEffect(() => {
    const m = matchMedia(query);
    const sync = () => set(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, [query]);
  return value;
}

function Intro({ src, finish }: { src: string; finish: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    const next = () => setStage(stage + 1);
    const timer = setTimeout(
      stage === 3 ? finish : next,
      [30000, 1250, 1350, 460][stage],
    );
    const video = film.current;
    if (stage === 0 && video)
      video.play().catch((e) => {
        if (e.name !== "AbortError") next();
      });
    return () => clearTimeout(timer);
  }, [stage, finish, src]);
  return (
    <dialog
      aria-label="Welcome to Horizon"
      ref={modal}
      className={"hzOpening phase" + stage}
      onCancel={finish}
    >
      {stage === 0 ? (
        <video
          ref={film}
          src={src}
          muted
          playsInline
          onEnded={() => setStage(1)}
          onError={() => setStage(1)}
          aria-hidden="true"
        />
      ) : stage === 1 ? (
        <div className="hzMark" inert>
          <Brand />
        </div>
      ) : (
        <strong>Money in motion.</strong>
      )}
      <button onClick={finish}>
        Skip intro <X size={16} />
      </button>
    </dialog>
  );
}

function isVideo(url: string) {
  return /\.(mp4|webm)$/i.test(url);
}
function Frame({
  src,
  run,
  failed,
}: {
  src: string;
  run: boolean;
  failed: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (run)
      v.play().catch((e) => {
        if (e.name !== "AbortError") failed();
      });
    else v.pause();
  }, [run, src, failed]);
  return isVideo(src) ? (
    <video
      ref={ref}
      src={src}
      muted
      playsInline
      loop
      preload="metadata"
      onError={failed}
      aria-hidden="true"
    />
  ) : (
    <Image unoptimized fill src={src} alt="" onError={failed} />
  );
}

function Scene({
  story = false,
  mobile,
  active,
  reduced,
}: {
  story?: boolean;
  mobile: boolean;
  active: boolean;
  reduced: boolean;
}) {
  const sources = mobile ? media.mobile : media.desktop;
  const images = story ? sources.stories : [sources.hero];
  const [index, setIndex] = useState(0);
  const [paused, pause] = useState(reduced);
  const [visible, show] = useState(false);
  const [broken, fail] = useState("");
  const section = useRef<HTMLElement>(null);
  const src = images[index % images.length];

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      show(entry.isIntersecting),
    );
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);
  const run = active && visible && !paused;
  const fallback = story
    ? mobile
      ? "sky"
      : "lake"
    : mobile
      ? "street"
      : "bridge";
  return (
    <section
      ref={section}
      className={
        "hzFilm " + (story ? "hzTrip" : "hzLead") + (run ? " isMoving" : "")
      }
      aria-label={story ? "Savings inspiration" : "Horizon"}
    >
      <div className="hzFrame">
        {active && (!story || visible) && (
          <Frame
            key={src}
            src={
              broken === src
                ? "/horizon-home/campaign/" + fallback + ".webp"
                : src
            }
            run={run}
            failed={() => fail(src)}
          />
        )}
      </div>
      {!story && (
        <svg className="hzArc" viewBox="0 0 600 360" aria-hidden="true">
          <defs>
            <linearGradient id="hzLight">
              <stop stopColor="#75cfff" stopOpacity="0" />
              <stop offset=".52" stopColor="white" />
              <stop offset="1" stopColor="#91eaff" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              pathLength="1"
              d={`M20 306 A280 ${280 - i * 6} 0 0 1 580 306`}
              stroke="url(#hzLight)"
              fill="none"
              opacity={1 - i * 0.15}
              style={{ animationDelay: i * 0.09 + "s" }}
            />
          ))}
          <path
            d="M0 306H600M58 322H542"
            stroke="url(#hzLight)"
            pathLength="1"
          />
        </svg>
      )}
      <div className="hzCaption">
        {story ? (
          <>
            <h2>What’s next?</h2>
            <p>Choose a savings goal and see how soon you could get there.</p>
            <a className="pill" href="#savings">
              Plan a goal <ArrowRight size={18} />
            </a>
          </>
        ) : (
          <>
            <h1>
              Money in
              <br />
              motion.
            </h1>
            <p>
              Compare accounts, try a virtual card and plan for your next big
              purchase.
            </p>
            <a className="pill" href="#checking">
              Compare accounts <ArrowRight size={18} />
            </a>
          </>
        )}
      </div>
      <div className="hzControls">
        {images.length > 1 && (
          <>
            <button
              aria-label="Previous scene"
              onClick={() =>
                setIndex((index + images.length - 1) % images.length)
              }
            >
              <ArrowLeft size={18} />
            </button>
            <span aria-live="polite">
              {(index % images.length) + 1} / {images.length}
            </span>
            <button
              aria-label="Next scene"
              onClick={() => setIndex((index + 1) % images.length)}
            >
              <ArrowRight size={18} />
            </button>
          </>
        )}
        <button
          aria-label={paused ? "Play motion" : "Pause motion"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play size={18} /> : <Pause size={18} />}
        </button>
      </div>
    </section>
  );
}

export function LandingMotion({ story = false }: { story?: boolean }) {
  const mobile = usePreference("(max-width:760px)");
  const reduced = usePreference("(prefers-reduced-motion: reduce)");
  const [done, setDone] = useState(story);
  useEffect(() => {
    if (reduced || location.hash || window.scrollY > 0) {
      const frame = requestAnimationFrame(() => setDone(true));
      return () => cancelAnimationFrame(frame);
    }
  }, [reduced]);
  const ready = mobile !== null && reduced !== null;
  return (
    <>
      {ready && !done && !reduced && (
        <Intro
          src={(mobile ? media.mobile : media.desktop).intro}
          finish={() => setDone(true)}
        />
      )}
      <Scene
        key={String(reduced)}
        story={story}
        mobile={!!mobile}
        active={ready && (done || reduced === true)}
        reduced={reduced !== false}
      />
    </>
  );
}
