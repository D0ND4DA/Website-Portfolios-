# NQ / MNQ Regime + Momentum System (Pine Script v6)

A TradingView system for NQ / MNQ futures. It detects the market regime on
**5-minute** data and executes on a **15-second** chart.

| File | What it is |
|---|---|
| `nq_regime_momentum_indicator.pine` | `indicator()`: regime background, plots, markers, dashboard, alerts, and a virtual trade engine that tracks P&L and prop-account limits |
| `nq_regime_momentum_strategy.pine` | `strategy()` with the same logic, for backtesting. Orders go through `strategy.entry` / `strategy.exit` |
| `build_strategy.py` | Regenerates the strategy from the indicator's shared core |
| `README.md` | This document |

The two scripts share one **core** (inputs, Modules 1–5, sizing helpers). It
sits between the `SHARED-CORE-BEGIN` and `SHARED-CORE-END` markers and is
byte-identical in both files: only the broker engine (Module 6 execution),
the visuals and the alerts differ. If you edit the core in one file, copy it
to the other: running `python3 build_strategy.py .` in this folder regenerates the strategy from the indicator's core.

> **Status:** written for Pine v6 and checked statically: indentation,
> declared identifiers, the core identical in both files, and no v5-only
> syntax. It has **not** been compiled in TradingView's Pine Editor yet,
> because no compiler is available outside TradingView. The first time you
> paste each file, read the editor's console. If any line errors or warns,
> the cause will be a small syntax detail, not the design.

---

## 1. How to use it

1. Open an **NQ1! or MNQ1!** chart (or a specific contract) on the **15S**
   timeframe. Seconds charts need a TradingView plan that includes them.
2. Add the indicator. Set **Instrument point value** to MNQ or NQ to match
   the chart.
3. Read the dashboard (top right). Wait until **Data ready = yes**, and until
   **Profile sessions** reaches at least the *Min sessions* input. See
   *Limitations → history* below.
4. Create alerts:
   * **Any alert() function call**: one alert gets every event (regime
     change, setup armed, entry) as complete JSON. This is the best choice
     for webhooks.
   * Or choose a specific `alertcondition` (Regime change, Setup armed
     LONG/SHORT, Entry LONG/SHORT). Entry templates fill in entry, stop,
     target and contracts through the hidden `Alert …` plots.
5. Backtest with the strategy file on the same chart. Use the backtest
   window inputs for in-sample / out-of-sample splits (section 6).

Example entry payload:

```json
{"event":"entry","symbol":"MNQ1!","side":"long","entry":21534.25,"stop":21510.75,"target":21581.25,"contracts":4,"regime":"TREND_UP"}
```

`entry` is the close of the trigger bar. The order is assumed to fill at the
next bar's open, so the live fill will differ by up to one 15-second bar.

---

## 2. How it works

### No repainting

* **One `request.security()` call** evaluates `f_analysis()` on the
  analysis timeframe. Every returned value is `x[1]`, combined with
  `barmerge.lookahead_on`. At any 15s bar, the 5m values are those of the
  **last fully closed** 5m bar. They change on the first 15s bar after a 5m
  close, in history and in real time alike.
* Everything that decides something on the 15s chart (arming bookkeeping,
  triggers, fills, exits, alerts) runs only on **confirmed** bars
  (`barstate.isconfirmed`, `alert.freq_once_per_bar_close`). The strategy
  also uses `calc_on_every_tick = false`.
* No centered or zero-lag filters, no `ta.pivothigh`-style look-forward, no
  `lookahead_on` without `[1]`. The Kalman filter is a forward (causal)
  filter only, with no smoother pass.
* The time-of-day profile normalizes each bar by the profile **before**
  that bar is added, so a bar never normalizes itself.

### Module 1: trading day and time-of-day volatility

