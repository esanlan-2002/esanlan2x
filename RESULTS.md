# ESANLAN2X — Strategy Research and Validation

## 1. Strategy Overview

ESANLAN2X uses a multi-indicator directional strategy
combining EMA8, EMA21, RSI, Momentum and ATR-based
position sizing.

Supported markets:
- BTC
- ETH
- SOL

The strategy evaluates closed 4-hour candles while
checking market conditions every 15 minutes.

## 2. Strategy Configuration

| Parameter | Value |
|---|---|
| Candle timeframe | 4h |
| Evaluation interval | 15 minutes |
| Fast EMA | 8 |
| Slow EMA | 21 |
| Momentum confirmation | Enabled |
| RSI confirmation | Enabled |
| ATR risk adjustment | Enabled |
| Base target | 0.20x |
| Absolute target cap | 1.00x |
| Current formula maximum | 0.34x |
| Mandatory minimum target | None |
| Neutral signal behavior | HOLD |
| Execution mode | Direct trading |

## 3. Strategy Rationale

EMA8 and EMA21 provide directional trend information.

RSI and Momentum provide additional confirmation
of market direction and movement strength.

ATR-based sizing adjusts exposure according to
market volatility rather than forcing a fixed
position size across all market conditions.

The strategy retains its original indicator
combination while improving consistency between
live execution and historical evaluation.

## 4. Changes from the Previous Version

| Component | Previous | Updated |
|---|---|---|
| Live candle timeframe | 1m | 4h |
| Backtest timeframe | 4h | 4h |
| Evaluation interval | 15m | 15m |
| Position sizing | ATR-based risk | Flexible target sizing |
| Mandatory sizing floor | None | None |
| Neutral decision | Previous mapping | HOLD |
| Automated strategy tests | Not available | Added |
| Execution | Direct trading | Direct trading |

The live strategy and historical evaluation now
use the same candle timeframe.

The original EMA, RSI and Momentum characteristics
are retained.

## 5. Risk Management

The base target is 0.20x.

The absolute per-market exposure cap is 1.00x.
The current sizing formula has a reported maximum
of 0.34x under its existing parameters.

Position sizes below 0.10x are permitted.

No mandatory minimum exposure is imposed when
market conditions justify a smaller target.

Neutral signals preserve existing exposure rather
than automatically generating unnecessary exits.

The absolute exposure cap is a safety boundary,
not a required trading target.

## 6. Market Data Integrity

The updated strategy is designed to use closed
4-hour candles.

Unsupported candle intervals are rejected.

Insufficient or invalid market data must not
generate a new directional order.

Live execution and historical evaluation should
use consistent candle handling to reduce
timeframe-related discrepancies.

## 7. Deterministic Strategy Validation

Previously reported test results:

| Test | Reported result |
|---|---|
| Reject 1-minute candles | PASS |
| Reject 5-minute candles | PASS |
| Insufficient candle history | PASS |
| Invalid market data | PASS |
| Neutral signal preserves exposure | PASS |
| LONG and SHORT target mapping | PASS |
| Maximum target enforcement | PASS |
| Targets below 0.10x permitted | PASS |

Reported total: 8/8 passed.

These results refer to the previous local validation
report and have not been independently rerun for
this document revision.

TypeScript syntax validation: previously reported
as passed.

Full-project TypeScript type checking: pending.

## 8. Historical Backtest Methodology

Proposed evaluation dataset:
- Source: Hyperliquid historical market data
- Markets: BTC, ETH and SOL
- Timeframe: closed 4-hour candles
- November 2026 evaluation window
- December 2026 evaluation window

The baseline and updated strategies should be
evaluated using identical historical data,
execution assumptions and transaction costs.

The replay should avoid look-ahead bias and use
only information available at the decision time.

Metrics to record:
- Net return
- Maximum drawdown
- Number of target changes
- Trading frequency
- Transaction costs
- Final simulated equity

## 9. Historical Backtest Results

| Period | Market | Return | Max drawdown | Target changes |
|---|---|---|---|---|
| Nov 2026 | BTC | Pending | Pending | Pending |
| Nov 2026 | ETH | Pending | Pending | Pending |
| Nov 2026 | SOL | Pending | Pending | Pending |
| Dec 2026 | BTC | Pending | Pending | Pending |
| Dec 2026 | ETH | Pending | Pending | Pending |
| Dec 2026 | SOL | Pending | Pending | Pending |

Historical replay results have not yet been
verified for the updated strategy.

No profitability or drawdown improvement is
claimed without measured evidence.

## 10. Baseline Comparison

The primary structural improvements are:

- Consistent 4-hour candle usage.
- Flexible volatility-adjusted exposure.
- No mandatory minimum target.
- Reduced unnecessary neutral-signal exits.
- Automated validation of target mapping.
- Preservation of the original indicator design.

Quantitative performance comparison remains
pending historical replay.

## 11. Practice and Live Validation

| Market | Practice result |
|---|---|
| BTC | Pending |
| ETH | Pending |
| SOL | Pending |

Local strategy tests are not equivalent to
completed Arena Garage Practice Laps.

Live order acceptance, heartbeat reliability
and workflow handover require separate validation.

## 12. Execution Architecture

The Racer operates directly through a single
trading workflow.

Monitor-only mode is not required.

The updated configuration supports RACER_KEY
and legacy AGENT_KEY compatibility.

Market conditions are evaluated every 15 minutes.

The trading timeframe remains 4 hours regardless
of the evaluation frequency.

## 13. Known Limitations

- Historical profitability is not yet verified.
- Funding and slippage require explicit modeling.
- Live fills may differ from simulated execution.
- Position targets are stored in process memory.
- Workflow restarts may repeat existing targets.
- Full-project type checking remains pending.
- Arena Quality Check has not been verified.
- Historical performance does not guarantee
  future trading results.

## 14. Conclusion

The updated ESANLAN2X strategy establishes a
consistent 4-hour evaluation framework while
retaining its original EMA, RSI and Momentum
characteristics.

Flexible sizing, neutral-position preservation
and deterministic validation improve the
structural consistency of the implementation.

Further historical replay and Arena practice
validation are required before drawing
quantitative performance conclusions.
