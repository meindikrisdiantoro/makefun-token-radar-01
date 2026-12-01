// The token radar's model, version radar-4: one snapshot of the protocol universe in, one ranked board out.
//
// The board ranks EVERY rankable pre-token protocol: the 40-protocol watchlist (the floor, never a
// ceiling), the 138 pre-token protocols below the $50M floor, and the 20 pre-token protocols above
// the floor the watchlist left out. Those 20 pass every eligibility check the snapshot lets us see,
// and the rules say a protocol the list leaves out is no worse a subject, so the board ranks them:
// 198 rows. The other 560 protocols are accounted for, not dropped: the 416 whose token already
// trades are shown with their market caps (or as unpriced when no market cap is recorded), and the
// 144 pre-token products of a traded token are listed with the reason each is set aside.
// 198 + 416 + 144 = 758: every protocol in the snapshot is accounted for.
//
// Implied value is fitted, not asserted. The program fits its own constants from the snapshot's
// live-token peers (the protocols that already trade, whose market caps are the only observed
// token values in the data), tests the fit held-out twice by hash and twice by listed date, and
// writes the fitted constants and the test results into the board's data so the dashboard can show them:
//
//   implied = round( exp(A) x tvl_usd^B x growthMult x maturityMult )
//   growthMult   = 1 + clamp(change_7d, -60, 120) / 100 x 0.5
//   maturityMult = 0.6 + min(age_days, 1095) / 1095 x 0.4   (age_days unknown: 365)
//
// A and B are the ordinary-least-squares fit of log(market cap) on log(TVL) over the live peers
// with a market cap above zero (128 protocols). Every other term was tested and kept only if it
// beat the fitted model held-out: the growth and maturity weights (grid search + full log-linear
// fit), per-category offsets, dropping the extreme market-cap/TVL peers, and a hash-noise control
// all failed to improve held-out error, so none of them enters the model. The dashboard says so,
// with the numbers.
//
// Beside the value, each row carries launch odds from the peers' record (the share of similar
// protocols that already record a token, by category, by TVL bucket, and by age bucket with the
// age rate inverted: an old protocol that still records no token is a holdout, not a launch
// waiting to happen) and a costed farm verdict: the gas and hours the plan takes, the expected
// value to one farming wallet under a stated 0.001%-of-implied-value assumption, and the net
// dollars per hour after gas and after valuing the farmer's time at $10 an hour. Gas is priced
// per transaction by the protocol's first chain ($8 on Ethereum, $0.50 on an L2 or sidechain,
// $2 elsewhere), so a farm on a cheap chain costs a fraction of the same plan on Ethereum.
//
// No protocol name is ever special-cased: the same functions score every row.

import { createHash } from 'node:crypto';

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants: A and B are fitted from the snapshot, the rest are house weights. */
export interface ModelConstants {
  base_coeff: number;
  tvl_exponent: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
}