* **Session filter is a toggle** (*Use trading session*, default **off**).
  Whichever mode is active defines the trading day: the VWAP and
  opening-range anchor, the vol profile slots, the entry window and the
  daily flatten.
  * **Off**: no session filter. The trading day is the full **CME Globex
    day, 18:00–17:00 ET**, and entries are allowed whenever the market is
    open. Positions are flattened before the 17:00 maintenance break. Use a
    chart with extended-hours (ETH) data, such as NQ1! with the default
    settings.
  * **On**: the *Trading session* input (default 09:30–16:00 ET, NQ RTH) is
    the trading day. Entries are only taken inside it, bars outside it are
    ignored by every statistic, and positions are flattened before it ends.
* **Slots**: the trading day is split into analysis-timeframe slots (5m gives
  276 slots with the session off, 78 for RTH). For each slot, a ring buffer keeps |log return| for the last *N*
  days ("sessions" in the inputs), with a running sum, so each update costs
  O(1).
* `tod_vol` = the mean |r| of the bar's slot. Until a slot has *Min
  sessions* samples, the all-slot mean |r| is used instead.
* **`r_norm = r / tod_vol`**, winsorized at ±*Clip*. Every regime module
  uses `r_norm`.
* The first bar of each trading day uses `log(close/open)`, so the
  overnight, maintenance-break and weekend gaps never enter the statistics.
* The opening range is the first *OR minutes* of the trading day: after
  09:30 with the RTH session on, after 18:00 ET with it off.

### Module 2: regime detection (all on r_norm)

| Detector | Calculation | Reads as |
|---|---|---|
| a) Variance ratio | Lo–MacKinlay with overlapping q-sums: `Var(Σq r) / (q·Var(r))` over *window* bars | >1 trending, <1 mean-reverting |
| b) Efficiency ratio | `|Σ r| / Σ|r|` over *length* | 0 = noise, 1 = straight line |
| c) Spectral ratio | Direct DFT of the last *N* r_norm values, demeaned and Hann-windowed. Mean power per bin in the low band (periods ≥ *low*) divided by mean power per bin in the high band (periods ≤ *high*). Trig tables are precomputed; only bins inside the two bands are computed | ≈1 white noise, >1 low-frequency (trend) power |
| d) Vol regime | Short/long sample stdev of r_norm (10/60), plus the percentile rank of short vol over the last *N sessions × slots* values | High = vol expansion |
| e) CUSUM | `S+ = max(0, S+ + r − k)`, `S− = max(0, S− − r − k)`. It flags a break when either exceeds *h*, then resets both | A change point |

**Scoring rule.** Each detector casts a vote in [−1, 1]:

```
vVR = clamp((VR − 1) / vrScale)
vER = clamp((ER − erMid) / erScale)
vSP = clamp(ln(spectral) / spScale)
trendScore = (wVR·vVR + wER·vER + wSP·vSP) / (wVR + wER + wSP)
highVol    = volRatio > volRatHi  OR  volPct > volPctHi
```

**Candidate state**, in order of precedence:

1. `trendScore ≥ trendTh` gives **TREND_UP** if the Kalman slope ≥ 0,
   otherwise **TREND_DOWN**.
2. Otherwise, `highVol` gives **HIGH_VOL_CHOP**.
3. Otherwise, `trendScore ≤ mrTh` gives **MEAN_REVERT**.
4. Otherwise (the neutral band): keep the current state. If the current
   state is CHOP (vol has calmed) or WARMUP, switch to MEAN_REVERT.

**Hysteresis.** A candidate that differs from the current state must repeat
on *Bars a new state must persist* consecutive confirmed 5m session bars.
A **CUSUM break resets that counter to 0**. The dashboard shows a pending
switch as `→ STATE n/3`.

### Module 3: momentum

* **Kalman local linear trend**. State `[level, slope]`, `F = [[1,1],[0,1]]`,
  `H = [1,0]`. Measurement noise `R` and the process noise for level and
  slope are inputs, expressed as multiples of ATR². That keeps them
  unit-free as NQ's price level and volatility change. Outputs: filtered
  level (plotted), slope (points per 5m bar), and **slope z** = slope / RMS
  of the slope over the lookback. This is a zero-mean z-score: it measures
  how large the slope is relative to its recent dispersion, without
  subtracting a mean that would itself be trend-biased.
