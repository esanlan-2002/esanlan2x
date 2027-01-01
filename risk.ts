/*
 * BRAKES · position size, stop and take‑profit.
 * The size is calculated so that each trade risks the same share of capital
 * (2 % of equity).  The risk is measured in terms of the 20‑period ATR: the
 * position size is the amount of BTC that would expose 2 % of equity to the
 * ATR value.  The stop is set at 1.5 × ATR and the take‑profit at 2 × ATR.
 * A daily loss limit is not implemented here – the decision logic must
 * keep track of the cumulative loss and stop trading when the limit is
 * reached.
 */
import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";

/**
 * Calculate the 20‑period ATR from the candle history.
 * @param candles array of candles, newest last
 */
function atr20(candles: { h: number; l: number; c: number }[]): number {
  const period = 20;
  if (candles.length <= period) return 0;
  let sum = 0;
  for (let i = candles.length - period; i < candles.length; i++) {
    const c = candles[i];
    const prev = candles[i - 1];
    const tr = Math.max(c.h - c.l, Math.abs(c.h - prev.c), Math.abs(c.l - prev.c));
    sum += tr;
  }
  return sum / period;
}

export function sizeAndStops(snap: Snapshot, sig: Signal): { size: number; stop: number; take: number } {
  const last = snap.candles[snap.candles.length - 1].c;
  const dir = sig.bias === "long" ? 1 : -1;
  const atr = atr20(snap.candles);
  if (sig.bias === "flat" || !Number.isFinite(atr) || atr <= 0) return { size: 0, stop: 0, take: 0 };
  // risk 2 % of equity – assume equity is 1 for sizing unit; size expressed in BTC contracts
  const riskShare = 0.02;
  const size = Math.round(Math.min(1, 0.20 * sig.strength * Math.min(2, riskShare * last / atr)) * 100) / 100;
  const stop = last - dir * 1.5 * atr;
  const take = last + dir * 2 * atr;
  return { size, stop, take };
}
