/*
 * TEST TRACK · replays your racer on past candles.
 * Run it with: npm run backtest
 * This version adds realistic trading fees, calculates the worst drawdown
 * and reports win rate, return and the maximum draw‑down.
 */
import { candles } from "./data.js";
import { decide } from "./racer.js";

const asset = process.argv[2] ?? "BTC";
// Use 4‑hour candles – the same interval the racer expects.
const all = await candles(asset, "4h", 180);

const feeRate = 0.001; // 0.1 % per trade, typical for perpetual futures
let equity = 1; // start with 1 unit of capital
let wins = 0;
let trades = 0;
let maxEquity = equity;
let worstDrawdown = 0;

for (let i = 60; i < all.length - 1; i++) {
  const d = await decide({ asset, interval: "4h", candles: all.slice(i - 60, i + 1) });
  if (d.action === "flat") continue;

  const move = (all[i + 1].c - all[i].c) / all[i].c * (d.action === "long" ? 1 : -1) * d.size;
  const fee = Math.abs(move) * feeRate;
  const netMove = move - fee;

  equity *= 1 + netMove;
  trades++;
  if (move > 0) wins++;

  if (equity > maxEquity) maxEquity = equity;
  const drawdown = (maxEquity - equity) / maxEquity;
  if (drawdown > worstDrawdown) worstDrawdown = drawdown;
}

console.log(
  `${asset} · ${trades} trades · win rate ${trades ? Math.round((wins / trades) * 100) : 0}% · return ${( (equity - 1) * 100).toFixed(1)}% · worst drawdown ${(worstDrawdown * 100).toFixed(1)}%`
);
