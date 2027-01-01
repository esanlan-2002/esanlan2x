import type { Candle, Snapshot } from "./racer.js";

export async function candles(
  asset: string,
  interval = "4h",
  days = 90
): Promise<Candle[]> {
  const endTime = Date.now();
  const startTime = endTime - days * 864e5;

  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "candleSnapshot",
      req: { coin: asset, interval, startTime, endTime }
    })
  });

  if (!r.ok) {
    throw new Error(`market data answered ${r.status}`);
  }

  const rows = await r.json() as {
    t: number;
    o: string;
    h: string;
    l: string;
    c: string;
    v: string;
  }[];

  const durations: Record<string, number> = {
    "1m": 60000,
    "3m": 180000,
    "5m": 300000,
    "15m": 900000,
    "1h": 3600000,
    "4h": 14400000,
    "1d": 86400000
  };

  const duration = durations[interval];

  if (!duration) {
    throw new Error("Unsupported interval " + interval);
  }

  return rows
    .filter(x => Number.isFinite(x.t) && x.t + duration <= endTime)
    .sort((a, b) => a.t - b.t)
    .map(x => ({
      t: x.t,
      o: +x.o,
      h: +x.h,
      l: +x.l,
      c: +x.c,
      v: +x.v
    }));
}

export async function fundingAndOi(
  asset: string
): Promise<{ funding: number; openInterest: number }> {

  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs" })
  });

  if (!r.ok) {
    throw new Error(`funding data answered ${r.status}`);
  }

  const data = await r.json() as [
    { universe: { name: string }[] },
    { funding: string; openInterest: string }[]
  ];

  const idx = data[0].universe.findIndex(u => u.name === asset);

  if (idx === -1) {
    throw new Error(`asset ${asset} not found in meta data`);
  }

  const info = data[1][idx];

  return {
    funding: +info.funding,
    openInterest: +info.openInterest
  };
}

export async function snapshot(
  asset: string,
  interval = "4h"
): Promise<Snapshot> {

  const candlesArr = (await candles(asset, interval, 45)).slice(-120);
  const { funding, openInterest } = await fundingAndOi(asset);

  return {
    asset,
    interval,
    candles: candlesArr,
    funding,
    openInterest
  };
}
