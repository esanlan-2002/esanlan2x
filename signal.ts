import type { Snapshot } from "./racer.js";
import { features, type Regime } from "./regime.js";

export type Signal = {
  bias: "long" | "short" | "flat";
  strength: number;
  reason: string;
};

export function signal(
  snap: Snapshot,
  regime: Regime
): Signal {

  const flat = (reason: string): Signal => ({
    bias: "flat",
    strength: 0,
    reason
  });

  const f = features(snap);

  if (!f || regime === "unknown" || regime === "volatile") {
    return flat("Insufficient data or extreme ATR");
  }

  const funded = (bias: "long" | "short") =>
    !Number.isFinite(snap.funding) ||
    (
      bias === "long"
        ? snap.funding! <= 0.0006
        : snap.funding! >= -0.0006
    );

  const emit = (
    bias: "long" | "short",
    strength: number,
    reason: string
  ): Signal =>
    funded(bias)
      ? { bias, strength, reason }
      : flat("Funding crowding blocks " + bias);

  if (regime === "trending") {

    if (
      f.drift > 0 &&
      f.z >= -1.1 &&
      f.z <= 1.6
    ) {
      return emit(
        "long",
        f.r2 >= 0.70 ? 0.8 : 0.6,
        "Positive regression slope; residual inside trend band"
      );
    }

    if (
      f.drift < 0 &&
      f.z <= 1.1 &&
      f.z >= -1.6
    ) {
      return emit(
        "short",
        f.r2 >= 0.70 ? 0.8 : 0.6,
        "Negative regression slope; residual inside trend band"
      );
    }

    return flat("Trend residual extended or invalidated");
  }

  if (
    f.zPrev <= -1.5 &&
    f.z > f.zPrev &&
    f.z < 0 &&
    f.last.c > f.previous.c
  ) {
    return emit(
      "long",
      0.5,
      "Lower residual reversal toward fitted mean"
    );
  }

  if (
    f.zPrev >= 1.5 &&
    f.z < f.zPrev &&
    f.z > 0 &&
    f.last.c < f.previous.c
  ) {
    return emit(
      "short",
      0.5,
      "Upper residual reversal toward fitted mean"
    );
  }

  return flat("No confirmed residual reversal");
}