* **TSMOM z** = Σ r_norm over N bars / (σ_long · √N).
* **Session VWAP** with volume-weighted ±1σ / ±2σ bands, plus the VWAP slope
  in ATR per bar. It is computed on the 5m data (for arming) and on the 15s
  chart (for triggers and plots), with the same function and anchor.
* **Opening range**: the high and low of the first *OR minutes*. The
  breakout state (+1 above ORH, −1 below ORL, 0 inside) appears on the
  dashboard. The OR is for information only and is not an entry filter.

### Module 4: setups (armed when a 5m bar closes)

| Regime | Arms | Trigger family |
|---|---|---|
| TREND_UP | long when slope z > *th*, TSMOM z > 0 and 5m close > VWAP | trend |
| TREND_DOWN | the mirror image | trend |
| MEAN_REVERT | short when the 5m close ≥ VWAP + *k*σ, long when ≤ VWAP − *k*σ. Target: VWAP | fade |
| HIGH_VOL_CHOP | nothing, unless *HIGH_VOL_CHOP behaviour = Allow fades at reduced size* (fade rules × *Chop size multiplier*) | fade |

A setup expires after *N* 5m bars without a trigger. By default it is also
cancelled when the regime changes. A trigger consumes the setup.

### Module 5: execution (15s, confirmed bars)

* **Trend trigger**: a pullback to the fast EMA (the bar touches the EMA and
  closes back on the setup side), **or** a VWAP reclaim (close crosses the
  15s VWAP in the setup direction). Each can be switched off.
* **Fade trigger**: the close crosses the fast EMA in the setup direction.
  A VWAP reclaim makes no sense when VWAP is the target. A fade also needs
  reward/risk to VWAP ≥ *min R:R*.
* **Order-flow confirmation**: the sum of bar delta over the last *N* chart
  bars must have the trade's sign. **Method in use** (shown on the dashboard):
  * *Lower-TF up/down volume* (default): `request.security_lower_tf` at 1S.
    Delta = Σ volume · sign(close − open) over the intrabars. On any bar
    where no intrabars come back, the script falls back to CLV.
  * *CLV*: volume · ((C−L) − (H−C)) / (H−L) on the 15s bar.
  * True bid/ask delta (footprint) is **not** used; see section 7.
* No entries outside the trading day (only possible with the session on),
  in its first *N* minutes or in its last *N* minutes. Positions are
  flattened *N* minutes before it closes.

### Module 6: risk and position sizing

* **Stop** = *Stop × 5m ATR(14)*, rounded up to a tick. The ATR is a
  session-only Wilder ATR on the analysis timeframe; it never comes from
  15s bars.
* **Target**: trend trades use *R multiple × stop*. Fades target the VWAP
  level at trigger time.
* **Trailing stop** (optional): once the trade is up *+activation R*, the
  stop trails at *Trail × 5m ATR* (fixed at entry). The target stays active.
* **Contracts** = `floor(budget / (stop_points × point_value))`, capped at
  *Max contracts* and multiplied by the chop multiplier when one applies.
  `budget` = risk per trade, or, when *Shrink size to fit* is on,
  `min(risk per trade, remaining daily-loss room, remaining DD room)`. A
  size below 1 means the trade is skipped, and the dashboard says why.
* **Limits**, with the one that is hit shown on the dashboard (`HALT: …`):
  * *Daily loss*: realized + open P&L ≤ −limit.
  * *Max trades per day*.
  * *DD buffer*: equity (closed + open) within *buffer* $ of
    `closed-equity high-water mark − trailing max DD`.
  * If *Flatten when the daily loss or DD buffer is hit* is on, an open
    position is closed at the bar close when a limit is hit.
  * Daily counters reset at the exchange trading-day boundary
    (`timeframe.change("D")`, 18:00 ET for CME futures).

