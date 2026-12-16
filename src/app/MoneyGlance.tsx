"use client";
import { useEffect, useRef } from "react";

export function MoneyGlance() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Download and play only while the clip is near the screen.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    observer.observe(v);
    return () => observer.disconnect();
  }, []);
  return (
    <section className="scene hzGlance" id="glance">
      <div className="hzGlanceHead">
        <h2>Your money at a glance</h2>
        <p>The figures below are examples.</p>
      </div>
      <article>
        <h3>Spending this week</h3>
        <div className="hzBars" role="img" aria-label="Example daily spending, highest on Friday">
          {[35, 52, 28, 64, 100, 76, 44].map((h, i) => (
            <i key={i} style={{ height: h + "%" }} />
          ))}
        </div>
      </article>
      <figure>
        <video ref={video} muted loop playsInline preload="none" poster="/media/money-desk.webp" src="/media/money-desk.mp4" aria-label="Hands sorting cash at a desk" />
      </figure>
      <article>
        <h3>Virtual card</h3>
        <div className="hzCardArt">
          <b>Horizon</b>
          <span>•••• 2048</span>
        </div>
      </article>
      <article>
        <h3>Recent activity</h3>
        <dl>
          <div><dt>Groceries</dt><dd>-$64.20</dd></div>
          <div><dt>Streaming</dt><dd>-$15.99</dd></div>
          <div><dt>Paycheck</dt><dd>+$2,400.00</dd></div>
        </dl>
      </article>
      <article>
        <h3>Summer trip</h3>
        <b>$1,200 of $2,000</b>
        <div className="hzTrack"><i /></div>
      </article>
    </section>
  );
}
