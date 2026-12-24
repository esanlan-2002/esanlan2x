/*
 * PIT STRATEGY · what kind of market is this?
 * The function classifies a market snapshot into one of three regimes:
 *   - "volatile"  : 20‑period ATR > 2% of the last price and a rising 14‑period RSI above 60.
 *   - "trending"  : 14‑period RSI is above 70 (strong up‑trend) or below 30 (strong down‑trend).
 *   - "ranging"   : none of the above conditions are met.
 *   - "unknown"   : if the snapshot does not contain enough candles.
 */
import type { Snapshot } from "./racer.js";

export type Regime = "trending" | "ranging" | "volatile" | "unknown";

/**
 * Calculate the simple moving average of an array of numbers.
 */
function sma(values: number[], period: number): number | null {
  if (values.length < period) return null;
  const sum = values.slice(-period).reduce((a, b) => a + b, 0);
  return sum / period;
}

/**
 * Calculate the 14‑period RSI from close prices.
 */
function rsi(closes: number[], period = 14): number | null {
  if (closes.length < period + 1) return null;
  let gains = 0;
  let losses = 0;
  for (let i = closes.length - period; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) gains += change;
    else losses -= change; // losses are positive
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/**
 * Calculate the 20‑period ATR from candles.
 */
function atr(candles: { h: number; l: number; c: number }[], period = 20): number | null {
  if (candles.length < period + 1) return null;
  const trs: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const prevClose = candles[i - 1].c;
    const high = candles[i].h;
    const low = candles[i].l;
    const tr = Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose));
    trs.push(tr);
  }
  const sumTR = trs.slice(-period).reduce((a, b) => a + b, 0);
  return sumTR / period;
}

export function regimeOf(snap: Snapshot): Regime {
  const candles = snap.candles;
  if (candles.length < 20) return "unknown";

  const closes = candles.map(c => c.c);
  const lastPrice = closes[closes.length - 1];

  const atrVal = atr(candles);
  const rsiVal = rsi(closes);

  if (atrVal === null || rsiVal === null) return "unknown";

  // Volatile regime: ATR > 2% of price and RSI rising above 60
  if (atrVal > 0.02 * lastPrice && rsiVal > 60) return "volatile";

  // Trending regime: RSI strong (>70 up or <30 down)
  if (rsiVal > 70 || rsiVal < 30) return "trending";

  // Otherwise ranging
  return "ranging";
}