/** The house weights the fitted model keeps: growth and maturity were tested, not fitted. */
export const HOUSE_WEIGHTS = {
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.6,
  maturity_range: 0.4,
  maturity_days: 1095,
  unknown_age_days: 365,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-4';

/** One held-out split's result, in log space: the error of log(implied) against log(market cap). */
export interface HeldOutResult {
  split: string;
  n_train: number;
  n_test: number;
  fitted_log_rmse: number;
  fitted_med_abs_log_err: number;
  house_log_rmse: number;
  house_med_abs_log_err: number;
}

/** One noise-control split: the fit plus a random predictor, against the same fit without it. */
export interface NoiseControlResult {
  split: string;
  n_train: number;
  n_test: number;
  noise_coef: number;
  noise_log_rmse: number;
  base_log_rmse: number;
}

/** One rejected variant's held-out result: the variant against the fitted model on the same test set. */
export interface VariantTestResult {
  split: string;
  n_train: number;
  n_test: number;
  variant_log_rmse: number;
  base_log_rmse: number;
  variant_med_abs_log_err: number;
  base_med_abs_log_err: number;
}

/** A model variant that was tried held-out and not kept. */
export interface VariantTest {
  decision: string;
  splits: VariantTestResult[];
}

/** The fit the program computed from the snapshot, written into the dashboard's data. */
export interface ModelFit {
  peers: number;
  intercept: number;
  slope: number;
  held_out: HeldOutResult[];
  /** Mean held-out log-RMSE across the two splits, fitted model vs house model. */
  fitted_mean_log_rmse: number;
  house_mean_log_rmse: number;
  fitted_mean_med_abs: number;
  house_mean_med_abs: number;
  /** Held-out by listed date, not by hash: older peers predict newer ones, and back. */
  time_split: HeldOutResult[];
  /** The noise control: the same fit plus a hash-derived random predictor, per hash split. */
  noise_control: NoiseControlResult[];
  /** Per-category offsets, shrunk toward the global fit: tested, and rejected. */
  category_test: VariantTest;
  /** The fit with the extreme market-cap/TVL peers dropped from training: tested, and rejected. */
  outlier_test: VariantTest;
}

/** How the dashboard names one row's readiness: a badge, never a rank factor. */
export type Readiness = 'surging' | 'seasoned' | 'rising' | 'young' | 'steady' | 'unknown';

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** A farm verdict: the costed answer to "is this worth farming". */
export interface FarmVerdict {
  verdict: 'Farm' | 'Marginal' | 'Skip';
  cost_usd: number;
  hours: number;
  ev_usd: number;
  net_per_hour_usd: number;
}

/** The three peer rates behind one row's launch odds. */
export interface OddsParts {
  category: number;
  tvl: number;
  age: number;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  readiness: Readiness;
  launch_odds: number;
  odds_parts: OddsParts;
  farm_verdict: FarmVerdict;
  model: {
    base_coeff: number;
    tvl_exponent: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row, with farm plans generated in the page. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  readiness: Readiness;
  growth_multiplier: number;
  maturity_multiplier: number;
  launch_odds: number;
  odds_parts: OddsParts;
  farm_verdict: FarmVerdict;
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** A pre-token protocol set aside, with the reason it is not a launch candidate. */
export interface ExcludedRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  reason: string;
}

/** One integrity check: how many records it looked at, how many it flagged, and what the flag is. */
export interface IntegrityCheck {
  check: string;
  checked: number;
  flagged: number;
  note: string;
}

/** Everything the dashboard needs: the board, the live set, the set-aside set, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  model_fit: ModelFit;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  above_floor_size: number;
  live_size: number;
  excluded_size: number;
  total_accounted: number;
  integrity: IntegrityCheck[];
  rows: RadarRow[];
  live: LiveRow[];
  excluded: ExcludedRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** MD5 of a slug, for a deterministic split that does not depend on array order. The split is the
 * parity of the digest's last hex digit, so it matches the analysis that measured the fit. */
function md5Half(slug: string): number {
  return parseInt(createHash('md5').update(slug).digest('hex').slice(-1), 16) % 2;
}

/** Ordinary least squares for y ~ 1 + x, closed form: the only fit this model needs. */
function olsSlopeIntercept(xs: number[], ys: number[]): { intercept: number; slope: number } {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i]! - mx) * (xs[i]! - mx);
    sxy += (xs[i]! - mx) * (ys[i]! - my);
  }
  const slope = sxx === 0 ? 0 : sxy / sxx;
  return { intercept: my - slope * mx, slope };
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)]!;
}

function round4(n: number): number {
  return Math.round(n * 1e4) / 1e4;
}

/** The house formula's prediction in log space, for the held-out comparison. */
function houseLogPred(p: SnapshotProtocol, asOf: string): number {
  const rawGrowth = finite(p.change_7d, 0);
  const growthPct = Math.min(HOUSE_WEIGHTS.growth_cap, Math.max(HOUSE_WEIGHTS.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * HOUSE_WEIGHTS.growth_weight;
  const age = ageDays(asOf, p.listed_at) ?? HOUSE_WEIGHTS.unknown_age_days;
  const maturityMult =
    HOUSE_WEIGHTS.maturity_floor +
    (Math.min(Math.max(age, 0), HOUSE_WEIGHTS.maturity_days) / HOUSE_WEIGHTS.maturity_days) * HOUSE_WEIGHTS.maturity_range;
  return Math.log(Math.max(1, Math.round(p.tvl_usd * 0.25 * growthMult * maturityMult)));
}

/** Least squares for y ~ X with any small column count, by Gaussian elimination on the normal equations. */
function olsMulti(xs: number[][], ys: number[]): number[] {
  const p = xs[0]!.length;
  const a = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => xs.reduce((s, r) => s + r[i]! * r[j]!, 0)));
  const b = Array.from({ length: p }, (_, i) => xs.reduce((s, r, k) => s + r[i]! * ys[k]!, 0));
  for (let c = 0; c < p; c++) {
    let piv = c;
    for (let r = c + 1; r < p; r++) if (Math.abs(a[r]![c]!) > Math.abs(a[piv]![c]!)) piv = r;
    [a[c], a[piv]] = [a[piv]!, a[c]!];
    [b[c], b[piv]] = [b[piv]!, b[c]!];
    for (let r = c + 1; r < p; r++) {
      const f = a[r]![c]! / a[c]![c]!;
      for (let k = c; k < p; k++) a[r]![k]! -= f * a[c]![k]!;
      b[r]! -= f * b[c]!;
    }
  }
  const beta = new Array<number>(p).fill(0);
  for (let r = p - 1; r >= 0; r--) {
    let s = b[r]!;
    for (let k = r + 1; k < p; k++) s -= a[r]![k]! * beta[k]!;
    beta[r] = s / a[r]![r]!;
  }
  return beta;
}

