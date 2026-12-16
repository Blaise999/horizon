"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowLeft, X } from "lucide-react";

import Brand from "@/components/EditorialWordmark";
import media from "./landing-media.json";
import { login, enrollment } from "./horizon-content";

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

const poster = (src: string) => src.replace(/\.mp4$/, ".webp");

function Intro({ finish }: { finish: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = modal.current!;
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      location.hash ||
      scrollY > 0
    ) {
      const id = requestAnimationFrame(finish);
      return () => cancelAnimationFrame(id);
    }
    dialog.showModal();
    // Count the 2.1s from the first video frame, so slow phones still see it.
    // The fallback keeps a blocked or stalled video from holding the page.
    const video = dialog.querySelector("video")!;
    let timer = setTimeout(finish, 3500);
    const start = () => {
      clearTimeout(timer);
      dialog.classList.add("isPlaying");
      timer = setTimeout(finish, 2100);
    };
    video.addEventListener("playing", start, { once: true });
    if (!video.paused && video.readyState > 2) start();
    return () => {
      clearTimeout(timer);
      video.removeEventListener("playing", start);
      dialog.close();
    };
  }, [finish]);
  return (
    <dialog
      className="hzOpening"
      aria-label="Welcome to Horizon"
      ref={modal}
      onCancel={finish}
    >
      <video autoPlay muted playsInline preload="auto" aria-hidden="true">
        <source
          media="(max-width:760px) and (prefers-reduced-motion:no-preference)"
          src={media.mobile.intro}
        />
        <source
          media="(min-width:761px) and (prefers-reduced-motion:no-preference)"
          src={media.desktop.intro}
        />
      </video>
      <div className="hzMark" inert>
        <Brand />
        <strong>Financial clarity.</strong>
      </div>
      <button onClick={finish}>
        Skip intro <X size={16} />
      </button>
    </dialog>
  );
}

function useVisible() {
  const ref = useRef<HTMLElement>(null);
  const [visible, set] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => set(entry.isIntersecting),
      { rootMargin: "180px" },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return { ref, visible };
}

function Frame({ src, run }: { src: string; run: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current!;
    if (run)
      video.play().catch(() => {
        /* Keep the poster when autoplay is blocked. */
      });
    else video.pause();
  }, [run, src]);
  return (
    <video
      ref={ref}
      muted
      playsInline
      loop
      preload="none"
      aria-hidden="true"
      poster={poster(src)}
      src={src}
    />
  );
}

export function AccountClip({ saving }: { saving: boolean }) {
  const mobile = usePreference("(max-width:760px)");
  const reduced = usePreference("(prefers-reduced-motion: reduce)");
  const { ref, visible } = useVisible();
  const src =
    "/horizon-home/campaign/" +
    (saving ? "deposit" : "everyday") +
    (mobile ? "-phone" : "") +
    ".mp4";
  return (
    <figure ref={ref} className="shot hzAccountFilm">
      {mobile !== null && (
        <Frame key={src} src={src} run={visible && reduced === false} />
      )}
      <figcaption key={String(saving)}>
        {saving ? "Moving fund" : "Weekly spending"}
        <b>{saving ? "$1,200 of $2,000" : "$240 of $600"}</b>
        <span style={{ width: saving ? "60%" : "40%" }} />
      </figcaption>
    </figure>
  );
}

function Scene({
  story,
  mobile,
  reduced,
}: {
  story: boolean;
  mobile: boolean;
  reduced: boolean;
}) {
  const sources = mobile ? media.mobile : media.desktop;
  const images = story ? sources.stories : [sources.hero];
  const [index, setIndex] = useState(0);
  const { ref: section, visible } = useVisible();
  const run = visible && !reduced;
  const src = images[index % images.length];
  useEffect(() => {
    if (!story || !run) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % images.length), 5200);
    return () => clearTimeout(id);
  }, [story, run, images.length, index]);
  return (
    <section
      ref={section}
      className={
        "hzFilm " + (story ? "hzTrip" : "hzLead") + (run ? " isMoving" : "")
      }
      aria-label={story ? "Savings inspiration" : "Horizon"}
    >
      <div className="hzFrame">
        {visible && <Frame key={src} src={src} run={run} />}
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
            <h2>A longer view.</h2>
            <p>Choose a savings goal and see how soon you could get there.</p>
            <a className="pill" href="#savings">
              Plan a goal <ArrowRight size={18} />
            </a>
          </>
        ) : (
          <>
            <h1>
              See the bigger
              <br />
              picture.
            </h1>
            <p>
              Explore account management, payment workflows and financial insights in a clearly labeled demonstration workspace.
            </p>
            <div className="heroActions">
              <a className="pill" href={enrollment}>
                Create account <ArrowRight size={18} />
              </a>
              <a className="ghost" href={login}>
                Log in
              </a>
            </div>
          </>
        )}
      </div>
      {story && (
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
        </div>
      )}
    </section>
  );
}

export function LandingMotion({ story = false }: { story?: boolean }) {
  const mobile = usePreference("(max-width:760px)");
  const reduced = usePreference("(prefers-reduced-motion: reduce)");
  const [done, setDone] = useState(story);
  const finish = useCallback(() => setDone(true), []);
  return (
    <>
      {!done && <Intro finish={finish} />}
      <Scene story={story} mobile={!!mobile} reduced={!done || reduced !== false} />
    </>
  );
}

export function Paycheck() {
  const [amount, setAmount] = useState(2400);
  const [rate, setRate] = useState(20);
  const { ref, visible } = useVisible();
  const split = [50, 50 - rate, rate];
  const dollars = (percent: number) =>
    "$" + ((amount * percent) / 100).toLocaleString("en-US");
  return (
    <section
      ref={ref}
      className={"scene hzSplit" + (visible ? " revealed" : "")}
      id="paycheck"
    >
      <div>
        <small>Paycheck planner</small>
        <h2>
          Capital allocation.
          <br />
          Three priorities.
        </h2>
        <p>
          Set aside half for essentials. Move the savings slider to see how much
          stays available for everyday spending.
        </p>
        <label>
          Take-home pay <b>{dollars(100)}</b>
          <input
            aria-label="Take-home pay"
            type="range"
            min="500"
            max="10000"
            step="100"
            value={amount}
            onChange={(e) => setAmount(+e.target.value)}
          />
        </label>
        <label>
          Savings <b>{rate}%</b>
          <input
            aria-label="Savings percentage"
            type="range"
            min="5"
            max="45"
            step="1"
            value={rate}
            onChange={(e) => setRate(+e.target.value)}
          />
        </label>
      </div>
      <div className="hzBreakdown">
        <div className="hzWheel">
          <svg viewBox="0 0 300 300" aria-hidden="true">
            {split.map((v, i) => (
              <circle
                key={i}
                cx="150"
                cy="150"
                r="114"
                pathLength="100"
                stroke="currentColor"
                strokeWidth="44"
                fill="none"
                strokeDasharray={`${v - 1} 100`}
                strokeDashoffset={i === 0 ? 0 : i === 1 ? -50 : rate - 100}
              />
            ))}
          </svg>
          <div>
            To savings<strong>{dollars(rate)}</strong>
          </div>
        </div>
        <dl>
          {["Essentials", "Spending", "Savings"].map((name, i) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{dollars(split[i])}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
