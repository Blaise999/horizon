"use client";
import RailIcon from "@/components/dashboard/RailIcon";
import Link from "next/link";
import { useState, useEffect } from "react";
import { networks } from "@/libs/transfer-engine";
export default function MarketBar() {
  const [prices, setPrices] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      if (document.hidden) return;
      try {
        const r = await fetch("/api/market", { signal: controller.signal });
        if (!r.ok) throw Error();
        setPrices((await r.json()).prices);
      } catch {
        if (!controller.signal.aborted) setPrices({});
      }
    }
    void load();
    const timer = setInterval(load, 60000);
    document.addEventListener("visibilitychange", load);
    return () => {
      clearInterval(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", load);
    };
  }, []);
  return (
    <section className="hd-market" aria-label="Digital asset reference prices">
      <strong>
        Crypto <small>Coinbase · USD</small>
      </strong>
      {Object.keys(networks).map((symbol) => (
        <Link
          key={symbol}
          href={"/dashboard/transfers?rail=crypto&asset=" + symbol}
        >
          <span><RailIcon rail="crypto" asset={symbol}/>{symbol}</span>
          <b>
            {prices?.[symbol]?.toLocaleString("en-US", {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: symbol === "USDC" ? 4 : 2,
            }) ?? "—"}
          </b>
        </Link>
      ))}
      <small>
        {!prices
          ? "Loading prices…"
          : prices.BTC
            ? "Reference prices only"
            : "Prices unavailable"}
      </small>
    </section>
  );
}
