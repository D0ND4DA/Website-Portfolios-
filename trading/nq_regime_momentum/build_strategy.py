#!/usr/bin/env python3
# Usage: python3 build_strategy.py <folder containing the indicator>
"""Builds nq_regime_momentum_strategy.pine from the indicator's shared core.

The indicator is the source of truth for every analysis / setup / trigger
calculation. This script copies the block between SHARED-CORE-BEGIN and
SHARED-CORE-END verbatim, swaps the indicator-only inputs for the strategy's
backtest inputs, and appends the strategy's broker engine, visuals and alerts.
"""
import pathlib, sys

d = pathlib.Path(sys.argv[1])
src = (d / "nq_regime_momentum_indicator.pine").read_text()

head_end = src.index("// >>> SHARED-CORE-BEGIN")
core_begin = head_end
pause = src.index("// >>> SHARED-CORE-PAUSE")
resume = src.index("// >>> SHARED-CORE-RESUME")
core_end = src.index("// >>> SHARED-CORE-END") + len("// >>> SHARED-CORE-END")

header = '''//@version=6
// =============================================================================
//  NQ / MNQ REGIME + MOMENTUM SYSTEM  —  STRATEGY (backtest version)
//  Same logic as nq_regime_momentum_indicator.pine: the block between the
//  SHARED-CORE markers is identical in both files. Only the broker engine
//  (strategy.* orders instead of the virtual engine) differs.
//
//  Commission and slippage are set in strategy() below and can be changed
//  in Settings > Properties. Defaults: $0.85 per contract per side (MNQ,
//  all-in retail ballpark; use ~$2.25-2.80 for NQ) and 1 tick of slippage.
//  NON-REPAINTING: see the indicator header. Orders are placed only on
//  confirmed bars and fill at the next bar's open (process_orders_on_close
//  = false), stops and targets are strategy.exit() orders.
// =============================================================================
strategy("NQ Regime Momentum Strategy (5m regime / 15s execution)", shorttitle = "NQ-RM-S", overlay = true, pyramiding = 0, initial_capital = 50000, default_qty_type = strategy.fixed, default_qty_value = 1, commission_type = strategy.commission.cash_per_contract, commission_value = 0.85, slippage = 1, calc_on_every_tick = false, process_orders_on_close = false, margin_long = 0, margin_short = 0, max_bars_back = 500)

'''

strategy_inputs = '''// >>> SHARED-CORE-PAUSE  (file-specific inputs follow)

// ─── Inputs: strategy-only backtest window ──────────────────────────────────
const string G_BT  = "12 · Backtest window (strategy only)"
const string M_ALL = "All dates in window"
const string M_IS  = "In-sample only (before split)"
const string M_OOS = "Out-of-sample only (from split)"
i_btStart = input.time(timestamp("01 Jan 2024 00:00 -0500"), "Window start", group = G_BT)
i_btEnd   = input.time(timestamp("01 Jan 2099 00:00 -0500"), "Window end", group = G_BT)
i_btSplit = input.time(timestamp("01 Jul 2025 00:00 -0400"), "In-sample / out-of-sample split", group = G_BT)
i_btMode  = input.string(M_ALL, "Sample to trade", options = [M_ALL, M_IS, M_OOS], group = G_BT, tooltip = "Tune on in-sample, then switch to out-of-sample without changing any other input. See the README section on walk-forward testing.")

'''