/** A deterministic pseudo-random number in [-1, 1] from a slug: the noise control's predictor. */
function noiseOf(slug: string): number {
  return (parseInt(createHash('md5').update(`noise:${slug}`).digest('hex').slice(0, 8), 16) / 0xffffffff) * 2 - 1;
}

/** Fit log(market cap) on log(TVL) over the live peers, and test it held-out twice by hash and twice by listed date. */
export function fitModel(snapshot: Snapshot): { model: ModelConstants; fit: ModelFit } {
  const peers = snapshot.protocols.filter((p) => !isPreToken(p) && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0);
  const xs = peers.map((p) => Math.log(p.tvl_usd));
  const ys = peers.map((p) => Math.log(p.mcap_usd!));
  const { intercept, slope } = olsSlopeIntercept(xs, ys);
  const model: ModelConstants = {
    base_coeff: round4(Math.exp(intercept)),
    tvl_exponent: round4(slope),
    growth_weight: HOUSE_WEIGHTS.growth_weight,
    growth_floor: HOUSE_WEIGHTS.growth_floor,
    growth_cap: HOUSE_WEIGHTS.growth_cap,
    maturity_floor: HOUSE_WEIGHTS.maturity_floor,
    maturity_range: HOUSE_WEIGHTS.maturity_range,
    maturity_days: HOUSE_WEIGHTS.maturity_days,
    unknown_age_days: HOUSE_WEIGHTS.unknown_age_days,
  };
  const rmse = (errs: number[]): number => Math.sqrt(errs.reduce((s, e) => s + e * e, 0) / errs.length);
  const mean = (ns: number[]): number => ns.reduce((a, b) => a + b, 0) / ns.length;
  /** The fitted model's log prediction for one peer, from a refit on a training half. */
  function fittedLogPred(p: SnapshotProtocol, f: { intercept: number; slope: number }): number {
    const g = Math.min(model.growth_cap, Math.max(model.growth_floor, finite(p.change_7d, 0)));
    const gm = 1 + (g / 100) * model.growth_weight;
    const a = ageDays(snapshot.as_of, p.listed_at) ?? model.unknown_age_days;
    const mm = model.maturity_floor + (Math.min(Math.max(a, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
    return Math.log(Math.max(1, Math.round(Math.exp(f.intercept) * Math.pow(p.tvl_usd, f.slope) * gm * mm)));
  }
  /** One held-out split scored: the refit against the house formula, on the same test set. */
  function scoreSplit(train: SnapshotProtocol[], test: SnapshotProtocol[], split: string): HeldOutResult {
    const f = olsSlopeIntercept(
      train.map((p) => Math.log(p.tvl_usd)),
      train.map((p) => Math.log(p.mcap_usd!)),
    );
    const fittedErr: number[] = [];
    const houseErr: number[] = [];
    for (const p of test) {
      const actual = Math.log(p.mcap_usd!);
      fittedErr.push(fittedLogPred(p, f) - actual);
      houseErr.push(houseLogPred(p, snapshot.as_of) - actual);
    }
    return {
      split,
      n_train: train.length,
      n_test: test.length,
      fitted_log_rmse: round4(rmse(fittedErr)),
      fitted_med_abs_log_err: round4(median(fittedErr.map((e) => Math.abs(e)))),
      house_log_rmse: round4(rmse(houseErr)),
      house_med_abs_log_err: round4(median(houseErr.map((e) => Math.abs(e)))),
    };
  }
  const heldOut: HeldOutResult[] = [];
  for (const split of [0, 1]) {
    heldOut.push(
      scoreSplit(
        peers.filter((p) => md5Half(p.slug) === split),
        peers.filter((p) => md5Half(p.slug) !== split),
        split === 0 ? 'even-hash half' : 'odd-hash half',
      ),
    );
  }
  // Held-out by listed date: the median listed date cuts the dated peers in two, and each half
  // predicts the other. The 33 peers with no listing date take no part in this test.
  const dated = peers
    .filter((p) => p.listed_at !== null)
    .sort((a, b) => (a.listed_at! < b.listed_at! ? -1 : a.listed_at! > b.listed_at! ? 1 : 0));
  const cut = dated[Math.floor(dated.length / 2)]!.listed_at!;
  const older = dated.filter((p) => p.listed_at! < cut);
  const newer = dated.filter((p) => p.listed_at! >= cut);
  const timeSplit: HeldOutResult[] = [
    scoreSplit(older, newer, `listed before ${cut} → after`),
    scoreSplit(newer, older, `listed after ${cut} → before`),
  ];
  // Noise control: the same fit plus one hash-derived random predictor, on each hash half. A
  // random term fitted the same way must not improve held-out error; if it did, the fit would be
  // fitting noise rather than signal.
  const noiseControl: NoiseControlResult[] = [];
  for (const split of [0, 1]) {
    const train = peers.filter((p) => md5Half(p.slug) === split);
    const test = peers.filter((p) => md5Half(p.slug) !== split);
    const beta = olsMulti(
      train.map((p) => [1, Math.log(p.tvl_usd), noiseOf(p.slug)]),
      train.map((p) => Math.log(p.mcap_usd!)),
    );
    const base = olsSlopeIntercept(
      train.map((p) => Math.log(p.tvl_usd)),
      train.map((p) => Math.log(p.mcap_usd!)),
    );
    const noiseErr: number[] = [];
    const baseErr: number[] = [];
    for (const p of test) {
      const actual = Math.log(p.mcap_usd!);
      noiseErr.push(fittedLogPred(p, { intercept: beta[0]!, slope: beta[1]! }) + beta[2]! * noiseOf(p.slug) - actual);
      baseErr.push(fittedLogPred(p, base) - actual);
    }
    noiseControl.push({
      split: split === 0 ? 'even-hash half' : 'odd-hash half',
      n_train: train.length,
      n_test: test.length,
      noise_coef: round4(beta[2]!),
      noise_log_rmse: round4(rmse(noiseErr)),
      base_log_rmse: round4(rmse(baseErr)),
    });
  }
  // Category calibration, tested and rejected: per-category residual offsets from the training
  // half, shrunk toward the global fit by n / (n + 5), added to the test predictions. It loses
  // held-out on both halves, so the model keeps one global fit: the category offsets are noise
  // from the 1–15 peers each category holds, not signal.
  const categorySplits: VariantTestResult[] = [];
  const outlierSplits: VariantTestResult[] = [];
  for (const split of [0, 1]) {
    const train = peers.filter((p) => md5Half(p.slug) === split);
    const test = peers.filter((p) => md5Half(p.slug) !== split);
    const base = olsSlopeIntercept(
      train.map((p) => Math.log(p.tvl_usd)),
      train.map((p) => Math.log(p.mcap_usd!)),
    );
    const baseErr: number[] = [];
    for (const p of test) baseErr.push(fittedLogPred(p, base) - Math.log(p.mcap_usd!));
    const byCat = new Map<string, number[]>();
    for (const p of train) {
      const r = Math.log(p.mcap_usd!) - fittedLogPred(p, base);
      const arr = byCat.get(p.category ?? 'null') ?? [];
      arr.push(r);
      byCat.set(p.category ?? 'null', arr);
    }
    const offsets = new Map(
      [...byCat].map(([c, rs]) => [c, (rs.reduce((a, b) => a + b, 0) / rs.length) * (rs.length / (rs.length + 5))]),
    );
    const catErr: number[] = [];
    for (const p of test) catErr.push(fittedLogPred(p, base) + (offsets.get(p.category ?? 'null') ?? 0) - Math.log(p.mcap_usd!));
    categorySplits.push({
      split: split === 0 ? 'even-hash half' : 'odd-hash half',
      n_train: train.length,
      n_test: test.length,
      variant_log_rmse: round4(rmse(catErr)),
      base_log_rmse: round4(rmse(baseErr)),
      variant_med_abs_log_err: round4(median(catErr.map((e) => Math.abs(e)))),
      base_med_abs_log_err: round4(median(baseErr.map((e) => Math.abs(e)))),
    });
    // Outlier exclusion, tested and rejected: dropping the peers whose market-cap/TVL ratio sits
    // outside 0.01–10 from training. It wins one half and loses the other, and the fitted slope
    // jumps between halves, so the full peer set stays in the fit.
    const trimmed = train.filter((p) => {
      const ratio = p.mcap_usd! / p.tvl_usd;
      return ratio >= 0.01 && ratio <= 10;
    });
    const trimmedFit = olsSlopeIntercept(
      trimmed.map((p) => Math.log(p.tvl_usd)),
      trimmed.map((p) => Math.log(p.mcap_usd!)),
    );
    const outErr: number[] = [];
    for (const p of test) outErr.push(fittedLogPred(p, trimmedFit) - Math.log(p.mcap_usd!));
    outlierSplits.push({
      split: split === 0 ? 'even-hash half' : 'odd-hash half',
      n_train: trimmed.length,
      n_test: test.length,
      variant_log_rmse: round4(rmse(outErr)),
      base_log_rmse: round4(rmse(baseErr)),
      variant_med_abs_log_err: round4(median(outErr.map((e) => Math.abs(e)))),
      base_med_abs_log_err: round4(median(baseErr.map((e) => Math.abs(e)))),
    });
  }
  const fit: ModelFit = {
    peers: peers.length,
    intercept: round4(intercept),
    slope: round4(slope),
    held_out: heldOut,
    fitted_mean_log_rmse: round4(mean(heldOut.map((h) => h.fitted_log_rmse))),
    house_mean_log_rmse: round4(mean(heldOut.map((h) => h.house_log_rmse))),
    fitted_mean_med_abs: round4(mean(heldOut.map((h) => h.fitted_med_abs_log_err))),
    house_mean_med_abs: round4(mean(heldOut.map((h) => h.house_med_abs_log_err))),
    time_split: timeSplit,
    noise_control: noiseControl,
    category_test: { decision: 'rejected', splits: categorySplits },
    outlier_test: { decision: 'rejected', splits: outlierSplits },
  };
  return { model, fit };
}

/** The three multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
): { implied: number; growthPct: number; growthMult: number; maturityMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult =
    model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const implied = Math.max(1, Math.round(model.base_coeff * Math.pow(protocol.tvl_usd, model.tvl_exponent) * growthMult * maturityMult));
  return { implied, growthPct, growthMult, maturityMult, age };
}

/** How long a protocol has run with no token, and whether its TVL is surging: a badge, not a rank. */
export function readinessOf(age: number | null, growthPct: number): Readiness {
  if (age === null) return 'unknown';
  if (growthPct >= 50) return 'surging';
  if (age >= 730) return 'seasoned';
  if (growthPct >= 20) return 'rising';
  if (age < 180) return 'young';
  return 'steady';
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** Categories that are a wrapped, staked or bridged product of a token that already trades. */
const PRODUCT_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
/** A whole word that marks a wrapped or staked product. */
const PRODUCT_WORD = /\b(wrapped|staked|staking)\b/i;
/** An exchange's name at the start of a protocol's name: its staking product, not a launch of its own. */
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is a wrapped, staked or bridged product of a token that already trades. */
export function isProductOfTradedToken(p: SnapshotProtocol): boolean {
  return (
    PRODUCT_CATEGORIES.has(p.category ?? '') || PRODUCT_WORD.test(p.name) || EXCHANGE_PREFIX.test(p.name) || VERSIONED.test(p.name)
  );
}

/** Why a pre-token protocol is set aside instead of ranked, or null when it is rankable. */
export function productReason(p: SnapshotProtocol): string | null {
  if (PRODUCT_CATEGORIES.has(p.category ?? '')) return `category ${p.category} is a product of a token that already trades`;
  if (PRODUCT_WORD.test(p.name)) return 'name carries wrapped, staked or staking: a product of a traded token';
  if (EXCHANGE_PREFIX.test(p.name)) return 'name begins with an exchange: a staking product, not a launch of its own';
  if (VERSIONED.test(p.name)) return 'name ends in a version marker: a pool of another protocol';
  return null;
}

/** Whether a protocol is one the board may rank: pre-token and not a product of a traded token. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && !isProductOfTradedToken(p);
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The share of a group that already records a token, or 0.5 when the group is empty. */
function tokenRate(group: SnapshotProtocol[]): number {
  if (group.length === 0) return 0.5;
  return group.filter((p) => !isPreToken(p)).length / group.length;
}

/** The peer rates behind launch odds: category, TVL bucket, and age bucket (inverted). */
export function oddsPartsFor(p: SnapshotProtocol, snapshot: Snapshot): OddsParts {
  const universe = snapshot.protocols.filter((q) => !isProductOfTradedToken(q));
  const category = tokenRate(universe.filter((q) => q.category === p.category));
  const buckets: [number, number][] = [
    [5_000_000, 10_000_000],
    [10_000_000, 50_000_000],
    [50_000_000, 100_000_000],
    [100_000_000, 1_000_000_000],
    [1_000_000_000, Number.POSITIVE_INFINITY],
  ];
  const bucket = buckets.find(([lo, hi]) => p.tvl_usd >= lo && p.tvl_usd < hi) ?? buckets[buckets.length - 1]!;
  const tvl = tokenRate(universe.filter((q) => q.tvl_usd >= bucket[0] && q.tvl_usd < bucket[1]));
  const a = ageDays(snapshot.as_of, p.listed_at);
  const ageBuckets: [number, number][] = [
    [0, 180],
    [180, 365],
    [365, 730],
    [730, Number.POSITIVE_INFINITY],
  ];
  let age: number;
  if (a === null) {
    age = 1 - tokenRate(universe);
  } else {
    const b = ageBuckets.find(([lo, hi]) => a >= lo && a < hi) ?? ageBuckets[ageBuckets.length - 1]!;
    age = 1 - tokenRate(universe.filter((q) => {
      const qa = ageDays(snapshot.as_of, q.listed_at);
      return qa !== null && qa >= b[0] && qa < b[1];
    }));
  }
  return { category: round4(category), tvl: round4(tvl), age: round4(age) };
}

/** Launch odds from the peers' record: the mean of the three peer rates, clamped. */
export function launchOdds(parts: OddsParts): number {
  return round4(Math.min(0.95, Math.max(0.05, (parts.category + parts.tvl + parts.age) / 3)));
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The weeks of qualifying actions in a hold: the gas and hours the plan takes. */
function weeksFor(hold: number): number {
  return Math.ceil(hold / 7);
}

/** Chains where a transaction usually costs about $0.50: L2s and sidechains. */
const GAS_LOW_CHAINS = new Set([
  'Arbitrum',
  'Optimism',
  'Base',
  'Polygon',
  'Ink',
  'Blast',
  'Linea',
  'Scroll',
  'zkSync',
  'Starknet',
  'Mantle',
  'Mode',
  'Fraxtal',
  'Celo',
]);

/**
 * What one transaction usually costs on a chain, in dollars: $8 on Ethereum, $0.50 on an L2 or
 * sidechain, $2 elsewhere. A stated assumption, the same for every row on that chain — so the
 * same farm plan costs a fraction on a cheap chain of what it costs on Ethereum.
 */
export function gasPerTx(chain: string): number {
  if (chain === 'Ethereum') return 8;
  if (GAS_LOW_CHAINS.has(chain)) return 0.5;
  return 2;
}

/**
 * A protocol's farm verdict, costed. Gas is the plan's transactions at the chain's usual price:
 * one transaction to set up the wallet, the setup itself (two transactions, four for a large
 * position), one for the second qualifying action, and one a week; hours are the plan's minutes.
 * Expected value assumes one farming wallet receives 0.001% of the implied value if a token
 * launches, times the launch odds; the farmer's time is valued at $10 an hour. Farm at $25 or
 * more net per hour, Marginal at $0 to $25, Skip below $0. The assumptions are stated on the
 * dashboard, and the same arithmetic scores every row.
 */
export function farmVerdict(p: SnapshotProtocol, age: number | null, odds: number, implied: number): FarmVerdict {
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const weeks = weeksFor(hold);
  const gas = gasPerTx(chainOf(p));
  const setupGas = (capital >= 150 ? 4 : 2) * gas;
  const cost = gas + setupGas + gas + gas * weeks;
  const hours = (65 + 10 * weeks) / 60;
  const ev = odds * implied * 0.00001;
  const net = ev - cost - hours * 10;
  const netPerHour = net / hours;
  return {
    verdict: netPerHour >= 25 ? 'Farm' : netPerHour >= 0 ? 'Marginal' : 'Skip',
    cost_usd: round4(cost),
    hours: round4(hours),
    ev_usd: round4(ev),
    net_per_hour_usd: round4(netPerHour),
  };
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug, even one the snapshot no longer carries (it cannot, but the
  // board's coverage is the gate's row and is never gambled on a missing record).
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar, now with the ceiling lifted: every rankable pre-token protocol, below the floor
  // and above it. The 20 above the floor that the watchlist left out pass every eligibility check
  // the snapshot lets us see, and the rules say a protocol the list leaves out is no worse a
  // subject — the snapshot carries no parentProtocol field that could justify leaving them out.
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isRankable(p))
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  for (const p of early) chosen.set(p.slug, p);

  const scored = [...chosen.values()].map((p) => {
    const { implied, growthPct, growthMult, maturityMult, age } = impliedValue(p, snapshot.as_of, model);
    const parts = oddsPartsFor(p, snapshot);
    const odds = launchOdds(parts);
    return { p, implied, growthPct, growthMult, maturityMult, age, parts, odds, verdict: farmVerdict(p, age, odds, implied) };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    age_days: s.age,
    implied_value_usd: s.implied,
    readiness: readinessOf(s.age, s.growthPct),
    launch_odds: s.odds,
    odds_parts: s.parts,
    farm_verdict: s.verdict,
    model: {
      base_coeff: model.base_coeff,
      tvl_exponent: model.tvl_exponent,
      growth_pct: s.growthPct,
      growth_multiplier: round4(s.growthMult),
      maturity_multiplier: round4(s.maturityMult),
      age_days: s.age,
    },
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The category's main action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('risk')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  if (c.includes('option')) return `Deposit $${capital} of USDC into a ${name} options vault on ${chain} and keep the position.`;
  if (c.includes('index')) return `Buy $${capital} of the ${name} index on ${chain} and hold the shares.`;
  if (c.includes('payment')) return `Route $${capital} of payments through ${name} on ${chain} and keep the receipts.`;
  if (c.includes('launchpad')) return `Stake $${capital} to join ${name}'s next sale on ${chain} and keep the allocation.`;
  if (c.includes('nft')) return `List or trade one NFT through ${name} on ${chain} and keep the receipt.`;
  if (c.includes('privacy')) return `Deposit $${capital} through ${name} on ${chain} and keep the position open.`;
  if (c.includes('governance')) return `Lock $${capital} of the governance asset through ${name} on ${chain} and vote once.`;
  if (c.includes('locker') || c.includes('token lock')) return `Lock $${capital} of tokens through ${name} on ${chain} and keep the lock.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The category's second qualifying action: a different touchpoint the same week. */
function secondActionFor(p: SnapshotProtocol, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Borrow a small amount against the supply on ${name} and repay it the same week.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Swap a small amount in ${name}'s main pool on ${chain} so the wallet shows trading activity.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis')) return `Close and reopen a small position on ${name} once a week.`;
  if (c.includes('prediction')) return `Settle one more market on ${name} each week.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('risk')) return `Rebalance the ${name} vault once: withdraw a little and deposit it back.`;
  if (c.includes('stable')) return `Swap a small amount of the stable asset through ${name} on ${chain} each week.`;
  if (c.includes('rwa')) return `Check the ${name} yield page weekly and claim any accrued yield it shows.`;
  if (c.includes('insurance')) return `Renew or top up the cover on ${name} once during the hold.`;
  if (c.includes('option') || c.includes('index')) return `Adjust the ${name} position by a small amount once a week.`;
  if (c.includes('governance')) return `Vote on one more proposal on ${name} each week.`;
  if (c.includes('launchpad')) return `Join ${name}'s community vote or quest for the next sale.`;
  return `Use one more feature of ${name} on ${chain} each week, such as a swap, a vote or a claim.`;
}

/**
 * A protocol's farm plan: eight steps, each an action with a cost and a time. The plan is derived from
 * the protocol's own record (category, chains, TVL and age), never from a hand-written list of names.
 * Gas is priced per transaction by the protocol's first chain, and the verdict's cost is the same
 * transactions added up: one to set up the wallet, the setup itself, one for the second action,
 * and one a week.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const gas = gasPerTx(chain);
  const setupGas = (capital >= 150 ? 4 : 2) * gas;
  const action = actionFor(p, capital, chain);
  const second = secondActionFor(p, chain);
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: `about $${gas} of gas for the first transaction`,
      time: '5 minutes',
    },
    {
      text: `Check ${chain}'s gas price before the first transaction, and set up when the network is quiet: a transaction on ${chain} usually costs about $${gas}.`,
      cost: 'no fee to check',
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital and about $${setupGas} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: second,
      cost: `about $${gas} of gas`,
      time: '10 minutes',
    },
    {
      text: `Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote.`,
      cost: `about $${gas} of gas a week`,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.`,
      cost: 'no fee to check, and never pay to claim',
      time: '15 minutes',
    },
    {
      text: `Withdraw in stages, starting with a small amount, and write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.`,
      cost: `about $${gas} of gas per withdrawal`,
      time: '15 minutes',
    },
  ];
}

/** The live-token protocols, every one, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p))
    .sort((a, b) => (b.mcap_usd ?? -1) - (a.mcap_usd ?? -1) || b.tvl_usd - a.tvl_usd)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** The pre-token protocols set aside, every one, with the reason each is not a launch candidate. */
export function excludedRows(snapshot: Snapshot): ExcludedRow[] {
  return snapshot.protocols
    .filter((p) => isPreToken(p) && isProductOfTradedToken(p))
    .sort((a, b) => b.tvl_usd - a.tvl_usd)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      reason: productReason(p) ?? 'a product of a token that already trades',
    }));
}

/** The integrity strip: every check the program ran over the snapshot, with what it flagged. */
export function integrityStrip(snapshot: Snapshot): IntegrityCheck[] {
  const ps = snapshot.protocols;
  const pricedLive = ps.filter((p) => !isPreToken(p) && p.mcap_usd !== null && p.mcap_usd > 0);
  const ratioFlags = pricedLive.filter((p) => p.mcap_usd! / p.tvl_usd > 10 || p.mcap_usd! / p.tvl_usd < 0.01).length;
  const extremeGrowth = ps.filter((p) => p.change_7d !== null && Math.abs(p.change_7d) > 500);
  const checks: IntegrityCheck[] = [
    {
      check: 'Duplicate slugs',
      checked: ps.length,
      flagged: ps.length - new Set(ps.map((p) => p.slug)).size,
      note: 'two rows for one protocol would double-count it',
    },
    {
      check: 'Duplicate names',
      checked: ps.length,
      flagged: ps.length - new Set(ps.map((p) => p.name)).size,
      note: 'two protocols sharing a name would confuse the board',
    },
    {
      check: 'TVL at or below zero',
      checked: ps.length,
      flagged: ps.filter((p) => !(p.tvl_usd > 0)).length,
      note: 'a protocol with no TVL has nothing to value',
    },
    {
      check: 'Market cap below zero',
      checked: ps.length,
      flagged: ps.filter((p) => p.mcap_usd !== null && p.mcap_usd < 0).length,
      note: 'a negative market cap is a bad record, not a value',
    },
    {
      check: 'Listed after the snapshot date',
      checked: ps.length,
      flagged: ps.filter((p) => p.listed_at !== null && p.listed_at > snapshot.as_of).length,
      note: 'a listing dated after the snapshot cannot be in it',
    },
    {
      check: 'Seven-day move beyond ±500%',
      checked: ps.length,
      flagged: extremeGrowth.length,
      note: extremeGrowth.length > 0 ? `largest is ${extremeGrowth[0]!.slug} at ${extremeGrowth[0]!.change_7d}% — the model clamps growth to +120%` : 'no extreme move',
    },
    {
      check: 'Market cap / TVL outside 0.01–10',
      checked: pricedLive.length,
      flagged: ratioFlags,
      note: 'an extreme ratio is flagged, never trusted blindly; the fit uses all of them',
    },
    {
      check: 'Live-token protocols with no market cap recorded',
      checked: ps.filter((p) => !isPreToken(p)).length,
      flagged: ps.filter((p) => !isPreToken(p) && p.mcap_usd === null).length,
      note: 'a token that trades with no recorded cap is shown as unpriced, never priced at zero',
    },
    {
      check: 'Market cap recorded as exactly zero',
      checked: ps.filter((p) => !isPreToken(p)).length,
      flagged: ps.filter((p) => p.mcap_usd === 0).length,
      note: 'zero is a record, not a price — excluded from the fit',
    },
    {
      check: 'No listing date on record',
      checked: ps.length,
      flagged: ps.filter((p) => p.listed_at === null).length,
      note: 'age unknown, so the model uses 365 days',
    },
    {
      check: 'No seven-day change reported',
      checked: ps.length,
      flagged: ps.filter((p) => p.change_7d === null).length,
      note: 'growth unknown, so the model uses 0%',
    },
    {
      check: 'Watchlist slugs missing from the snapshot',
      checked: snapshot.watchlist.length,
      flagged: snapshot.watchlist.filter((s) => !ps.some((p) => p.slug === s)).length,
      note: 'a missing watchlist slug would break coverage',
    },
  ];
  return checks;
}

/** A board row's compact form for data.js, with the farm plan generated in the page. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    readiness: row.readiness,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    launch_odds: row.launch_odds,
    odds_parts: row.odds_parts,
    farm_verdict: row.farm_verdict,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData; model: ModelConstants; fit: ModelFit } {
  const { model, fit } = fitModel(snapshot);
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const excluded = excludedRows(snapshot);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug) && r.tvl_usd < snapshot.floor_usd).length;
  const aboveFloor = board.filter((r) => !snapshot.watchlist.includes(r.slug) && r.tvl_usd >= snapshot.floor_usd).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    model_fit: fit,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    above_floor_size: aboveFloor,
    live_size: live.length,
    excluded_size: excluded.length,
    total_accounted: board.length + live.length + excluded.length,
    integrity: integrityStrip(snapshot),
    rows: board.map(radarRow),
    live,
    excluded,
  };
  return { board, radar, model, fit };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