### Module 7: visuals and alerts

* The background is tinted by regime, with a legend at the bottom left.
* Plots: Kalman level (5m, stepped), 15s VWAP ± 1σ / ± 2σ, OR high/low, and
  the active stop and target.
* Markers: `arm` triangles (setup armed), `L` / `S` labels (entry trigger),
  ✕ (stop or trailing stop hit), ◆ (target hit), ■ (flattened).
* Dashboard: regime (+ pending switch), bars in regime, trend score, VR, ER,
  spectral ratio, vol ratio and percentile, CUSUM status, slope z, TSMOM z,
  VWAP slope, OR state, armed setup, order-flow method and delta, stop and
  contracts, position, day P&L vs limit, trades vs max, DD room, status or
  halt reason, profile depth, and data readiness.

---

## 3. Every input

### 1 · Timeframes
| Input | Default | Meaning |
|---|---|---|
| Analysis timeframe | 5 | The timeframe every regime and momentum module runs on. It must be ≥ the chart timeframe. |

### 2 · Trading session / day
| Input | Default | Meaning |
|---|---|---|
| Use trading session | off | Off: the trading day is the full Globex day, 18:00–17:00 America/New_York (no session filter). On: the session below is the trading day |
| Trading session | 0930-1600 | Session in `HHMM-HHMM` (used only when the toggle is on) |
| Session timezone | America/New_York | Timezone for the session (used only when the toggle is on) |
| Skip first N minutes after the open | 5 | No entries this long after the session start, or after 18:00 ET with the session off |
| No new entries in the last N minutes | 10 | Entry cut-off before the session end, or before 17:00 ET with the session off |
| Flatten N minutes before the close | 1 | Forced exit before the session end, or before 17:00 ET with the session off (0 = first bar after the close) |

### 3 · Time-of-day vol profile
| Input | Default | Meaning |
|---|---|---|
| Profile lookback (sessions) | 20 | N sessions per slot |
| Min sessions before a slot's profile is used | 5 | Use the all-slot mean below this |
| Clip \|r_norm\| at | 8 | Winsorization level |

### 4a–4e · Regime detectors
| Input | Default | Meaning |
|---|---|---|
| VR window / VR aggregation q | 60 / 4 | Variance ratio |
| Efficiency ratio length | 20 | ER |
| Spectral window N | 64 | DFT length (16–128) |
| Low band: periods ≥ | 16 | Trend band |
| High band: periods ≤ | 4 | Noise band |
| Short / long realized-vol length | 10 / 60 | Vol ratio |
| Vol percentile lookback (sessions) | 20 | Percentile rank window = sessions × slots |
| High-vol: short/long ratio > | 1.5 | High-vol flag |
| High-vol: percentile > | 80 | High-vol flag |
| CUSUM drift k / threshold h | 0.5 / 5.0 | In r_norm units (E\|r_norm\| ≈ 1) |

### 4f · Scoring & hysteresis
| Input | Default | Meaning |
|---|---|---|
| Weight: VR / ER / spectral | 1 / 1 / 1 | Vote weights |
| VR scale | 0.5 | VR vote = (VR−1)/scale |
| ER midpoint / ER scale | 0.30 / 0.20 | ER vote = (ER−mid)/scale |
| Spectral scale | 1.5 | Vote = ln(ratio)/scale |
| Trend if score ≥ | 0.25 | Trend threshold |
| Mean-revert if score ≤ | −0.10 | MR threshold (the band between the two holds the state) |
| Bars a new state must persist | 3 | Hysteresis |

### 5a–5b · Momentum
| Input | Default | Meaning |
|---|---|---|
| Measurement noise R (× ATR²) | 1.0 | Higher = smoother level |
| Process noise, level (× ATR²) | 0.05 | Higher = level follows price faster |
| Process noise, slope (× ATR²) | 0.002 | Higher = slope reacts faster |
| Slope z-score lookback | 60 | RMS window for slope z |
| TSMOM lookback N | 12 | Bars |
| VWAP slope lookback | 3 | Bars |
| Opening range (minutes) | 15 | OR length |

