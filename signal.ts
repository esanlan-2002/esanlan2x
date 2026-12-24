/*
 * ENGINE · the signal: what makes your racer move.
 * Implements the strategy described in the technical sheet:
 *   • High‑volatility regime is when 20‑period ATR > 2 % of price.
 *   • In that regime we look at a 14‑period RSI; if RSI is rising and above 60 we go long.
 *   • If RSI is falling and below 40 we go short.
 *   • Otherwise we stay flat.
 * The function receives the market snapshot and the current regime (computed in regime.ts).
 * It returns a Signal with bias, strength and a human‑readable reason.
 */
import type { Snapshot } from "./racer.js";
import type { Regime } from "./regime.js";

export type Signal = { bias: "long" | "short" | "flat"; strength: number; reason: string };

/**
 * Compute the trading signal.
 * @param snap   Current market snapshot (candles, etc.).
 * @param regime Regime information that includes volatility and RSI.
 * @returns      A Signal object describing the desired bias, its strength and why.
 */
export function signal(snap: Snapshot, regime: Regime): Signal {
  // Default to flat when we have no clear edge.
  const defaultSignal: Signal = {
    bias: "flat",
    strength: 0,
    reason: "No high‑volatility regime or RSI not in actionable range.",
  };

  // Ensure required fields exist.
  if (!regime || typeof regime.atrPct !== "number" || typeof regime.rsi !== "number") {
    return defaultSignal;
  }

  const highVol = regime.atrPct > 0.02;
  const rsi = regime.rsi;
  const prevRsi = regime.prevRsi;

  // Long condition: high volatility, RSI rising and above 60.
  const longOk = highVol && rsi > 60 && (prevRsi === undefined || rsi > prevRsi);
  // Short condition: high volatility, RSI falling and below 40.
  const shortOk = highVol && rsi < 40 && (prevRsi === undefined || rsi < prevRsi);

  if (longOk) {
    return {
      bias: "long",
      strength: 1,
      reason: `High volatility (ATR ${(regime.atrPct * 100).toFixed(2)}% > 2%) and rising RSI ${rsi.toFixed(1)} > 60.`,
    };
  }

  if (shortOk) {
    return {
      bias: "short",
      strength: 1,
      reason: `High volatility (ATR ${(regime.atrPct * 100).toFixed(2)}% > 2%) and falling RSI ${rsi.toFixed(1)} < 40.`,
    };
  }

  // If high volatility but RSI not in clear direction, stay flat.
  if (highVol) {
    return {
      bias: "flat",
      strength: 0,
      reason: `High volatility but RSI ${rsi.toFixed(1)} not in long (>60) or short (<40) range.`,
    };
  }

  // All other cases: flat.
  return defaultSignal;
}
