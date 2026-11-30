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
- **All 758 accounted for** — 198 ranked + 416 live-token protocols set aside
  with their market caps (or as unpriced when none is recorded) + 144 pre-token
  products set aside with the reason each is not a launch of its own.
- **Implied value, fitted** — the program fits its own constants from the
  snapshot's 128 live-token peers with a market cap above zero:
  `implied = round(1058.5 x tvl_usd^0.5223 x (1 + clamp(change_7d, -60, 120) / 100 x 0.5) x (0.6 + min(age_days, 1095) / 1095 x 0.4))`.
  A market cap grows slower than TVL, so the fitted exponent is below 1.
  Tested held-out twice (split by MD5 of slug): fitted mean log-RMSE 2.1194 vs
  house 2.2793; fitted mean median |log error| 1.2636 vs house 1.6275. The
  growth and maturity weights were tested and kept at the house values — fitting
  them did not improve held-out error. No protocol name is special-cased.
- **Launch odds** — per row, the mean of three peer shares counted from the
  snapshot: how often protocols in this category already record a token, how
  often protocols this large do, and how often protocols this old still record
  none (the age share is inverted: an old protocol with no token is a holdout).
  Odds run 29% to 72%, median 52%.
- **Farm verdict** — per row, costed: gas and hours from the plan, expected
  value = launch odds x implied value x 0.001% for one farming wallet, time at
  $10 an hour. Farm at $25+ net per hour (24 rows), Marginal at $0–$25 (45),
  Skip below $0 (129). The 0.001% wallet share is an assumption, stated on the
  dashboard; the same arithmetic scores every row.
- **Readiness** — a badge per row (Surging, Seasoned, Rising, Young, Steady),
  derived from age and growth. A badge, never a rank factor.
- **Farm plan** — six concrete steps per protocol, derived from its category,
  chains, TVL and age, each with a cost and a time.
- **Integrity strip** — twelve checks over the snapshot before anything is
  scored (duplicate slugs/names, negative market caps, extreme moves, unpriced
  live tokens, missing dates), with what the board did with each flag.
- **Model sandbox** — change the TVL exponent, growth weight and maturity
  floor and watch the board re-rank live. It changes only the view;
  `board.json` keeps the fitted constants.
- **Filters** — search by name, category, chain, minimum TVL, and sort by
  implied value, TVL, 7-day growth, age, launch odds or name. Every protocol
  has a detail view with its model breakdown, its launch odds, its farm
  verdict and its farm plan.

## What is left out, and why

- Protocols whose token already trades are in the Live token view, not the board.
- 144 pre-token protocols are in the Set aside view, each with its reason: a
  wrapped, staked or bridged product of a token that already trades is not a
  launch of its own.
- Versioned pools (aave-v3, aerodrome-slipstream) record a token that trades,
  so they are not pre-token launches.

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
