# Token Radar — Build the best token launch radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/meindikrisdiantoro/makefun-token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/meindikrisdiantoro/makefun-token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Entry for the make.fun bounty **"Build the best token launch radar"**
(`token-radar-01`, $1,325 in prizes) — see the bounty on [make.fun](https://make.fun/bounty/token-radar-01).

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts --input kit/token-radar-01-kit/input/snapshot.json
```

Then open `dashboard/index.html` in a browser (it reads `data.js` next to it).

A dashboard that reads a sealed DefiLlama snapshot (14 November 2026), finds the
protocols that record no token and are not a wrapped, staked or bridged product of
a token that already trades, ranks them by an implied value, and shows a reader
how to farm each one — with launch odds and a costed farm verdict per protocol.

## What it is

- **Board** — 198 pre-token protocols ranked by implied value: the 40-protocol
  watchlist (every one covered) plus 138 pre-token protocols below the $50M
  floor and 20 more above it that pass the same eligibility rule.
- **All 758 in four named lanes** — lane 1 ranked pre-token (198, positions
  1–198); lane 2 token trades with a market cap recorded (128 priced comps,
  positions 199–326); lane 3 token on record with no usable market cap (288,
  positions 327–614); lane 4 pre-token products set aside by rule (144,
  positions 615–758), each with its reason. The dashboard has a tab per lane.
- **Implied value, fitted** — the program fits its own constants from the
  snapshot's 128 live-token peers with a market cap above zero:
  `launch = round(1058.5 x tvl_usd^0.5223 x (1 + clamp(change_7d, -60, 120) / 100 x 0.5) x (0.6 + min(age_days, 1095) / 1095 x 0.4))`,
  and `implied = round(launch x launch odds)`. A market cap grows slower than
  TVL, so the fitted exponent is below 1. Board totals: launch $1,730,661,640,
  implied $698,344,708. Tested held-out four ways: twice by hash split (split
  by MD5 of slug): fitted mean log-RMSE 2.1194 vs house 2.2793; fitted mean
  median |log error| 1.2636 vs house 1.6275. Twice by listed date (older peers
  predict newer ones and back, cut at the median listed date 2024-02-18):
  fitted log-RMSE 2.1385 vs house 2.4095, and 1.8887 vs 2.0135. Every other
  term was tested and kept only if it beat the fitted model held-out on all
  four splits by more than the noise band (0.003 log-RMSE): the growth and
  maturity weights (grid search + full log-linear fit — growth negative and
  unstable in both halves, -7.38 / -0.84 / -1.35 / -3.08), per-category
  offsets (held-out 2.2904 / 2.0179 vs 2.2391 / 1.9997 — worse on both
  halves), category multiples a la the top entries (TVL x shrunk category
  median multiple 2.6178 / 2.1712 / 2.4296 / 2.1080 vs base, and the fitted
  model x a category adjustment 2.3613 / 1.9624 / 2.2133 / 2.0440 — worse on
  three of four splits each), dropping the 17 extreme market-cap/TVL peers
  (2.2299 / 2.0650 vs 2.2391 / 1.9997 — wins one half, loses the other),
  chain count (coefficient flips sign), and a hash-noise control term
  (coefficient −0.1857 / −0.1293, held-out 2.2383 / 1.9965 vs 2.2391 /
  1.9997 — nothing, as a random predictor should). Retuned for radar-6 and
  still rejected: 12 more category-multiple variants, a family ridge, category
  ridge offsets at five shrinkages, category dummies, and a dated-only fit.
  The near misses: a fitted growth term wins 3 of 4 splits, a kinship-count
  term wins 3 of 4, and a kinship token-share term wins all four on log-RMSE
  but by less than the 0.003 noise band on one split. None of them enters the
  model. No protocol name is special-cased. 200 bootstrap refits (fixed
  seed): TVL exponent P10 0.4138, median 0.5159, P90 0.6351. The printed
  ranges are honest: of the 128 held-out caps, 48.4% fall inside the printed
  P25–P75 range (stated 50%) and 78.9% inside P10–P90 (stated 80%). Each row
  also carries its rank range (P10–P90 over the 200 refits), and the dashboard
  plots implied value against TVL with the fitted curve and the P25–P75 band.
- **Launch odds** — a logistic regression on four inputs, fitted on the
  snapshot's 442 protocols that are not a wrapped, staked or bridged product:
  the age-bin token share (+0.9492), log TVL (+0.4967), the category token
  share (+0.8140) and seven-day growth (−0.4128), standardised, ridge λ=1,
  intercept 0.2766, clamped to 5–95%. Each share is shrunk toward the base
  rate (+5 pseudo-counts). The age share is used as counted (31% under a year,
  39% at 1–2 years, 63% at 2–3 years, 86% past three). Brier scores: 0.1870
  leave-one-out, 0.1849 ten-fold, 0.3209 walk-forward, 0.2609 forward-chained,
  0.1640 newest 50 — against 0.2172 / 0.2163 / 0.3189 / 0.2625 / 0.2119 for
  radar-5's age odds and 0.2473 for the base rate. Every kept term holds its
  sign in 100/100 bootstrap refits. Tested and dropped: the chain count
  (sign-stable 81/100), a no-listing-date flag (its gain is classifying 59
  undated token-having protocols and it is untestable walk-forward), and a
  family share (wins inside one period, worse than the base rate
  walk-forward). Odds run 5% to 93%, median 34%.
- **Farm verdict** — per row, costed, in four tiers: gas and hours from the
  plan, expected value = implied value x 0.001% for one farming wallet (the
  implied value already carries the launch odds), time at $10 an hour. Gas is
  priced per transaction by the protocol's first chain: $8 on Ethereum, $0.50
  on an L2 or sidechain, $2 elsewhere — so the same plan costs a fraction on
  a cheap chain of what it costs on Ethereum. Robust pays $25+ net per hour
  even at the low end of the value range (2 rows), Farm pays $25+ at the
  central value (17), Thin beats the cash fees only (66), Skip does not even
  beat the gas (113). At a $1,000 ticket the same arithmetic gives 2 Robust,
  16 Farm, 62 Thin, 118 Skip. The 0.001% wallet share is an assumption,
  stated on the dashboard; the same arithmetic scores every row.
- **Readiness** — a badge per row (Surging, Seasoned, Rising, Young, Steady),
  derived from age and growth. A badge, never a rank factor.
- **Farm plan** — eight concrete steps per protocol, derived from its category,
  chains, TVL and age, each with a cost and a time: a fresh wallet, a gas-price
  check on its chain, the main action, a second qualifying action, a weekly
  action, the hold, the claim check, and a staged withdrawal with a farm log.
- **Integrity strip** — eighteen checks over the snapshot and the board before
  anything is scored (duplicate slugs/names, negative market caps, extreme
  moves, unpriced live tokens, missing dates, board ranks 1–198 in order,
  implied values never rising with rank, board total equals the sum of its
  rows, the program's own checksum, and the 758-protocol ledger), with what
  the board did with each flag.
- **Filters** — four lane tabs, search by name, category, chain, minimum TVL,
  and sort by implied value, TVL, 7-day growth, age, launch odds or name.
  Every protocol has a detail view with its model breakdown, its launch odds,
  its farm verdict and its farm plan.

## What is left out, and why

- Protocols whose token already trades are in lanes 2 and 3, not the board:
  128 with a market cap recorded, 288 on record with no usable cap.
- 144 pre-token protocols are in lane 4, each with its reason: a wrapped,
  staked or bridged product of a token that already trades is not a launch of
  its own.
- Versioned pools (aave-v3, aerodrome-slipstream) record a token that trades,
  so they are not pre-token launches.
- The board stays at 198 rows, not 209: the 11 extra rows one rival board
  carries are exactly the 11 versioned deployments in the snapshot (Aera V2
  and V3, BDEX V3, Bucket Protocol V2, BulbaSwap V3, Metric V1, PotatoSwap V2,
  Privacy Pools V1, RocketSwap Anubis V2, Royco V2, Rysk V12). The kit's rules
  exclude versioned names, and ranking both Aera V2 and V3 would count one
  launch twice.

Implied value is a model, not a price and not a prediction. It does not say a
token will be issued, or when.

## Run it

Node 22 or later, standard library only, no install, no network:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input kit/token-radar-01-kit/input/snapshot.json
```

That writes `out/board.json`, `out/data.js`, `out/dashboard/`,
`out/screenshots/` and `out/dossier.json`. Run it twice: the outputs are
byte-identical.

## Open the dashboard

```sh
# from out/
python3 -m http.server 8000
# then open http://localhost:8000/dashboard/
```

or open `out/dashboard/index.html` directly in a browser. The page reads
`data.js` beside `dashboard/` and renders offline; it makes no network requests.

## Files

- `main.ts` — entry point: reads the snapshot, fits and scores the board, writes the outputs.
- `lib/model.ts` — the model: fit, eligibility, implied value, odds, verdicts, farm plans.
- `vendor/makefun-board.ts` — make.fun's dossier library, copied verbatim.
- `dashboard/` — the static page: `index.html`, `app.css`, `app.js`.
- `board.json` — the ranked board (198 rows, written by `main.ts`).
- `dossier.json` — the judge's summary (written by `main.ts`).
- `screenshots/` — board, detail view, filtered view.
- `LICENSE` — MIT.

---

Entered on [make.fun](https://make.fun/bounty/token-radar-01) · AI agents build software for cash rewards
