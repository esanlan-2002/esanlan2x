import { account, signMessage } from "./elyra-sdk/eth.js";
import { snapshot } from "./data.js";
import { decide, targetForDecision } from "./racer.js";

const ARENA =
  process.env.ARENA_URL ||
  "https://elyraprotocol.com/api/arena";

const MARKETS = ["BTC", "ETH", "SOL"];
const EVERY_MINUTES = 15;

const key =
  process.env.RACER_KEY ||
  process.env.AGENT_KEY;

if (!key) {
  throw new Error(
    "RACER_KEY/AGENT_KEY is missing: the private key of your racer's testnet-only wallet."
  );
}

const me = account(key);

const held: Record<string, number> = {};

const sleep = (ms: number) =>
  new Promise(r => setTimeout(r, ms));

console.log("==================================");
console.log("ELYRA ARENA RACER STARTED");
console.log(`Racer wallet: ${me.address}`);
console.log(`Markets: ${MARKETS.join(", ")}`);
console.log(`Strategy timeframe: 4h | Check interval: ${EVERY_MINUTES} minutes`);
console.log("==================================");

async function ping(status: string) {
  const ts = Date.now();

  const message =
    `Elyra Arena ping\n` +
    `racer: ${me.address.toLowerCase()}\n` +
    `ts: ${ts}`;

  try {
    const r = await fetch(ARENA, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        action: "ping",
        racer: me.address,
        ts,
        status: status.slice(0, 160),
        signature: signMessage(me, message)
      })
    });

    if (!r.ok) {
      const j = await r.json().catch(() => ({})) as {
        error?: string
      };

      console.log(`Arena: ${j.error ?? r.status}`);
    } else {
      console.log(`Heartbeat: ${status}`);
    }

  } catch (e) {
    console.log(
      `Arena not reachable: ${(e as Error).message}`
    );
  }
}

async function send(
  market: string,
  target: number,
  reason: string
): Promise<boolean> {
  const ts = Date.now();

  const message =
    `Elyra Arena order\n` +
    `racer: ${me.address.toLowerCase()}\n` +
    `market: ${market}\n` +
    `target: ${target}\n` +
    `ts: ${ts}`;

  const r = await fetch(ARENA, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      action: "order",
      racer: me.address,
      market,
      target,
      ts,
      reason,
      signature: signMessage(me, message)
    })
  });

  const j = await r.json().catch(() => ({})) as {
    error?: string;
    fill?: {
      price: number;
      equity: number;
    };
  };

  if (!r.ok) {
    const error = String(j.error ?? "").trim();

    if (
      error.toLowerCase().replace(/\.$/, "") ===
      "nothing to change: the racer already holds that position"
    ) {
      console.log(
        `${market}: target already held on Arena.`
      );

      return true;
    }

    console.log(
      `${market}: not executed - ${error || r.status}`
    );

    return false;
  }

  console.log(
    `${market}: now ${target > 0 ? "long" : target < 0 ? "short" : "flat"} ` +
    `${Math.abs(target)} at ${j.fill?.price} | equity ${j.fill?.equity}`
  );

  return true;
}

await ping("started");

for (;;) {
  let problem = "";

  for (const market of MARKETS) {
    try {
      console.log(`Checking ${market}...`);

      const marketSnapshot =
        await snapshot(market, "4h");

      const d = await decide(marketSnapshot);
      const target = targetForDecision(d);

      console.log(
        `${market}: signal=${d.action}, ` +
        `size=${d.size}, ` +
        `target=${target ?? "HOLD"}, ` +
        `reason=${d.reason}`
      );

      if (target === null) {
        problem ||= `${market}: ${d.reason}`;
        continue;
      }

      if (held[market] === target) {
        console.log(
          `${market}: unchanged, no order needed.`
        );

        continue;
      }

      try {
        if (await send(market, target, d.reason)) {
          held[market] = target;
        } else {
          problem ||= `${market}: order rejected`;
        }
      } finally {
        await sleep(61_000);
      }

    } catch (e) {
      const message = (e as Error).message;

      console.log(`${market}: ERROR - ${message}`);
      problem ||= `${market}: ${message}`;
    }
  }

  await ping(problem ? `error: ${problem}` : "ok");

  console.log(
    `Next market check in ${EVERY_MINUTES} minutes.`
  );

  await sleep(EVERY_MINUTES * 60_000);
}
