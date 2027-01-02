import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";
import { features } from "./regime.js";

const BASE_SIZE = 0.20;
const MAX_SIZE = 1.00;
const REFERENCE_ATR = 0.018;

export function sizeAndStops(
  snap: Snapshot,
  sig: Signal
): {
  size: number;
  stop: number;
  take: number;
} {
  const f = features(snap);

  if (
    !f ||
    sig.bias === "flat" ||
    !Number.isFinite(sig.strength) ||
    sig.strength <= 0 ||
    !Number.isFinite(f.pct) ||
    f.pct <= 0
  ) {
    return {
      size: 0,
      stop: 0,
      take: 0
    };
  }

  const strength =
    Math.min(1, sig.strength) / 0.60;

  const volScale =
    Math.min(1.5, REFERENCE_ATR / f.pct);

  const size = Math.min(
    MAX_SIZE,
    BASE_SIZE * strength * volScale
  );

  const dir =
    sig.bias === "long" ? 1 : -1;

  return {
    size,
    stop: f.last.c - dir * 1.5 * f.atr,
    take: f.last.c + dir * 2 * f.atr
  };
}
