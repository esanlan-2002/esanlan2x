# ESANLAN2X — Results and validation

Date: 2027-01-02 (Vietnam time).
Baseline: repository commit cc3b4b1141c7151225e3d36bfc6480de2fa9d287.

## Observed workflow
Completed runs 53152534797, 53188682158 and 53223698386: 180 market evaluations, 3 logged fills (all ETH), 2/1/0 fills respectively. BTC and SOL repeatedly reported no confirmed residual reversal. ETH later reported trend residual extended or invalidated. No live fills for the candidate are claimed.

## Changes
- Retain the 24-bar log-price regression excluding the last two bars, normalized slope, R-squared, residual bands and ATR20 regime classification.
- Add confirmed three-bar regression continuation; stricter fit/drift in volatile regimes; mean reversion only in ranging conditions.
- Valid neutral signals target zero; invalid data or risk calculations return HOLD. Existing positions may close when a valid neutral signal arrives. This differs from the old indefinite HOLD behavior.
- Closed 4h bars, 15-minute polling, 61-second order spacing, unchanged SDK, signature format, key mapping and workflow.
- Base 0.20x at strength 0.60 and ATR/price 0.018 before cap; no forced floor; cap 1.00x. Actual effective sizing is lower than the cap.
- Already-held target is acknowledged without counting it as a fill; genuine API errors remain errors.
- Stop/take levels are informational, not exchange-enforced.

## Deterministic tests
Node v24.24.0: TypeScript compile of arena, strategy, backtest and test imports passed.
Strategy tests: 12 passed, 0 failed.
Mocked API responses: 6 passed, 0 failed (success, unchanged acknowledgement with/without period, 429, 401, 500). No wallet or live orders used.

## Historical replay (archived market data)
Source: existing Hyperliquid public 4h candleSnapshot archives, collected 2027-01-01; exact hashes below. Two independently initialized monthly UTC windows, November and December 2026. Previous 55–120 closed bars only at each decision; next-open execution, 0.05% assumed one-way turnover fee and final flatten fee. Baseline retains its target on flat; candidate exits on valid neutral. Drawdown sampled at 4h boundaries. No funding history, slippage, liquidation, intrabar stops, exchange fills, or independent held-out validation. These are replay outcomes, not live trades or practice laps.

| Month | Market | Entries old/new | Target changes old/new | Active bars old/new | Return % old/new | Max drawdown % old/new |
|---|---|---:|---:|---:|---:|---:|
| 2026-11 | BTC | 9 / 27 | 27 / 68 | 172 / 60 | 6.0542 / 2.7361 | 1.3823 / 1.0442 |
| 2026-11 | ETH | 9 / 29 | 31 / 76 | 172 / 63 | 1.8018 / 2.2114 | 2.6046 / 2.5313 |
| 2026-11 | SOL | 8 / 27 | 41 / 81 | 180 / 73 | 3.9149 / 2.9257 | 2.1382 / 1.1718 |
| 2026-12 | BTC | 9 / 27 | 28 / 67 | 182 / 64 | -4.1408 / -1.1189 | 4.9895 / 2.3802 |
| 2026-12 | ETH | 9 / 30 | 29 / 74 | 182 / 57 | -2.8088 / -2.3127 | 4.0543 / 3.1338 |
| 2026-12 | SOL | 9 / 36 | 30 / 82 | 184 / 61 | -3.3583 / -3.3343 | 3.7683 / 3.5502 |

Entries count transitions from zero to nonzero or direction reversal. Changes include entries, exits and resizing, excluding final accounting flatten. Total entries 53 -> 176; target changes 186 -> 448. Max sampled drawdown improved in 6/6 asset-months; returns improved in 4/6 and declined in 2/6. Candidate lost money in all three December samples. More changes do not imply improved profitability.

Archive SHA-256:
- BTC: df6560960853ddc29e52de09287b00e2abfe9a343d6976c5f1a5a8f51b8ac6de
- ETH: 6138e8dcc38792ec76f532032e1aa5b89f4346372019255845124c15aecd2efc
- SOL: aa4a1cf2c2ea865a0d652b24704c3fea9abd454a8a8b7f338ca0ade16e11b1bd

## Reproduce
After npm install:
- npx tsx --test strategy.test.ts
- npx tsx backtest.ts BTC path/to/BTC.json 2026-11-01 2026-12-01
- Repeat for ETH and SOL and the December window; use the baseline commit for old metrics.

## Practice and live
No local practice, Garage laps or live runs of this candidate have been completed. Verify live logs and Quality Check after publishing.