### 6 · Setups
| Input | Default | Meaning |
|---|---|---|
| Trend: Kalman slope z > | 1.0 | Arming threshold (mirrored for shorts) |
| Fade: VWAP band (σ) | 2.0 | Fade band (also the outer plotted band) |
| Setup expires after N 5m bars | 3 | Expiry |
| Cancel armed setup on regime change | on | |
| HIGH_VOL_CHOP behaviour | No new trades | Or allow fades at reduced size |
| Chop size multiplier | 0.5 | Size factor in chop |

### 7–8 · Execution & order flow
| Input | Default | Meaning |
|---|---|---|
| 15s fast EMA length | 20 | Pullback / fade-trigger EMA |
| Trend trigger: pullback / VWAP reclaim | on / on | Trigger types |
| Fade: min reward/risk to VWAP | 1.0 | Fade filter |
| Order-flow method | Lower-TF up/down volume | Or CLV |
| Lower timeframe for order flow | 1S | Intrabar timeframe |
| Delta sum length | 4 | Chart bars summed |
| Require delta in the trade direction | on | Confirmation on/off |

### 9 · Risk & sizing
| Input | Default | Meaning |
|---|---|---|
| Instrument point value | MNQ ($2/pt) | NQ = $20/pt |
| 5m ATR length | 14 | Session-only Wilder ATR |
| Stop = × 5m ATR | 1.5 | |
| Trend target (R) | 2.0 | |
| Trailing stop / activation R / distance × ATR | on / 1.0 / 1.0 | |
| Risk per trade ($) | 200 | |
| Max contracts | 10 | |
| *(indicator only)* Commission per contract per side | 0.85 | For the virtual P&L |
| *(indicator only)* Slippage ticks | 1 | Applied to market entries, stops and flattens |

### 10 · Prop-account limits
| Input | Default | Meaning |
|---|---|---|
| Daily loss limit ($) | 500 | Realized + open |
| Max trades per day | 4 | |
| Trailing max drawdown ($) | 2000 | High-water mark to failure level |
| Trailing-drawdown buffer ($) | 500 | Stop this far above the failure level |
| Shrink size to fit remaining room | on | |
| Flatten when daily loss / DD buffer is hit | on | |
| *(indicator only)* Account start balance | 50,000 | For the DD math (the strategy uses `initial_capital`) |

### 11 · Visuals
Toggles for the background, dashboard, legend, Kalman, VWAP, OR and markers, plus:

| Input | Default | Meaning |
|---|---|---|
| Kalman gradient: 5m open vs Kalman | on | Colours the Kalman line by where the current 5m bar **opened** relative to the Kalman level: bear colour below, grey at the level, bull colour above |
| Gradient full strength at (× 5m ATR) | 1.0 | Distance at which the colour is fully saturated |
| Open above / below Kalman colours | lime / red | Gradient end colours |
| Fill between 5m open and Kalman | on | Draws the 5m open as a step line and fills the gap with the same gradient (faded) |

The 5m open is the open of the first 15s bar of each 5m period, so it is known when the bar opens (no lookahead). It is compared with the Kalman estimate from the last closed 5m bar, which is the latest estimate available at that moment. The colour is fixed for the whole 5m bar and does not repaint.

### 12 · Backtest window (strategy only)
| Input | Default | Meaning |
|---|---|---|
| Window start / end | 2024-01-01 / 2099-01-01 | No entries outside the window |
| In-sample / out-of-sample split | 2025-07-01 | Split date |
| Sample to trade | All | All / In-sample only / Out-of-sample only |

### Strategy properties (Settings → Properties)
`initial_capital` 50,000 · commission **$0.85 per contract per side** (MNQ;
use about $2.25–2.80 for NQ) · slippage **1 tick** · pyramiding **0** ·
`margin_long/short = 0`, because futures margin is not modeled as % of
notional · orders fill at the next bar's open.

