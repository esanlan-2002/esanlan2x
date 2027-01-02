import type { Snapshot } from "./racer.js";
import { features, type Regime } from "./regime.js";

export type Signal = {
  bias: "long" | "short" | "flat";
  strength: number;
  reason: string;
  hold?: boolean;
};

export function signal(snap: Snapshot, regime: Regime): Signal {
  const flat = (reason: string, hold = false): Signal => ({
    bias: "flat", strength: 0, reason, hold
  });

  const f = features(snap);
  if (!f || regime === "unknown") {
    return flat("Invalid regression data; keep existing target", true);
  }

  const emit = (
    bias: "long" | "short", strength: number, reason: string
  ): Signal => {
    const funding = snap.funding;
    if (Number.isFinite(funding) &&
        (bias === "long" ? funding! > 0.0006 : funding! < -0.0006)) {
      return flat("Funding crowding blocks " + bias);
    }
    return { bias, strength, reason };
  };

  const { z, zPrev, drift, r2, last, previous } = f;
  const prior = snap.candles.at(-4)!;
  const momentum = Math.log(last.c / prior.c);
  const direction = drift > 0 ? 1 : -1;
  const bias = direction > 0 ? "long" : "short";
  const alignedZ = direction * z;
  const alignedMomentum = direction * momentum;

  // Established regression trend: preserve the original core band.
  if (regime === "trending" && alignedZ >= -1.1 && alignedZ <= 1.6) {
    return emit(bias, r2 >= 0.70 ? 0.8 : 0.6,
      "Established regression trend; residual inside core band");
  }

  // A weaker fitted trend may qualify if recent price movement confirms it.
  // Volatile candles require a better fit and larger normalized drift.
  const volatile = regime === "volatile";
  const trendConfirmed =
    r2 >= (volatile ? 0.45 : 0.25) &&
    Math.abs(drift) >= (volatile ? 1.3 : 0.85) &&
    alignedMomentum > 0 &&
    alignedZ >= -0.8 && alignedZ <= 2.2;

  if (trendConfirmed) {
    return emit(bias, r2 >= 0.70 ? 0.8 : 0.6,
      "Regression continuation confirmed by 3-bar movement" +
      (volatile ? "; volatile" : ""));
  }

  // Preserve residual mean reversion outside volatile regimes,
  // requiring a turn back toward the fitted mean.
  if (regime === "ranging") {
    if (zPrev <= -1.2 && z > zPrev && z < 0 && last.c > previous.c) {
      return emit("long", 0.5, "Lower residual reversal toward fitted mean");
    }
    if (zPrev >= 1.2 && z < zPrev && z > 0 && last.c < previous.c) {
      return emit("short", 0.5, "Upper residual reversal toward fitted mean");
    }
  }

  return flat("No valid regression entry; neutral target");
}
