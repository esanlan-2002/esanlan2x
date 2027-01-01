import type { Snapshot } from "./racer.js";

export type Regime =
  "trending" |
  "ranging" |
  "volatile" |
  "unknown";

function fit(y: number[]) {
  const n = y.length;
  const mx = (n - 1) / 2;
  const my = y.reduce((a, b) => a + b, 0) / n;

  let xx = 0;
  let xy = 0;
  let yy = 0;

  for (let i = 0; i < n; i++) {
    const x = i - mx;
    const d = y[i] - my;

    xx += x * x;
    xy += x * d;
    yy += d * d;
  }

  const slope = xy / xx;
  const intercept = my - slope * mx;

  const residuals = y.map(
    (v, i) => v - (intercept + slope * i)
  );

  const sigma = Math.sqrt(
    residuals.reduce((a, b) => a + b * b, 0) / n
  );

  return {
    slope,
    intercept,
    sigma,
    r2: yy > 0 ? Math.min(1, xy * xy / (xx * yy)) : 0
  };
}

// Log-price regression and residual analysis.
// Exclude the last two candles from the regression fit.
export function features(snap: Snapshot) {
  const c = snap.candles;

  if (snap.interval !== "4h" || c.length < 55) {
    return null;
  }

  const last = c.at(-1)!;
  let tr = 0;

  for (let i = c.length - 20; i < c.length; i++) {
    const b = c[i];
    const p = c[i - 1];

    tr += Math.max(
      b.h - b.l,
      Math.abs(b.h - p.c),
      Math.abs(b.l - p.c)
    );
  }

  const atr = tr / 20;
  const pct = atr / last.c;

  if (!Number.isFinite(pct) || pct <= 0) {
    return null;
  }

  const sample = c.slice(-26, -2).map(b => Math.log(b.c));
  const line = fit(sample);

  const scale = Math.max(line.sigma, 0.35 * pct);

  const zPrev =
    (Math.log(c.at(-2)!.c) -
    (line.intercept + 24 * line.slope)) / scale;

  const z =
    (Math.log(last.c) -
    (line.intercept + 25 * line.slope)) / scale;

  const drift = 24 * line.slope / pct;

  return {
    atr,
    pct,
    z,
    zPrev,
    drift,
    r2: line.r2,
    last,
    previous: c.at(-2)!
  };
}

export function regimeOf(snap: Snapshot): Regime {
  const f = features(snap);

  if (!f) return "unknown";

  if (f.pct >= 0.035) return "volatile";

  return f.r2 >= 0.40 && Math.abs(f.drift) >= 1.5
    ? "trending"
    : "ranging";
}
