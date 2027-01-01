import { readFileSync } from "node:fs";
import { candles } from "./data.js";
import {
  decide,
  targetForDecision,
  type Candle
} from "./racer.js";

const asset = process.argv[2] ?? "BTC";
const raw = process.argv[3];

const bars: Candle[] = raw
  ? JSON.parse(readFileSync(raw, "utf8")).map(
      (b: Candle) => ({
        t: +b.t,
        o: +b.o,
        h: +b.h,
        l: +b.l,
        c: +b.c,
        v: +b.v
      })
    )
  : await candles(asset, "4h", 90);

const duration = 14400000;

if (
  bars.length < 120 ||
  bars.some((b, i) =>
    ![b.t, b.o, b.h, b.l, b.c, b.v].every(Number.isFinite) ||
    b.l <= 0 ||
    b.h < Math.max(b.o, b.c) ||
    b.l > Math.min(b.o, b.c) ||
    b.v < 0 ||
    (i > 0 && b.t - bars[i - 1].t !== duration)
  )
) {
  throw new Error("Invalid 4h history.");
}

const from = process.argv[4]
  ? Date.parse(process.argv[4])
  : bars[Math.floor(bars.length * 0.7)].t;

const to = process.argv[5]
  ? Date.parse(process.argv[5])
  : bars.at(-1)!.t + duration;

const fee = Number(
  process.env.BACKTEST_FEE_RATE ?? 0.0005
);

if (
  ![from, to, fee].every(Number.isFinite) ||
  from >= to ||
  fee < 0 ||
  fee > 0.01
) {
  throw new Error("Invalid replay parameters.");
}

let pos = 0;
let equity = 1;
let peak = 1;
let dd = 0;
let orders = 0;
let active = 0;
let n = 0;

for (let i = 55; i < bars.length; i++) {

  const b = bars[i];

  if (b.t < from || b.t + duration > to) {
    continue;
  }

  const result = await decide({
    asset,
    interval: "4h",
    candles: bars.slice(Math.max(0, i - 120), i)
  });

  const next = targetForDecision(result) ?? pos;

  const cost = fee * Math.abs(next - pos);

  if (next !== pos) orders++;

  const end =
    bars[i + 1]?.t === b.t + duration &&
    bars[i + 1].t < to
      ? bars[i + 1].o
      : b.c;

  equity *= Math.max(
    0,
    1 + next * (end / b.o - 1) - cost
  );

  pos = next;
  peak = Math.max(peak, equity);
  dd = Math.max(dd, 1 - equity / peak);
  n++;

  if (pos !== 0) active++;
}

if (!n) {
  throw new Error("No periods.");
}

equity *= 1 - fee * Math.abs(pos);
dd = Math.max(dd, 1 - equity / peak);

console.log(JSON.stringify({
  asset,
  interval: "4h",
  from: new Date(from).toISOString(),
  to: new Date(to).toISOString(),
  periods: n,
  orders,
  active,
  fee,
  returnPct: +((equity - 1) * 100).toFixed(4),
  maxDrawdownPct: +(dd * 100).toFixed(4)
}, null, 2));

// Offline replay, not actual Arena execution.
// No historical funding, slippage or intrabar stop execution.
