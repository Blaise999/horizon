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

const profiles = [
  ["walter", "Walter", "Planning for retirement", "Walter still contributes to his 401(k) but now only moves the surplus from checking into savings after covering higher housing and everyday costs. He checks the impact of any early withdrawal before touching long-term money."],
  ["ramon", "Ramon", "Sending money to family", "Ramon compares the fee and the amount that actually arrives before each international transfer, especially with recent dollar moves. He times larger sends when the exchange looks more favorable."],
  ["sally", "Sally", "Saving for a first apartment", "Sally set a deposit target and tracks how many months each contribution takes at current rents. She keeps the goal in a separate pot so everyday spending doesn’t quietly erode it."],
  ["eli", "Eli", "Watching subscriptions", "Eli put streaming, apps, and other recurring charges on one virtual card. Seeing the monthly total in one place has made it easier to pause or cancel a few that had crept up."],
  ["linda", "Linda", "Planning a road trip", "Linda splits estimated fuel and lodging with the group, then sets aside her share ahead of time so the trip doesn’t create a short-term hole in her main budget."],
  ["nadia", "Nadia", "Freelance income", "Nadia runs each payment through the paycheck planner and divides it into taxes, operating costs, and personal pay. The three-way split keeps variable income from disappearing into mixed spending."],
  ["mai", "Mai", "Student budget", "Mai subtracts rent and pending purchases first, then looks at what’s left for the week. With higher prices on basics, the leftover number is smaller, so she adjusts food and transport before the week starts."],
] as const;

export function CustomerStories() {
  const [index, setIndex] = useState(0);
  const [id, name, goal, story] = profiles[index];

  return (
    <section id="stories" className="scene">
      <div>
        <h2>Ways to use Horizon</h2>
        <div className="voices">
          {profiles.map(([key, person, aim], i) => (
            <button
              key={key}
              aria-label={person + ": " + aim}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              <Portrait id={key} />
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite">
        <figure key={id}>
          <Portrait id={id} />
          <div className="storyText">{story}</div>
          <figcaption>
            {name} · {goal}
          </figcaption>
        </figure>
        <button
          className="nextVoice"
          onClick={() => setIndex((index + 1) % profiles.length)}
        >
          Next profile <ArrowRight size={18} />
        </button>
      </div>
    </section>
  );
}

function Portrait({ id }: { id: string }) {
  return (
    <Image
      className="hzPortrait"
      unoptimized
      loading="lazy"
      width={480}
      height={480}
      src={`/media/people/${id}.webp`}
      alt=""
    />
  );
}