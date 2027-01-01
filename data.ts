/*
 * AERODYNAMICS · market data for practice and backtests.
 * Candles, funding rates and open interest come from Hyperliquid's public API (no key needed).
 */
import type { Candle, Snapshot } from "./racer.js";

/**
 * Fetch 4-hour candles for an asset.
 * @param asset   Coin name, e.g. "BTC"
 * @param interval Candle interval, default "4h"
 * @param days    How many days back to request (max 120 as Hyperliquid allows)
 */
export async function candles(asset: string, interval = "4h", days = 120): Promise<Candle[]> {
  const endTime = Date.now();
  const startTime = endTime - days * 864e5;
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "candleSnapshot",
      req: { coin: asset, interval, startTime, endTime },
    }),
  });
  if (!r.ok) throw new Error(`market data answered ${r.status}`);
  const rows = (await r.json()) as { t: number; o: string; h: string; l: string; c: string; v: string }[];
  if (interval !== "4h") throw new Error("Expected 4h candles");
  return rows.filter(x => x.t + 14_400_000 <= endTime).map(x => ({ t: x.t, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: +x.v }));
}

/**
 * Fetch the latest funding rate and open interest for an asset.
 * Returns an object with `funding` (hourly rate) and `openInterest` (USD value).
 */
export async function fundingAndOi(asset: string): Promise<{ funding: number; openInterest: number }> {
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs" }),
  });
  if (!r.ok) throw new Error(`funding data answered ${r.status}`);
  const data = (await r.json()) as [
    { universe: { name: string }[] },
    { funding: string; openInterest: string }[]
  ];
  const universe = data[0].universe;
  const assetInfo = data[1];
  const idx = universe.findIndex(u => u.name === asset);
  if (idx === -1) throw new Error(`asset ${asset} not found in meta data`);
  const info = assetInfo[idx];
  return { funding: +info.funding, openInterest: +info.openInterest };
}

/**
 * Build a full snapshot used by the racer: candles, latest funding rate and open interest.
 */
export async function snapshot(asset: string, interval = "4h"): Promise<Snapshot> {
  const candlesArr = (await candles(asset, interval, 45)).slice(-120);
  const { funding, openInterest } = await fundingAndOi(asset);
  return { asset, interval, candles: candlesArr, funding, openInterest };
}
