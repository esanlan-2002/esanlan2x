/*
 * TELEMETRY · every decision with its inputs, and its outcome when the next round arrives.
 * The file stores one JSON line per decision. When a new snapshot is processed we
 * look for the previous decision for the same asset that does not yet have an
 * outcome, compute the P&L based on the price movement, and update that line.
 * This keeps the journal simple and does not require a database.
 */
import { appendFile, readFile } from "node:fs/promises";
import type { Decision, Snapshot } from "./racer.js";

/**
 * Record a decision together with its inputs. If a previous decision for the same
 * asset exists without an outcome, compute the outcome now and rewrite that line.
 *
 * @param snap  The market snapshot that was fed to the racer.
 * @param d     The decision returned by the racer.
 */
export async function record(snap: Snapshot, d: Decision) {
  const price = snap.candles[snap.candles.length - 1]?.c ?? null;
  const timestamp = new Date().toISOString();
  const entry = { at: timestamp, asset: snap.asset, price, ...d, outcome: null };

  // First, try to update the previous undecided entry for this asset.
  try {
    const data = await readFile("journal.jsonl", "utf8");
    const lines = data.trim().split("\n");
    // Find the last line without an outcome for this asset.
    for (let i = lines.length - 1; i >= 0; i--) {
      const obj = JSON.parse(lines[i]);
      if (obj.asset === snap.asset && obj.outcome === null) {
        // Compute outcome: simple P&L = (price - entry.price) * size * direction.
        // size is in BTC, price in USD, direction 1 for long, -1 for short.
        const direction = obj.action === "long" ? 1 : obj.action === "short" ? -1 : 0;
        const pnl = direction * (price - obj.price) * obj.size;
        obj.outcome = { pnl, exitPrice: price };
        // Rewrite the line in place.
        lines[i] = JSON.stringify(obj);
        await writeJournal(lines);
        break;
      }
    }
  } catch (e) {
    // If the file does not exist yet, ignore – we will just append.
  }

  // Append the new decision (outcome will be filled on the next round).
  await appendFile("journal.jsonl", JSON.stringify(entry) + "\n");
}

/** Helper to rewrite the whole journal file after an update. */
async function writeJournal(lines: string[]) {
  await appendFile("journal.jsonl.tmp", lines.join("\n") + "\n");
  // Replace the original file atomically.
  await import("node:fs/promises").then(fs => fs.rename("journal.jsonl.tmp", "journal.jsonl"));
}