---

## 4. Known limitations

* **History depth.** A 15S chart covers only a few days to a few weeks,
  depending on your plan. The 5m data pulled with `request.security` covers
  roughly the same time span as the chart. The default 20-session profile
  and the 20-session vol percentile may therefore never fill completely.
  The dashboard shows **Profile sessions** for the current slot. To get
  more depth, lower *Profile lookback* and *Vol percentile lookback*, or
  load more history (scroll back, or use Bar Replay). To research the
  regime layer on its own over long periods, put the indicator on a **5m
  chart** (analysis timeframe = 5). Entries then happen on 5m bars, which
  is useful for studying regimes but is not the intended execution.
* **Warm-up.** Regimes need `max(VR window, ER, spectral N, long vol,
  TSMOM)` = 64 trading-day bars: about 5½ hours with the session off, or
  about one RTH day with the RTH session on.
* **Fills.** Both scripts fill market entries at the next bar's open. Within
  a bar where both the stop and the target could be hit, the indicator
  assumes the stop. TradingView's broker emulator makes its own intrabar
  assumption, so the indicator's virtual P&L and the strategy's results can
  differ slightly.
* **Trailing stop display.** The strategy draws only the initial stop and
  target. Its trailing stop is managed by `strategy.exit` and is visible in
  the List of Trades.
* **Order flow is approximate.** See section 7.
* **No news filter.** Entries are not blocked around scheduled releases (CPI,
  10:00 data, FOMC). Disable the system manually on event days if needed.
* **Continuous contracts** (NQ1!) roll. A back-adjusted series (NQ1! with
  *Settings → Symbol → Adjust for contract changes*) avoids false gaps.
* **Commission defaults** are ballpark figures. Replace them with your
  broker's all-in rate.
* **Not compiled here.** See the status note at the top.

---

## 5. Pine limits respected

* **One** `request.security` call (a 28-value tuple) and **one**
  `request.security_lower_tf` call.
* No `ta.*` call runs over thousands of bars. Long windows are kept in
  **fixed-size arrays**: r_norm ≤ 240, vol percentile ≤ 30 days × 276 slots
  = 8,280 values at 5m, TOD profile = slots × days ≤ 288 × 60 = 17,280
  elements (the array limit is 100,000).
* The heaviest loop is the DFT: about (bins in band) × N = 21 × 64 ≈ 1.3k
  multiply-adds per **5m bar**, using precomputed trig and Hann tables. The
  percentile loop is ≤ 8,280 iterations per 5m bar (5,520 at the default 20
  days). No loop runs per 15s bar.
* The largest history reference is `[1]` (`max_bars_back = 500` is
  declared anyway).
* Every function with history references or `var` state (`f_sessInfo`,
  `f_vwap`, `ta.*`) is called on every bar at the top level. Only pure
  array helpers are called inside conditions, which avoids the "should be
  called on each calculation" warning.
* 22 plot-type calls (the limit is 64). No labels or lines are used, so there is
  no object garbage collection to manage.

---

## 6. Walk-forward testing

1. Pick a block of history. Set *Sample to trade = In-sample only* and tune
   a **small** number of inputs: trend and MR thresholds, slope-z
   threshold, stop multiple. Leave everything else at the defaults.
2. Switch to *Out-of-sample only* **without touching anything else**, and
   record the results. Do this once; re-tuning after seeing out-of-sample
   results turns them into in-sample results.
3. Roll forward: move the split date by one OOS block (for example 1 month),
   re-tune on the trailing IS window, and test the next block. Join the OOS
   blocks together and judge **those** results.
4. Prefer parameter regions where neighbouring values also work over single
   sharp optima. Report the trade count. A 15s system with fewer than about
   100 OOS trades is not statistically meaningful.
5. Because seconds-chart history is short (section 4), serious walk-forward
   work should run in Python on exported tick or 1s data (section 7), with
   Pine kept as the execution and alert layer.

