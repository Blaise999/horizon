"use client";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Shuffle } from "lucide-react";
import { useEffect, useState } from "react";
import news from "./us-news.json";

function shuffle<T>(source: T[]) {
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const topics = ["All", ...new Set(news.map((item) => item.topic))];
export function FinanceNews() {
  const [items, setItems] = useState(news);
  const [filter, setFilter] = useState("All");
  const [limit, setLimit] = useState(6);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setItems(shuffle(news)));
    return () => cancelAnimationFrame(frame);
  }, []);
  const results = items.filter((n) => filter === "All" || n.topic === filter);
  return (
    <section id="news" className="scene">
      <small>December 2026 edition</small>
      <h2>U.S. finance news</h2>
      <div className="deskTools">
        {topics.map((topic) => (
          <button
            key={topic}
            aria-pressed={filter === topic}
            onClick={() => {
              setFilter(topic);
              setLimit(6);
            }}
          >
            {topic}
          </button>
        ))}
        <button
          onClick={() => {
            setItems(shuffle(news));
            setLimit(6);
          }}
        >
          <Shuffle size={16} />
          Shuffle
        </button>
      </div>
      <div className="headlines">
        {results.slice(0, limit).map((item) => (
          <a
            key={item.url}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image
              className="hzHeadlinePhoto"
              unoptimized
              width={640}
              height={360}
              src={item.photo}
              alt=""
            />
            <div>
              {item.topic}
              <ArrowUpRight size={22} />
            </div>
            <strong>{item.title}</strong>
            <span>
              {item.source} · {item.date}
            </span>
          </a>
        ))}
      </div>
      <div className="deskFoot">
        <span aria-live="polite">
          {Math.min(limit, results.length)} of {results.length} stories
        </span>
        {results.length > 6 && (
          <button
            onClick={() => {
              if (limit >= results.length) {
                setLimit(6);
                document.querySelector("#news")?.scrollIntoView();
              } else setLimit(limit + 6);
            }}
          >
            {limit >= results.length ? "Show fewer" : "More stories"}
            <ArrowRight size={17} />
          </button>
        )}
      </div>
    </section>
  );
}

const voices = [
  [
    "Casey Reed",
    "Portland, OR",
    "Seeing the date change as I moved the savings slider made that summer road trip feel possible.",
  ],
  [
    "Jules Carter",
    "Atlanta, GA",
    "I love the idea of one card for subscriptions. I could finally see what all my streaming nights cost.",
  ],
  [
    "Sam Rivera",
    "San Antonio, TX",
    "I tried a higher mortgage rate and saw the difference right away. That’s the number I wanted before touring houses.",
  ],
  [
    "Avery Chen",
    "Chicago, IL",
    "The transfer timeline is my favorite part. I can see exactly what “in review” means.",
  ],
  [
    "Riley Brooks",
    "Boston, MA",
    "That little freeze button is exactly where I’d look for it. One tap and the card goes quiet.",
  ],
  [
    "Alex Bell",
    "Phoenix, AZ",
    "I changed my monthly target by $25. Getting to see the weeks it saved was surprisingly motivating.",
  ],
  [
    "Taylor Grant",
    "Detroit, MI",
    "The news filters got me straight to the Fed’s announcement before my coffee went cold.",
  ],
  [
    "Drew Park",
    "Seattle, WA",
    "I like seeing the currency and the destination together. It makes a second look before sending feel natural.",
  ],
  [
    "Morgan Ellis",
    "Miami, FL",
    "I came for the card designs and stayed to plan a down payment. The calculator was easy to follow on my phone.",
  ],
  [
    "Jamie Torres",
    "Denver, CO",
    "I could compare checking and savings without losing my place. I wish every money decision started that simply.",
  ],
].map(([name, city, quote], i) => ({
  name,
  city,
  quote,
  face: i,
}));

export function CustomerStories() {
  const [people, setPeople] = useState(voices);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const faces = shuffle(Array.from({ length: 16 }, (_, i) => i));
    const frame = requestAnimationFrame(() =>
      setPeople(shuffle(voices).map((v, i) => ({ ...v, face: faces[i] }))),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  const active = people[index];
  return (
    <section id="stories" className="scene">
      <div>
        <small>Fictional profiles · AI portraits</small>
        <h2>Across the U.S.</h2>
        <p>Illustrative comments about the Horizon preview.</p>
        <div className="voices">
          {people.map((v, i) => (
            <button
              key={v.name}
              aria-label={v.name + " from " + v.city}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              <Portrait face={v.face} />
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite">
        <figure key={active.name}>
          <Portrait face={active.face} />
          <blockquote className="storyText">“{active.quote}”</blockquote>
          <figcaption>
            {active.name} · {active.city}
          </figcaption>
        </figure>
        <button
          className="nextVoice"
          onClick={() => setIndex((index + 1) % people.length)}
        >
          Next profile <ArrowRight size={18} />
        </button>
      </div>
    </section>
  );
}

function Portrait({ face }: { face: number }) {
  return (
    <span
      aria-hidden="true"
      className="hzPortrait"
      style={{
        backgroundPosition:
          ((face % 4) * 100) / 3 +
          "% " +
          (Math.floor(face / 4) * 100) / 3 +
          "%",
      }}
    />
  );
}
