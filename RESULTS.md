# Results — esanlan2x

## 2027-01-01 — 4h alignment

Original live and practice data used 1m candles while replay used 4h. All three now use closed 4h candles, with up to 120 bars per decision. Live checks remain every 15 minutes. BTC, ETH and SOL are supported.

### Strategy and risk
- Original EMA8/EMA21, RSI14 and three-bar momentum signal and regime classifier retained.
- Target sizing uses 0.20 base, signal strength and ATR scaling capped at 2; absolute target cap 1.00. No mandatory minimum. Effective maximum with current signal strength is 0.34. Targets rounded to 0.01.
- Neutral or invalid snapshots hold rather than automatically close exposure. Opposite confirmed signals can reverse. ATR stop/take values are informational, not executed by Arena driver.
- Single workflow trades directly; RACER_KEY or legacy AGENT_KEY supported. Last submitted targets are held in memory only, not recovered after restart.

### Verification
Eight synthetic tests passed using TypeScript transpilation and Node test runner: wrong intervals (1m/5m), short history, invalid prices, neutral hold, signed targets, cap, and sub-0.10 sizing. Syntax transpilation passed for the changed TypeScript modules. Full project type checking and live execution not verified.

### Historical replay and practice
Replay uses closed 4h candles, 120-bar warmup, next-open target changes, 0.05% cost per unit of target turnover, and open-to-close returns. Overnight/interbar gaps, funding and slippage are not modeled. No historical replay or live practice was executed for this revision; no return, drawdown or lap results are claimed.

Reproduce:
```sh
npm install
npm test
npm run backtest -- BTC
npm run backtest -- ETH
npm run backtest -- SOL
npm run practice -- BTC
npm run practice -- ETH
npm run practice -- SOL
```
Record actual UTC date, commit, candle count, target changes, return and drawdown after running. Local practice is not a Garage lap. Quality Check score remains unverified.
