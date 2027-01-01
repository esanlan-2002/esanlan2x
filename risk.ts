import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";
import { features, regimeOf } from "./regime.js";

const BASE_TARGET = 0.20;
const MIN_TARGET_SIZE = 0.10;
const MAX_TARGET_SIZE = 1.00;

export function sizeAndStops(
  snap: Snapshot,
  sig: Signal
): {
  size: number;
  stop: number;
  take: number;
} {

  const zero = { size: 0, stop: 0, take: 0 };

  const f = features(snap);
  const regime = regimeOf(snap);

  if (
    !f ||
    sig.bias === "flat" ||
    !Number.isFinite(sig.strength) ||
    regime === "unknown" ||
    regime === "volatile"
  ) {
    return zero;
  }

  const dir = sig.bias === "long" ? 1 : -1;

  const conviction = sig.strength >= 0.8 ? 1.35 : 1;

  const noise =
    f.pct >= 0.025 ? 0.5 :
    f.pct >= 0.018 ? 0.75 :
    1;

  const raw =
    BASE_TARGET *
    conviction *
    noise *
    (regime === "ranging" ? 0.65 : 1);

  const size =
    Math.round(
      Math.max(
        MIN_TARGET_SIZE,
        Math.min(MAX_TARGET_SIZE, raw)
      ) * 100
    ) / 100;

  return {
    size,
    stop:
      f.last.c -
      dir * f.atr * (regime === "ranging" ? 1.2 : 1.7),
    take:
      f.last.c +
      dir * f.atr * (regime === "ranging" ? 1.5 : 2.3)
  };
}