tail = r'''

// Entries are allowed only inside the selected backtest sample
inRange = time >= i_btStart and time < i_btEnd and (i_btMode == M_ALL or (i_btMode == M_IS ? time < i_btSplit : time >= i_btSplit))

// =============================================================================
//  MODULE 6: STRATEGY ENGINE
//  P&L and limits come from the strategy's own accounting (commission and
//  slippage included), so the backtest enforces exactly what it reports.
// =============================================================================
var float dayStartNet = 0.0
var int   tradesToday = 0
var float peakEq      = strategy.initial_capital
var float posRisk     = na
var float posTgtAbs   = na
var int   posType     = 0
var string lastSkip   = ""

bool  evFlat  = false
bool  evTrigL = false
bool  evTrigS = false
float trigEntry = na
float trigStop  = na
float trigTgt   = na
int   trigQty   = 0

if newDay
    dayStartNet := strategy.netprofit
    tradesToday := 0

// ── account limits from the strategy's accounting
realToday = strategy.netprofit - dayStartNet
openPL    = strategy.openprofit
dayPL     = realToday + openPL
eqClosed  = strategy.initial_capital + strategy.netprofit
peakEq   := math.max(peakEq, eqClosed)
ddRoom    = eqClosed + openPL - (peakEq - i_maxDD) - i_ddBuf
dayRoom   = i_dayLoss + dayPL
hitDay    = dayPL <= -i_dayLoss
hitDD     = ddRoom <= 0
hitTrades = tradesToday >= i_maxTrades
haltReason = hitDay ? "DAILY LOSS" : hitDD ? "DD BUFFER" : hitTrades ? "MAX TRADES" : ""
posSize   = strategy.position_size

if barstate.isconfirmed
    // ── flatten at session end or when a hard limit is breached
    if posSize != 0 and (flattenNow or (i_flatLimit and (hitDay or hitDD)))
        strategy.close_all(comment = flattenNow ? "session end" : "limit: " + haltReason)
        evFlat := true

    // ── entry trigger: market order at the next bar's open with bracket exit
    if posSize == 0 and armDir != 0 and entryWindow and inRange and haltReason == "" and (trigL or trigS)
        float budget = i_fitRoom ? math.min(i_risk, dayRoom, ddRoom) : i_risk
        int q = int(math.floor(f_contracts(stopPts, budget) * armMult))
        float tgtAbs = armType == S_FADE ? vw15 : close + armDir * i_tgtR * stopPts
        bool rrOk = armType != S_FADE or (not na(vw15) and (vw15 - close) * armDir >= i_minRR * stopPts)
        if q >= 1 and rrOk
            string eid = armDir == 1 ? "L" : "S"
            strategy.entry(eid, armDir == 1 ? strategy.long : strategy.short, qty = q, comment = (armType == S_TREND ? "trend " : "fade ") + eid)
            // stop and trail are relative to the actual fill (ticks);
            // the fade target is the absolute VWAP level at trigger time
            float lossT = math.round(stopPts / tick)
            float trP   = i_useTrail ? math.round(i_trailAct * stopPts / tick) : na
            float trO   = i_useTrail ? math.max(1, math.round(trailOff / tick)) : na
            if armType == S_FADE
                strategy.exit("X" + eid, eid, loss = lossT, limit = tgtAbs, trail_points = trP, trail_offset = trO)
            else
                strategy.exit("X" + eid, eid, loss = lossT, profit = math.round(i_tgtR * stopPts / tick), trail_points = trP, trail_offset = trO)
            tradesToday += 1
            posRisk   := stopPts
            posTgtAbs := tgtAbs
            posType   := armType
            evTrigL   := armDir == 1
            evTrigS   := armDir == -1
            trigEntry := close
            trigStop  := close - armDir * stopPts
            trigTgt   := tgtAbs
            trigQty   := q
            armDir    := 0
            lastSkip  := ""
        else
            lastSkip := q < 1 ? "size < 1 contract" : "fade R:R too small"

// Prospective size for the dashboard
dashBudget = i_fitRoom ? math.min(i_risk, dayRoom, ddRoom) : i_risk
dashQty    = f_contracts(stopPts, dashBudget)

// Initial bracket levels of the open position (trailing moves are not drawn)
posDirNow = posSize > 0 ? 1 : posSize < 0 ? -1 : 0
stopLine  = posDirNow != 0 ? strategy.position_avg_price - posDirNow * posRisk : na
tgtLine   = posDirNow != 0 ? (posType == S_FADE ? posTgtAbs : strategy.position_avg_price + posDirNow * i_tgtR * posRisk) : na

// =============================================================================
//  MODULE 7: VISUALS
// =============================================================================
rgCol = f_regColor(rg)
bgcolor(i_showBg ? color.new(rgCol, 88) : na, title = "Regime background")

pKal   = plot(i_showKal ? aKL : na, "Kalman level (5m)", color = kalLineCol, linewidth = 2, style = plot.style_stepline)
pOpen5 = plot(i_showKal and i_kalFill ? open5 : na, "5m open", color = color.new(color.gray, 60), style = plot.style_stepline)
fill(pKal, pOpen5, color = i_showKal and i_kalFill ? kalFillCol : na, title = "5m open vs Kalman fill")
plot(i_showVwap and cInS ? vw15 : na, "VWAP (15s)", color = color.new(color.white, 0), linewidth = 2, style = plot.style_linebr)
plot(i_showVwap and cInS ? vw15 + vsd15 : na, "VWAP +1σ", color = color.new(color.gray, 30), style = plot.style_linebr)
plot(i_showVwap and cInS ? vw15 - vsd15 : na, "VWAP -1σ", color = color.new(color.gray, 30), style = plot.style_linebr)
plot(i_showVwap and cInS ? vw15 + i_mrBand * vsd15 : na, "VWAP +2σ", color = color.new(color.fuchsia, 20), style = plot.style_linebr)
plot(i_showVwap and cInS ? vw15 - i_mrBand * vsd15 : na, "VWAP -2σ", color = color.new(color.fuchsia, 20), style = plot.style_linebr)
plot(i_showOR and cInS and cMin >= i_orMin ? aORH : na, "OR high", color = color.new(color.aqua, 0), style = plot.style_linebr)
plot(i_showOR and cInS and cMin >= i_orMin ? aORL : na, "OR low", color = color.new(color.aqua, 0), style = plot.style_linebr)
plot(stopLine, "Initial stop", color = color.new(color.red, 0), style = plot.style_linebr, linewidth = 2)
plot(tgtLine, "Target", color = color.new(color.lime, 0), style = plot.style_linebr, linewidth = 2)

plotshape(i_showMarks and evArm and armDir == 1, "Setup armed long", shape.triangleup, location.belowbar, color.new(color.teal, 40), size = size.tiny, text = "arm")
plotshape(i_showMarks and evArm and armDir == -1, "Setup armed short", shape.triangledown, location.abovebar, color.new(color.red, 40), size = size.tiny, text = "arm")
plotshape(i_showMarks and evTrigL, "Entry trigger long", shape.labelup, location.belowbar, color.new(color.lime, 0), size = size.small, text = "L")
plotshape(i_showMarks and evTrigS, "Entry trigger short", shape.labeldown, location.abovebar, color.new(color.red, 0), size = size.small, text = "S")
plotshape(i_showMarks and evFlat, "Flattened", shape.square, location.abovebar, color.new(color.gray, 0), size = size.tiny)

// ─── Legend ─────────────────────────────────────────────────────────────────
var table legend = table.new(position.bottom_left, 1, 4, border_width = 1)
if i_showLeg and barstate.islast
    table.cell(legend, 0, 0, "TREND_UP", bgcolor = color.new(color.teal, 60), text_color = color.white, text_size = size.tiny)
    table.cell(legend, 0, 1, "TREND_DOWN", bgcolor = color.new(color.red, 60), text_color = color.white, text_size = size.tiny)
    table.cell(legend, 0, 2, "MEAN_REVERT", bgcolor = color.new(color.blue, 60), text_color = color.white, text_size = size.tiny)
    table.cell(legend, 0, 3, "HIGH_VOL_CHOP", bgcolor = color.new(color.orange, 60), text_color = color.white, text_size = size.tiny)

// ─── Dashboard ──────────────────────────────────────────────────────────────
f_row(table t, int r, string k, string v, color c) =>
    table.cell(t, 0, r, k, text_color = color.silver, text_size = size.small, text_halign = text.align_left)
    table.cell(t, 1, r, v, text_color = c, text_size = size.small, text_halign = text.align_right)

var table dash = table.new(position.top_right, 2, 22, bgcolor = color.new(color.black, 20), border_width = 1, border_color = color.new(color.gray, 70))
if i_showDash and barstate.islast
    string armTxt = armDir == 0 ? "none" : (armDir == 1 ? "LONG " : "SHORT ") + (armType == S_TREND ? "trend" : "fade") + " (" + str.tostring(armAge) + "/" + str.tostring(i_expire) + ")"
    string cuTxt  = aCuBrk ? "BREAK" : "S+ " + str.tostring(aCuP, "#.0") + " / S- " + str.tostring(aCuN, "#.0") + " (h " + str.tostring(i_cuH, "#.0") + ")"
    string pendTxt = aPendCnt > 0 ? " → " + f_regName(aPend) + " " + str.tostring(aPendCnt) + "/" + str.tostring(i_confirm) : ""
    f_row(dash, 0, "Regime", f_regName(rg) + pendTxt, rgCol)
    f_row(dash, 1, "Bars in regime", str.tostring(rgBars), color.white)
    f_row(dash, 2, "Trend score", str.tostring(aTScore, "#.00"), color.white)
    f_row(dash, 3, "Variance ratio", str.tostring(aVR, "#.00"), color.white)
    f_row(dash, 4, "Efficiency ratio", str.tostring(aER, "#.00"), color.white)
    f_row(dash, 5, "Spectral lo/hi", str.tostring(aSP, "#.00"), color.white)
    f_row(dash, 6, "Vol ratio / pctile", str.tostring(aVolRat, "#.00") + " / " + str.tostring(aVolPct, "#") + "%", color.white)
    f_row(dash, 7, "CUSUM", cuTxt, aCuBrk ? color.orange : color.white)
    f_row(dash, 8, "Kalman slope z", str.tostring(aKZ, "#.00"), aKZ > 0 ? color.teal : color.red)
    f_row(dash, 9, "TSMOM z", str.tostring(aTsZ, "#.00"), aTsZ > 0 ? color.teal : color.red)
    f_row(dash, 10, "VWAP slope (ATR/bar)", str.tostring(aVWSlope, "#.000"), color.white)
    f_row(dash, 11, "OR state", aORSt == 1 ? "above ORH" : aORSt == -1 ? "below ORL" : "inside", color.white)
    f_row(dash, 12, "Armed setup", armTxt, armDir == 1 ? color.teal : armDir == -1 ? color.red : color.gray)
    f_row(dash, 13, "Order flow", ofUsed + " Σ " + str.tostring(ofSum, "#"), ofSum > 0 ? color.teal : color.red)
    f_row(dash, 14, "Stop (pts) / contracts", str.tostring(stopPts, format.mintick) + " / " + str.tostring(dashQty), color.white)
    f_row(dash, 15, "Position", posSize == 0 ? "flat" : str.tostring(posSize) + " @ " + str.tostring(strategy.position_avg_price, format.mintick), posSize == 0 ? color.gray : color.yellow)
    f_row(dash, 16, "Day P&L / limit", str.tostring(dayPL, "#.00") + " / -" + str.tostring(i_dayLoss, "#"), dayPL >= 0 ? color.teal : color.red)
    f_row(dash, 17, "Trades today", str.tostring(tradesToday) + " / " + str.tostring(i_maxTrades), color.white)
    f_row(dash, 18, "DD room ($)", str.tostring(ddRoom, "#.00"), ddRoom > 0 ? color.white : color.red)
    f_row(dash, 19, "Status", haltReason != "" ? "HALT: " + haltReason : not inRange ? "outside backtest sample" : not entryWindow ? "outside entry window" : lastSkip != "" ? "skipped: " + lastSkip : "OK", haltReason != "" ? color.red : color.teal)
    f_row(dash, 20, "Profile sessions (slot)", str.tostring(aProfN) + " / " + str.tostring(i_todSess), aProfN >= i_todMin ? color.white : color.orange)
    f_row(dash, 21, "Data ready", aReady ? "yes" : "warming up", aReady ? color.teal : color.orange)

// =============================================================================
//  MODULE 7: ALERTS (alert() works in strategies; alertcondition() does not)
// =============================================================================
rgChg = rg != nz(rg[1], R_WARM) and rg != R_WARM
if barstate.isconfirmed
    if rgChg
        alert(f_json("regime_change", "none", na, na, na, 0, rg), alert.freq_once_per_bar_close)
    if evArm
        alert(f_json("setup_armed", armDir == 1 ? "long" : "short", aClose, aClose - armDir * stopPts, armType == S_FADE ? aVW : aClose + armDir * i_tgtR * stopPts, dashQty, rg), alert.freq_once_per_bar_close)
    if evTrigL or evTrigS
        alert(f_json("entry", evTrigL ? "long" : "short", trigEntry, trigStop, trigTgt, trigQty, rg), alert.freq_once_per_bar_close)
'''

out = header + src[core_begin:pause] + strategy_inputs + src[resume:core_end] + tail
(d / "nq_regime_momentum_strategy.pine").write_text(out)
print("wrote", len(out.splitlines()), "lines")
