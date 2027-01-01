import { snapshot } from "./data.js";
import { decide } from "./racer.js";

const snap = await snapshot(
  process.argv[2] ?? "BTC",
  "4h"
);

console.log(
  JSON.stringify({
    asset: snap.asset,
    interval: snap.interval,
    observedAt: new Date().toISOString(),
    lastCandle: new Date(
      snap.candles.at(-1)!.t
    ).toISOString(),
    decision: await decide(snap)
  }, null, 2)
);