---

## 7. What Pine can't do faithfully, and what was used instead

| Ideal | Pine limitation | Approximation here | Doing it properly (Python) |
|---|---|---|---|
| **HMM / Markov-switching regime model** | No matrix-heavy EM fitting or forward-backward over long histories within the execution limits, and smoothed state probabilities use future data (they repaint) | A transparent weighted vote of VR / ER / spectral, a vol gate, hysteresis and CUSUM resets | `hmmlearn.GaussianHMM` or `statsmodels.tsa.MarkovRegression` on r_norm features. Fit on rolling windows and use only **filtered** (forward) probabilities, `predict_proba` on data up to t, never smoothed ones. |
| **FFT / full periodogram** | No FFT; loops are budgeted | A direct DFT on only the bins inside the two bands (≈21 of 32), with precomputed trig tables and a Hann window | `scipy.signal.welch` or a multitaper PSD (`spectrum`/`nitime`) on rolling windows; band powers via `numpy.fft.rfft`. |
| **True order-flow delta / footprint** | No bid/ask-classified tick data through the standard requests. TradingView's footprint data is limited to certain plans and APIs, so it was not relied on here to keep the scripts portable | Intrabar up/down volume from 1S bars (tick-rule proxy), with CLV as a fallback | Use exchange tick data (Databento MBO/trades, Rithmic, CQG) with the aggressor side flag; compute cumulative delta, imbalance and absorption per bar. |
| **Kalman smoother / MLE noise tuning** | A smoother uses future data; MLE over history is expensive | A forward filter only, with noise in ATR² units set by hand | Use `pykalman` or `statsmodels.UnobservedComponents` (local linear trend) and fit Q/R by maximum likelihood on training data; run the filter forward only for signals. |
| **Proper VR inference** | Lo–MacKinlay heteroskedasticity-robust z-statistics need extra moments | The raw VR ratio, with an overlapping-sum estimator and simple bias handling | `arch.unitroot.VarianceRatio(robust=True)` for z-stats and p-values. |
| **Exact percentile over a long history** | `max_bars_back` and loop costs | An array rank over the last sessions × slots values | `pandas.Series.rolling(...).rank(pct=True)` over any length. |
| **Realistic fills** | The broker emulator uses bar OHLC | Next-open fills, slippage ticks, stop-first assumption | Event-driven backtest on L1/L2 data (e.g. `nautilus_trader`, `hftbacktest`) with queue position and latency. |

---

## 8. Self-review checklist

- [x] **No repainting.** All 5m data goes through
  `request.security(..., f_analysis(), lookahead = barmerge.lookahead_on)`,
  where every returned value is `x[1]` (the last closed bar). No centered
  filters, smoothers or future references. Decisions run on confirmed bars;
  alerts fire once per bar close; strategy orders fill on the next bar.
- [x] **No self-normalization.** A bar's tod_vol is read before that bar is
  added to the profile.
- [x] **Stops from 5m ATR only.** `stopPts` uses `aATR` from the security
  call. No 15s range is used.
- [x] **Optional session filter, skip-open and end-of-day cut-off** gate
  every entry. Positions are flattened before the trading day closes.
- [x] **Limits respected.** One security call, one lower-timeframe call,
  bounded arrays, about 1.3k-operation DFT loops only on 5m bars,
  history references ≤ [1], and history-dependent functions called on every
  bar.
- [x] **Every input is grouped** (`group =`) and documented in section 3.
- [x] **Every calculation is commented** in the source.
- [x] **Indicator and strategy share an identical core**, checked by
  diffing the marked blocks.
- [x] **Static checks.** 4-space indentation, every identifier declared, no
  v5-only syntax (`transp`, `when =`, `study`).
- [ ] **Compile-clean in the TradingView Pine Editor.** Not yet verified
  (see the status note). Paste each file and confirm there are no errors
  and no warnings before relying on it.
