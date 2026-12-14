import { networks } from "@/libs/transfer-engine";
export async function GET() {
  try {
    const response = await fetch(
      "https://api.coinbase.com/v2/exchange-rates?currency=USD",
      { next: { revalidate: 60 }, signal: AbortSignal.timeout(6000) },
    );
    if (!response.ok) throw Error();
    const { data } = await response.json();
    const prices = Object.fromEntries(
      Object.keys(networks).map((asset) => {
        const usd = 1 / Number(data.rates[asset]);
        if (!Number.isFinite(usd) || usd <= 0) throw Error();
        return [asset, usd];
      }),
    );
    return Response.json(
      { prices },
      { headers: { "Cache-Control": "public, max-age=30" } },
    );
  } catch {
    return Response.json({ error: "Prices unavailable" }, { status: 503 });
  }
}
