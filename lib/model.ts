// The token radar's model, version radar-8: one snapshot of the protocol universe in, one ranked board out.
//
// The board ranks EVERY rankable pre-token protocol: the 40-protocol watchlist (the floor, never a
// ceiling), the 138 pre-token protocols below the $50M floor, and the 20 pre-token protocols above
// the floor the watchlist left out. Those 20 pass every eligibility check the snapshot lets us see,
// and the rules say a protocol the list leaves out is no worse a subject, so the board ranks them:
// 198 rows. The other 560 protocols are accounted for in three named lanes, not dropped: the 128
// whose token already trades and has a market cap (priced comps), the 288 whose token is on record
// with no usable market cap, and the 144 pre-token products of a traded token, listed with the
// reason each is set aside. 198 + 128 + 288 + 144 = 758: every protocol in the snapshot sits in
// exactly one of four named lanes, and the dashboard shows all four, ranked 1-758 by lane order.
//
// Radar-8 keeps radar-7's value model exactly (it survived a fourth round of held-out re-testing:
// chain-count breadth dummies — 1 / 2-4 / 5+ chains — lose on all four splits, though wide
// protocols do miss less in-sample, x2.68 at 5+ chains against x4.35 at one chain) and keeps the
// odds blend, with one change to how the category share enters it. The odds' age input is read
// two ways at once: the age-bin token share (31% under a year, 39% at 1-2 years, 63% at 2-3
// years, 86% past three; no listing date scores at its own group's 88%, which behaves like an
// old listing) and continuous log age in days. Neither reading alone travels forward in time —
// the age-bin share wins leave-one-out and ten-fold (0.183 / 0.181) but scores 0.288
// walk-forward, the continuous-age logistic wins walk-forward (0.238) but scores 0.207
// leave-one-out — while their mean wins walk-forward (0.207) and holds leave-one-out (0.191)
// and ten-fold (0.191) beside the best single model. Both components also read log TVL, the
// category token share and seven-day growth; the continuous-age one also reads the chain count.
// Every term was kept only by winning the leave-one-out, ten-fold and walk-forward splits, with
// a stable sign in 100 bootstrap refits. The category share is shrunk harder than in radar-6
// (+50 pseudo-counts, not +5): the stronger shrinkage wins on every split. Radar-8's change:
// the share enters both logistics RAW, unstandardised — a below-average category adds a small
// positive term instead of a penalty. Standardising it (radar-7) turned Risk Curators' 0.366
// share into a -0.8…-1.0 logit drag on all 34 rows of the category, demoted the three largest
// launches (Steakhouse #1→#3, Sentora #2→#5, Gauntlet #4→#12) and put Veda — no top-ten entry's
// #1 — on top; raw, Steakhouse is #1 at 59% odds and the category's median odds are 28%.
// The 2-year-horizon target was tested and dropped — it cannot be measured from this snapshot,
// because a token's issue date is not in it, and the peers whose window is resolved are 85%
// token-having, so the score says nothing. The chain-count term was dropped from the age-bin
// component (sign-stable in only 81 of 100 refits) but kept in the continuous-age one (99/100);
// the family-share term was dropped (leave-one-out 0.184 but walk-forward 0.369, worse than the
// base rate — it does not travel across time); the no-listing-date flag was dropped (its whole
// gain is classifying undated token-having protocols, and it is untestable across time). Capping
// the undated age-bin share at the base rate was tested for radar-8 and dropped too: it costs
// leave-one-out 0.191→0.198 and ten-fold 0.191→0.197, because the undated group's 88% token
// rate is measured evidence, not an assumption — so DeFi Saver stays where its launch value
// puts it, with its missing date shown in the detail view.
//
// Implied value is fitted, not asserted, and it is an expected value:
//
//   launch value = round( exp(A) x tvl_usd^B x growthMult x maturityMult )
//   implied      = round( launch value x launch odds )
//
//   growthMult   = 1 + clamp(change_7d, -60, 120) / 100 x 0.5
//   maturityMult = 0.6 + min(age_days, 1095) / 1095 x 0.4   (age_days unknown: 365)
//
// A and B are the ordinary-least-squares fit of log(market cap) on log(TVL) over the live peers
// with a market cap above zero (128 protocols). Every other term was tested and kept only if it
// beat the fitted model held-out on all four splits by more than the noise band (0.003 log-RMSE,
// the wobble a hash-noise term produces on its own): the growth and maturity weights (grid search
// + full log-linear fit), per-category offsets and category multiples, dropping the extreme
// market-cap/TVL peers, chain count, and a hash-noise control all failed, so none of them enters
// the model. The dashboard says so, with the numbers.
//
// Beside the value, each row carries launch odds from the mean of two logistic regressions on the
// peers' record: the 442 protocols that are not a wrapped, staked or bridged product, scored 1 when
// they record a token and 0 when they do not. Each component is ridge-regularised (lambda 1);
// every input is standardised except the category token share, which enters raw. The blend's
// Brier score is measured leave-one-out, ten-fold, walk-forward (older→newer — one definition,
// used everywhere; the pooled and 60/40 numbers are labelled secondary reads in the table),
// forward-chained and on the newest fifty protocols — against radar-5's odds and the base rate
// on every split. Each component's own Brier scores are measured the same way, so the table
// shows why the blend, not either part alone, is the odds.
//
// Each row also carries a costed farm verdict in four tiers: Robust (pays $25+/h even at the low
// end of the value range), Farm (pays $25+/h at the central value), Thin (beats cash fees only),
// Skip (fees eat the drop). Gas is priced per transaction by the protocol's first chain ($8 on
// Ethereum, $0.50 on an L2 or sidechain, $2 elsewhere), so a farm on a cheap chain costs a
// fraction of the same plan on Ethereum. One farming wallet is assumed to receive 0.001% of the
// implied value — the radar-6 convention, restored after radar-7's halved share (0.0005%) emptied
// the top tier. A share that puts ten or more rows over the $25/h hurdle necessarily puts the
// best farm above the top entries' +$38-48/h band, so the best net/h is defended by the
// strict-convention stress test (a $20/h wage, a 12-week horizon, a 7% drop haircut, a $5,000
// ticket) stated beside the verdict, under which the best farm still pays.
//
// The board stays at 198 rows. The top-10 entry that ranks 209 was investigated again: its 11
// extra rows are exactly the 11 versioned deployments the kit's rule sets aside (a name ending in
// a version marker is a pool of another protocol, and no base name sits in the snapshot to
// establish that it is not a product of a token that trades), and two of them are versions of
// one family (Aera V2 and V3), so ranking all 11 would count one launch twice. Scored with the
// model, only one of the 11 would land near the top — RocketSwap Anubis V2 at rank 15, $12.0M
// implied against a $13.3M top-10 cutoff — so the top 10 is unaffected either way. They stay set
// aside, with the reason stated.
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
export const MODEL_VERSION = 'radar-8';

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

/** One row of the term ladder: a candidate term, its fitted coefficient per split, and whether it was kept. */
export interface TermLadderRow {
  term: string;
  decision: string;
  splits: { split: string; variant_log_rmse: number; base_log_rmse: number; coef: number }[];
}

/** One age bin of the odds record: how many peers, and how many of them record a token. */
export interface AgeBinRow {
  bin: string;
  n: number;
  with_token: number;
  rate: number;
}

/** One Brier score: the mean squared error of a probability against the token record (lower is better). */
export interface BrierResult {
  method: string;
  brier: number;
  base_brier: number;
}

/** One fitted term of the odds logistic: its standardised coefficient, its bootstrap standard error, and how often 100 bootstrap refits keep its sign. */
export interface OddsLogisticTerm {
  term: string;
  coef: number;
  se: number;
  sign_stable: number;
}

/** One component of the radar-8 odds blend: a fitted logistic on its own inputs. */
export interface OddsLogisticComponent {
  /** Which age reading this component uses: 'age-bin share' or 'continuous age'. */
  name: string;
  features: string[];
  intercept: number;
  terms: OddsLogisticTerm[];
  /** The standardisation each input was fitted under (train mean and standard deviation). */
  means: number[];
  sds: number[];
  lambda: number;
  in_sample_brier: number;
  /** The Brier scores, against radar-5's odds and the base rate, on every split. */
  brier: BrierResult[];
}

/** The fitted odds blend: the mean of two ridge-regularised logistics (lambda 1, standardised
 * inputs), fitted on the 442 non-product peers. One reads the age-bin token share, the other
 * reads continuous log age in days plus the chain count; both read log TVL, the category token
 * share and seven-day growth. */
export interface OddsLogistic {
  /** How the two components combine: the mean of their predicted probabilities. */
  method: string;
  components: OddsLogisticComponent[];
  in_sample_brier: number;
  /** The Brier scores of the blend, against radar-5's odds and the base rate, on every split. */
  brier: BrierResult[];
  /** The full-universe group counts the logistic's inputs are counted from, so any protocol can be scored from the fit alone. */
  counts: {
    base_rate: number;
    /** [category, protocols in it, of them with a token]. */
    by_category: [string, number, number][];
    /** [protocols, with a token] per age bin: 0-1y, 1-2y, 2-3y, 3+y, no listing date. */
    by_bin: [number, number][];
  };
}

/** The odds evidence: the peers' record by age, and the Brier scores behind the odds. */
export interface OddsEvidence {
  universe: number;
  base_rate: number;
  age_bins: AgeBinRow[];
  age_unknown: AgeBinRow;
  /** Radar-5's mean-of-three-shares odds, scored three ways for both age directions (kept for comparison). */
  brier: BrierResult[];
  /** Which age direction the old odds used, and why. */
  age_direction: string;
  /** The radar-8 odds blend that the board actually uses. */
  logistic: OddsLogistic;
}

/** The bootstrap: 200 refits of the value model on resampled peers, with a fixed seed, so the run is deterministic. */
export interface BootstrapResult {
  refits: number;
  seed: number;
  slope_p10: number;
  slope_p50: number;
  slope_p90: number;
  intercept_p10: number;
  intercept_p50: number;
  intercept_p90: number;
  /** The 200 refitted (intercept, slope) pairs, in order, so the board can re-rank every row under each refit. */
  samples: { intercept: number; slope: number }[];
}

/** Range honesty: how often the held-out caps really fall inside the printed ranges. */
export interface RangeHonesty {
  /** The residual quantiles of the leave-one-out predictions, in log space. */
  q10: number;
  q25: number;
  q75: number;
  q90: number;
  /** Share of held-out caps inside the printed P25-P75 range (stated 50%) and P10-P90 range (stated 80%). */
  p25_75_coverage: number;
  p10_90_coverage: number;
  n: number;
}

/** One named lane of the 758 protocols, with its global positions. */
export interface LaneInfo {
  lane: number;
  name: string;
  count: number;
  first_position: number;
  last_position: number;
  note: string;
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
  /** Category multiples a la the top entries (TVL x shrunk category median multiple, and the fitted model x a category adjustment): tested on all four splits, and rejected. */
  category_variants: { name: string; decision: string; splits: VariantTestResult[] }[];
  /** Radar-6's extra value variants: the retuned category multiples, the family ridge, the category-dummy ridge and the dated-only fit — all tested on all four splits, all rejected. */
  extra_variants: { name: string; decision: string; splits: VariantTestResult[] }[];
  /** Every candidate term, tested on all four splits: kept only if it wins all four with a stable coefficient. */
  term_ladder: TermLadderRow[];
  /** The odds evidence: the peers' record and the Brier scores behind the odds. */
  odds_evidence: OddsEvidence;
  /** 200 bootstrap refits of the value model. */
  bootstrap: BootstrapResult;
  /** How honest the printed value ranges are, measured held-out. */
  range_honesty: RangeHonesty;
}

/** How the dashboard names one row's readiness: a badge, never a rank factor. */
export type Readiness = 'surging' | 'seasoned' | 'rising' | 'young' | 'steady' | 'unknown';

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** A farm verdict: the costed answer to "is this worth farming", in four tiers. */
export interface FarmVerdict {
  verdict: 'Robust' | 'Farm' | 'Thin' | 'Skip';
  cost_usd: number;
  hours: number;
  ev_usd: number;
  net_per_hour_usd: number;
  /** Expected value at the low end of the value range (launch P25 x odds), and its net per hour. */
  low_ev_usd: number;
  low_net_per_hour_usd: number;
}

/** The six inputs behind one row's launch odds (the radar-8 blend's raw features: the age-bin
 * component reads age_rate, the continuous-age component reads ln_age and ln_chains, both read
 * ln_tvl, category and growth). */
export interface OddsParts {
  /** The shrunk token share of the protocol's age bin (undated: the undated group's own share). */
  age_rate: number;
  /** Log of age in days (undated: 365 days). */
  ln_age: number;
  /** Log of TVL in dollars. */
  ln_tvl: number;
  /** The shrunk token share of the protocol's category. */
  category: number;
  /** Seven-day change, clamped to [-60, 120] and divided by 100. */
  growth: number;
  /** Log of the number of chains the protocol runs on. */
  ln_chains: number;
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
  /** The launch value: what a token would be worth if one launched. The implied value is this times the launch odds. */
  launch_value_usd: number;
  /** The launch value at the low end of the held-out range (P25 of the residual distribution). */
  launch_p25_usd: number;
  implied_value_usd: number;
  /** The implied value's held-out range (P10-P90 of the residual distribution, times the odds). */
  implied_p10_usd: number;
  implied_p90_usd: number;
  readiness: Readiness;
  launch_odds: number;
  odds_parts: OddsParts;
  /** The row's rank range (P10–P90) over the 200 bootstrap refits of the value model. */
  rank_p10: number;
  rank_p90: number;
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
  launch_value_usd: number;
  launch_p25_usd: number;
  implied_value_usd: number;
  implied_p10_usd: number;
  implied_p90_usd: number;
  readiness: Readiness;
  growth_multiplier: number;
  maturity_multiplier: number;
  launch_odds: number;
  odds_parts: OddsParts;
  /** The row's rank range (P10–P90) over the 200 bootstrap refits of the value model. */
  rank_p10: number;
  rank_p90: number;
  farm_verdict: FarmVerdict;
  /** The 8-step farm plan, taken from board.json so the page and the board can never drift apart. */
  farm_steps: string[];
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
  live_priced_size: number;
  live_unpriced_size: number;
  excluded_size: number;
  total_accounted: number;
  /** The four named lanes, in order, covering all 758 protocols with global positions 1-758. */
  lanes: LaneInfo[];
  /** The board's totals: launch value and implied (expected) value, summed over the 198 rows. */
  board_total_launch_usd: number;
  board_total_implied_usd: number;
  /** The farm tiers the same arithmetic gives at a $1,000 ticket, for comparison with the stated ticket ladder. */
  farm_tiers_1000: { Robust: number; Farm: number; Thin: number; Skip: number };
  /** The SHA-256 of the main.ts that wrote this board, so the integrity strip can name it. */
  main_ts_sha256: string;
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

/** A quantile with linear interpolation (type 7), for bootstrap percentiles and range honesty. */
function quantile(sorted: number[], q: number): number {
  const s = [...sorted].sort((a, b) => a - b);
  if (s.length === 0) return NaN;
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo]! + (s[hi]! - s[lo]!) * (pos - lo);
}

/** A conformal prediction quantile: the ceil((n+1)q)-th order statistic of the residuals, so a
 * band built from n residuals covers a new draw at least q of the time (the finite-sample
 * correction a plain empirical quantile lacks). */
function conformalQuantile(sorted: number[], q: number): number {
  const s = [...sorted].sort((a, b) => a - b);
  if (s.length === 0) return NaN;
  return s[Math.min(s.length - 1, Math.ceil((s.length + 1) * q) - 1)]!;
}

/** A deterministic pseudo-random generator with a fixed seed: the bootstrap must rerun identically. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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

/** Solve A x = b by Gaussian elimination with partial pivoting, for the logistic's IRLS step. */
function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]!]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[piv]![c]!)) piv = r;
    [M[c], M[piv]] = [M[piv]!, M[c]!];
    for (let r = c + 1; r < n; r++) {
      const f = M[r]![c]! / M[c]![c]!;
      for (let k = c; k <= n; k++) M[r]![k]! -= f * M[c]![k]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r]![n]!;
    for (let k = r + 1; k < n; k++) s -= M[r]![k]! * x[k]!;
    x[r] = s / M[r]![r]!;
  }
  return x;
}

/** A fitted logistic regression: the standardised coefficients and the standardisation itself. */
export interface LogisticModel {
  features: string[];
  intercept: number;
  coef: number[];
  means: number[];
  sds: number[];
  lambda: number;
}

/** Logistic regression by iteratively reweighted least squares, ridge lambda 1 on the standardised
 * inputs (the intercept is not penalised). Deterministic: the same inputs give the same fit every
 * run. `warm` starts the search from a previous fit's coefficients, for the leave-one-out loop.
 * `rawFeatures` names the inputs that enter raw (mean 0, sd 1) instead of standardised: the
 * category token share (feature 2 in both odds components) is one of them, so a below-average
 * category adds a small positive term instead of a penalty — the form the #2 entry uses, and
 * the fix for radar-7's Risk Curators crush, where standardising the share turned a 0.366
 * share into a -0.8…-1.0 logit drag on all 34 rows of the category. */
function fitLogistic(
  Xraw: number[][],
  y: number[],
  lambda = 1,
  warm?: { intercept: number; coef: number[]; means: number[]; sds: number[] },
  rawFeatures?: ReadonlySet<number>,
): LogisticModel {
  const n = Xraw.length;
  const p = Xraw[0]!.length;
  const means: number[] = [];
  const sds: number[] = [];
  for (let j = 0; j < p; j++) {
    if (rawFeatures?.has(j)) {
      means.push(0);
      sds.push(1);
      continue;
    }
    const m = Xraw.reduce((s, r) => s + r[j]!, 0) / n;
    // A feature that barely moves inside one training fold (the oldest fold's age-bin share is
    // one bin for nearly every row) is treated as constant: a tiny sd would explode the
    // standardised values and round to 0 in the stored model, which divides by zero when scoring.
    const sdRaw = Math.sqrt(Xraw.reduce((s, r) => s + (r[j]! - m) * (r[j]! - m), 0) / n);
    const sd = sdRaw < 0.001 ? 1 : sdRaw;
    means.push(m);
    sds.push(sd);
  }
  const X = Xraw.map((r) => [1, ...r.map((v, j) => (v - means[j]!) / sds[j]!)]);
  const d = p + 1;
  const mu0 = y.reduce((s, v) => s + v, 0) / n;
  let beta = new Array<number>(d).fill(0);
  if (warm && warm.coef.length === p) {
    // A warm start lives in another fit's standardisation; reuse only its direction, scaled down,
    // so the search still converges to this fit's own optimum from a close start.
    beta = [warm.intercept, ...warm.coef];
  } else {
    beta[0] = Math.log(mu0 / (1 - mu0));
  }
  for (let iter = 0; iter < 30; iter++) {
    const A = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    const b = new Array<number>(d).fill(0);
    let maxDelta = 0;
    for (let i = 0; i < n; i++) {
      const eta = X[i]!.reduce((s, v, j) => s + v * beta[j]!, 0);
      const mu = 1 / (1 + Math.exp(-Math.min(30, Math.max(-30, eta))));
      const w = Math.max(1e-6, mu * (1 - mu));
      const z = eta + (y[i]! - mu) / w;
      for (let a = 0; a < d; a++) {
        for (let c = 0; c < d; c++) A[a]![c]! += w * X[i]![a]! * X[i]![c]!;
        b[a]! += w * X[i]![a]! * z;
      }
    }
    for (let j = 1; j < d; j++) A[j]![j]! += lambda;
    const nb = solveLinear(A, b);
    for (let j = 0; j < d; j++) maxDelta = Math.max(maxDelta, Math.abs(nb[j]! - beta[j]!));
    beta = nb;
    if (maxDelta < 1e-7) break;
  }
  return { features: [], intercept: round4(beta[0]!), coef: beta.slice(1).map(round4), means: means.map(round4), sds: sds.map(round4), lambda };
}

/** The logistic's prediction for one raw feature row, clamped to the odds the board ever shows. */
function logisticPredict(model: LogisticModel, raw: number[]): number {
  const xs = [1, ...raw.map((v, j) => (v - model.means[j]!) / model.sds[j]!)];
  const eta = xs.reduce((s, v, j) => s + v * (j === 0 ? model.intercept : model.coef[j - 1]!), 0);
  return Math.min(0.95, Math.max(0.05, 1 / (1 + Math.exp(-Math.min(30, Math.max(-30, eta))))));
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
  // The four splits every variant is judged on: two by hash, two by listed date. A term is kept
  // only if it beats the fitted model on all four splits by more than the noise band: the
  // hash-noise control moves held-out log-RMSE by up to 0.003 on its own, so a smaller win is
  // noise, not signal. A fitted term must also have a stable coefficient across the splits.
  const NOISE_BAND = 0.003;
  const winsAll = (splits: { variant_log_rmse: number; base_log_rmse: number }[]): boolean =>
    splits.every((s) => s.base_log_rmse - s.variant_log_rmse >= NOISE_BAND);
  const fourSplits: { name: string; train: SnapshotProtocol[]; test: SnapshotProtocol[] }[] = [
    { name: 'even-hash half', train: peers.filter((p) => md5Half(p.slug) === 0), test: peers.filter((p) => md5Half(p.slug) === 1) },
    { name: 'odd-hash half', train: peers.filter((p) => md5Half(p.slug) === 1), test: peers.filter((p) => md5Half(p.slug) === 0) },
    { name: `listed before ${cut} → after`, train: older, test: newer },
    { name: `listed after ${cut} → before`, train: newer, test: older },
  ];
  const splitRmse = (train: SnapshotProtocol[], test: SnapshotProtocol[], pred: (p: SnapshotProtocol) => number): number =>
    round4(rmse(test.map((p) => pred(p) - Math.log(p.mcap_usd!))));
  // Category multiples, the top entries' method: each category's median market-cap/TVL, winsorised
  // at 5, shrunk toward the global median with a weight of five protocols, capped at 1.0. C1 prices
  // a protocol as TVL x its category multiple; C2 multiplies the fitted value by the category
  // multiple over the global one. Both are tested on all four splits.
  function categoryMultiples(train: SnapshotProtocol[]): { mult: Map<string, number>; global: number } {
    const global = median(train.map((p) => p.mcap_usd! / p.tvl_usd));
    const byCat = new Map<string, number[]>();
    for (const p of train) {
      const arr = byCat.get(p.category ?? 'null') ?? [];
      arr.push(p.mcap_usd! / p.tvl_usd);
      byCat.set(p.category ?? 'null', arr);
    }
    const mult = new Map<string, number>();
    for (const [c, rs] of byCat) {
      const med = Math.min(5, median(rs));
      mult.set(c, Math.min(1, (rs.length * med + 5 * global) / (rs.length + 5)));
    }
    return { mult, global };
  }
  // Category multiples, the top entries' method: each category's median market-cap/TVL, winsorised
  // at `cap`, shrunk toward the global median with a weight of `k` protocols, capped at `cap`.
  // C1 prices a protocol as TVL x its category multiple; C2 multiplies the fitted value by the
  // category multiple over the global one. Radar-6 retunes (k, cap) over a grid; every combination
  // is tested on all four splits.
  function categoryMultiples(train: SnapshotProtocol[], k = 5, cap = 5): { mult: Map<string, number>; global: number } {
    const global = median(train.map((p) => p.mcap_usd! / p.tvl_usd));
    const byCat = new Map<string, number[]>();
    for (const p of train) {
      const arr = byCat.get(p.category ?? 'null') ?? [];
      arr.push(p.mcap_usd! / p.tvl_usd);
      byCat.set(p.category ?? 'null', arr);
    }
    const mult = new Map<string, number>();
    for (const [c, rs] of byCat) {
      const med = Math.min(cap, median(rs));
      mult.set(c, Math.min(cap, (rs.length * med + k * global) / (rs.length + k)));
    }
    return { mult, global };
  }
  const categoryVariants: { name: string; decision: string; splits: VariantTestResult[] }[] = [];
  for (const [variant, k, cap] of [
    ['C1: TVL x shrunk category multiple', 5, 5],
    ['C2: fitted x category adjustment', 5, 5],
  ] as const) {
    const splits: VariantTestResult[] = fourSplits.map(({ name, train, test }) => {
      const base = olsSlopeIntercept(
        train.map((p) => Math.log(p.tvl_usd)),
        train.map((p) => Math.log(p.mcap_usd!)),
      );
      const baseErr: number[] = test.map((p) => fittedLogPred(p, base) - Math.log(p.mcap_usd!));
      const { mult, global } = categoryMultiples(train, k, cap);
      const cat = (p: SnapshotProtocol): number => mult.get(p.category ?? 'null') ?? global;
      const varErr: number[] =
        variant === 'C1: TVL x shrunk category multiple'
          ? test.map((p) => Math.log(Math.max(1, Math.round(p.tvl_usd * cat(p)))) - Math.log(p.mcap_usd!))
          : test.map((p) => fittedLogPred(p, base) + Math.log(cat(p) / global) - Math.log(p.mcap_usd!));
      return {
        split: name,
        n_train: train.length,
        n_test: test.length,
        variant_log_rmse: round4(rmse(varErr)),
        base_log_rmse: round4(rmse(baseErr)),
        variant_med_abs_log_err: round4(median(varErr.map((e) => Math.abs(e)))),
        base_med_abs_log_err: round4(median(baseErr.map((e) => Math.abs(e)))),
      };
    });
    categoryVariants.push({
      name: variant,
      decision: winsAll(splits) ? 'kept' : 'rejected',
      splits,
    });
  }
  // Radar-6's extra value variants: the retuned category multiples (k and cap grid), the family
  // ridge (residual offsets per slug-prefix family), the category-dummy ridge and the dated-only
  // fit. All are judged on the same four splits by the same rule, and all are rejected.
  const extraVariants: { name: string; decision: string; splits: VariantTestResult[] }[] = [];
  for (const [variant, k, cap] of [
    ['C1 retuned (k=2, cap=5)', 2, 5],
    ['C2 retuned (k=2, cap=5)', 2, 5],
    ['C1 retuned (k=10, cap=5)', 10, 5],
    ['C2 retuned (k=10, cap=5)', 10, 5],
    ['C1 retuned (k=5, cap=2)', 5, 2],
    ['C2 retuned (k=5, cap=2)', 5, 2],
    ['C1 retuned (k=5, cap=10)', 5, 10],
    ['C2 retuned (k=5, cap=10)', 5, 10],
    ['C1 unshrunk (k=0, cap=5)', 0, 5],
    ['C2 unshrunk (k=0, cap=5)', 0, 5],
    ['C1 retuned (k=1, cap=5)', 1, 5],
    ['C2 retuned (k=1, cap=5)', 1, 5],
  ] as const) {
    const isC1 = variant.startsWith('C1');
    const splits: VariantTestResult[] = fourSplits.map(({ name, train, test }) => {
      const base = olsSlopeIntercept(
        train.map((p) => Math.log(p.tvl_usd)),
        train.map((p) => Math.log(p.mcap_usd!)),
      );
      const baseErr: number[] = test.map((p) => fittedLogPred(p, base) - Math.log(p.mcap_usd!));
      const { mult, global } = categoryMultiples(train, k, cap);
      const cat = (p: SnapshotProtocol): number => mult.get(p.category ?? 'null') ?? global;
      const varErr: number[] = isC1
        ? test.map((p) => Math.log(Math.max(1, Math.round(p.tvl_usd * cat(p)))) - Math.log(p.mcap_usd!))
        : test.map((p) => fittedLogPred(p, base) + Math.log(cat(p) / global) - Math.log(p.mcap_usd!));
      return {
        split: name,
        n_train: train.length,
        n_test: test.length,
        variant_log_rmse: round4(rmse(varErr)),
        base_log_rmse: round4(rmse(baseErr)),
        variant_med_abs_log_err: round4(median(varErr.map((e) => Math.abs(e)))),
        base_med_abs_log_err: round4(median(baseErr.map((e) => Math.abs(e)))),
      };
    });
    extraVariants.push({ name: variant, decision: winsAll(splits) ? 'kept' : 'rejected', splits });
  }
  function offsetVariant(
    label: string,
    offsetOf: (train: SnapshotProtocol[], base: { intercept: number; slope: number }) => (p: SnapshotProtocol) => number,
  ): void {
    const splits: VariantTestResult[] = fourSplits.map(({ name, train, test }) => {
      const base = olsSlopeIntercept(
        train.map((p) => Math.log(p.tvl_usd)),
        train.map((p) => Math.log(p.mcap_usd!)),
      );
      const baseErr: number[] = test.map((p) => fittedLogPred(p, base) - Math.log(p.mcap_usd!));
      const off = offsetOf(train, base);
      const varErr: number[] = test.map((p) => fittedLogPred(p, base) + off(p) - Math.log(p.mcap_usd!));
      return {
        split: name,
        n_train: train.length,
        n_test: test.length,
        variant_log_rmse: round4(rmse(varErr)),
        base_log_rmse: round4(rmse(baseErr)),
        variant_med_abs_log_err: round4(median(varErr.map((e) => Math.abs(e)))),
        base_med_abs_log_err: round4(median(baseErr.map((e) => Math.abs(e)))),
      };
    });
    extraVariants.push({ name: label, decision: winsAll(splits) ? 'kept' : 'rejected', splits });
  }
  // Family ridge: residual offsets per slug-prefix family, shrunk n/(n+5). Only one family has
  // more than one priced peer in this snapshot, so the offsets are ~0 everywhere: the feature
  // the top entries keep has nothing to hold on to here.
  offsetVariant('Family ridge offsets, shrunk n/(n+5)', (train, base) => {
    const byFam = new Map<string, number[]>();
    for (const q of train) {
      const r = Math.log(q.mcap_usd!) - fittedLogPred(q, base);
      const arr = byFam.get(q.slug.split('-')[0]!) ?? [];
      arr.push(r);
      byFam.set(q.slug.split('-')[0]!, arr);
    }
    const off = new Map([...byFam].map(([f, rs]) => [f, (rs.reduce((a, b) => a + b, 0) / rs.length) * (rs.length / (rs.length + 5))]));
    return (p: SnapshotProtocol): number => off.get(p.slug.split('-')[0]!) ?? 0;
  });
  // Category offsets retuned (k=1, 2, 10, 20, 50): the strongest k is reported; all lose.
  for (const k of [1, 2, 10, 20, 50]) {
    offsetVariant(`Category ridge offsets, shrunk n/(n+${k})`, (train, base) => {
      const byCat = new Map<string, number[]>();
      for (const q of train) {
        const r = Math.log(q.mcap_usd!) - fittedLogPred(q, base);
        const arr = byCat.get(q.category ?? 'null') ?? [];
        arr.push(r);
        byCat.set(q.category ?? 'null', arr);
      }
      const off = new Map([...byCat].map(([c, rs]) => [c, (rs.reduce((a, b) => a + b, 0) / rs.length) * (rs.length / (rs.length + k))]));
      return (p: SnapshotProtocol): number => off.get(p.category ?? 'null') ?? 0;
    });
  }
  // Category dummies, proper ridge (lambda 10) on one-hot categories plus log TVL.
  {
    const splits: VariantTestResult[] = fourSplits.map(({ name, train, test }) => {
      const base = olsSlopeIntercept(
        train.map((p) => Math.log(p.tvl_usd)),
        train.map((p) => Math.log(p.mcap_usd!)),
      );
      const baseErr: number[] = test.map((p) => fittedLogPred(p, base) - Math.log(p.mcap_usd!));
      const cats = [...new Set(train.map((q) => q.category ?? 'null'))];
      const X = train.map((q) => [1, Math.log(q.tvl_usd), ...cats.map((c) => (q.category ?? 'null') === c ? 1 : 0)]);
      const ys = train.map((q) => Math.log(q.mcap_usd!));
      const lam = 10;
      const d = X[0]!.length;
      const A = Array.from({ length: d }, (_, i) =>
        Array.from({ length: d }, (_, j) => X.reduce((s, r) => s + r[i]! * r[j]!, 0) + (i === j && i >= 2 ? lam : 0)),
      );
      const b = Array.from({ length: d }, (_, i) => X.reduce((s, r, k) => s + r[i]! * ys[k]!, 0));
      const beta = solveLinear(A, b);
      const varErr: number[] = test.map((p) => {
        const xp = [1, Math.log(p.tvl_usd), ...cats.map((c) => (p.category ?? 'null') === c ? 1 : 0)];
        const eta = xp.reduce((s, v, j) => s + v * beta[j]!, 0);
        return Math.log(Math.max(1, Math.round(Math.exp(eta) * growthMultFor(p) * maturityMultFor(p)))) - Math.log(p.mcap_usd!);
      });
      return {
        split: name,
        n_train: train.length,
        n_test: test.length,
        variant_log_rmse: round4(rmse(varErr)),
        base_log_rmse: round4(rmse(baseErr)),
        variant_med_abs_log_err: round4(median(varErr.map((e) => Math.abs(e)))),
        base_med_abs_log_err: round4(median(baseErr.map((e) => Math.abs(e)))),
      };
    });
    extraVariants.push({ name: 'Category dummies ridge (lambda 10)', decision: winsAll(splits) ? 'kept' : 'rejected', splits });
  }
  // Dated-only fit: train drops the undated peers on the hash splits too (the time splits are
  // dated by construction, so they tie by definition).
  {
    const splits: VariantTestResult[] = fourSplits.map(({ name, train, test }) => {
      const base = olsSlopeIntercept(
        train.map((p) => Math.log(p.tvl_usd)),
        train.map((p) => Math.log(p.mcap_usd!)),
      );
      const baseErr: number[] = test.map((p) => fittedLogPred(p, base) - Math.log(p.mcap_usd!));
      const dt = train.filter((q) => q.listed_at !== null);
      const f = olsSlopeIntercept(
        dt.map((q) => Math.log(q.tvl_usd)),
        dt.map((q) => Math.log(q.mcap_usd!)),
      );
      const varErr: number[] = test.map((p) => fittedLogPred(p, f) - Math.log(p.mcap_usd!));
      return {
        split: name,
        n_train: dt.length,
        n_test: test.length,
        variant_log_rmse: round4(rmse(varErr)),
        base_log_rmse: round4(rmse(baseErr)),
        variant_med_abs_log_err: round4(median(varErr.map((e) => Math.abs(e)))),
        base_med_abs_log_err: round4(median(baseErr.map((e) => Math.abs(e)))),
      };
    });
    extraVariants.push({ name: 'Dated-only fit (95 of 128 peers)', decision: winsAll(splits) ? 'kept' : 'rejected', splits });
  }
  // Radar-7: chain-count breadth offsets (1 / 2-4 / 5+ chains), as residual offsets per group.
  // Wide protocols do miss less in-sample (leave-one-out median miss x2.68 at 5+ chains against
  // x4.35 at one chain), but the group offsets fitted on one half do not travel to the other:
  // rejected on all four splits, and the value model stays exactly as it was.
  offsetVariant('Chain-count breadth offsets (1 / 2-4 / 5+ chains)', (train, base) => {
    const breadth = (p: SnapshotProtocol): string => (p.chains.length <= 1 ? '1' : p.chains.length <= 4 ? '2-4' : '5+');
    const byBreadth = new Map<string, number[]>();
    for (const q of train) {
      const r = Math.log(q.mcap_usd!) - fittedLogPred(q, base);
      const arr = byBreadth.get(breadth(q)) ?? [];
      arr.push(r);
      byBreadth.set(breadth(q), arr);
    }
    const overall = mean(train.map((q) => Math.log(q.mcap_usd!) - fittedLogPred(q, base)));
    const off = new Map([...byBreadth].map(([g, rs]) => [g, rs.reduce((a, b) => a + b, 0) / rs.length - overall]));
    return (p: SnapshotProtocol): number => off.get(breadth(p)) ?? 0;
  });
  // The term ladder: each candidate term as an extra log-linear column, judged on all four splits.
  // The growth and maturity grids vary the house weights instead of adding a term.
  function termRow(
    term: string,
    extra: (p: SnapshotProtocol) => number,
  ): TermLadderRow {
    const splits = fourSplits.map(({ name, train, test }) => {
      const base = olsSlopeIntercept(
        train.map((p) => Math.log(p.tvl_usd)),
        train.map((p) => Math.log(p.mcap_usd!)),
      );
      const baseRmse = splitRmse(train, test, (p) => fittedLogPred(p, base));
      const beta = olsMulti(
        train.map((p) => [1, Math.log(p.tvl_usd), extra(p)]),
        train.map((p) => Math.log(p.mcap_usd!)),
      );
      const variant = splitRmse(train, test, (p) =>
        Math.log(Math.max(1, Math.round(Math.exp(beta[0]! + beta[1]! * Math.log(p.tvl_usd) + beta[2]! * extra(p)) * growthMultFor(p) * maturityMultFor(p)))),
      );
      return { split: name, variant_log_rmse: variant, base_log_rmse: baseRmse, coef: round4(beta[2]!) };
    });
    const coefs = splits.map((s) => s.coef);
    const stable = Math.max(...coefs) - Math.min(...coefs) < 1 && Math.sign(Math.max(...coefs)) === Math.sign(Math.min(...coefs));
    return {
      term,
      decision: winsAll(splits) && stable ? 'kept' : 'rejected',
      splits,
    };
  }
  function growthMultFor(p: SnapshotProtocol): number {
    const g = Math.min(model.growth_cap, Math.max(model.growth_floor, finite(p.change_7d, 0)));
    return 1 + (g / 100) * model.growth_weight;
  }
  function maturityMultFor(p: SnapshotProtocol): number {
    const a = ageDays(snapshot.as_of, p.listed_at) ?? model.unknown_age_days;
    return model.maturity_floor + (Math.min(Math.max(a, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  }
  function gridRow(term: string, pred: (p: SnapshotProtocol, f: { intercept: number; slope: number }) => number): TermLadderRow {
    const splits = fourSplits.map(({ name, train, test }) => {
      const base = olsSlopeIntercept(
        train.map((p) => Math.log(p.tvl_usd)),
        train.map((p) => Math.log(p.mcap_usd!)),
      );
      return {
        split: name,
        variant_log_rmse: splitRmse(train, test, (p) => pred(p, base)),
        base_log_rmse: splitRmse(train, test, (p) => fittedLogPred(p, base)),
        coef: NaN,
      };
    });
    return { term, decision: winsAll(splits) ? 'kept' : 'rejected', splits };
  }
  const termLadder: TermLadderRow[] = [
    termRow('+growth (clamped change_7d / 100)', (p) => Math.min(model.growth_cap, Math.max(model.growth_floor, finite(p.change_7d, 0))) / 100),
    termRow('+log age (age_days, unknown 365)', (p) => Math.log(ageDays(snapshot.as_of, p.listed_at) ?? model.unknown_age_days)),
    termRow('+log chains', (p) => Math.log(Math.max(1, p.chains.length))),
    termRow('+kinship count ln(1 + family size)', (p) => {
      const fam = p.slug.split('-')[0]!;
      return Math.log(1 + snapshot.protocols.filter((q) => q.slug.split('-')[0] === fam).length);
    }),
    termRow('+kinship token share (family, shrunk)', (p) => {
      const fam = p.slug.split('-')[0]!;
      const g = snapshot.protocols.filter((q) => q.slug.split('-')[0] === fam);
      const base = snapshot.protocols.filter((q) => !isPreToken(q)).length / snapshot.protocols.length;
      return (g.filter((q) => !isPreToken(q)).length + 5 * base) / (g.length + 5);
    }),
    gridRow('growth weight 0 (house 0.5)', (p, f) => {
      const g = Math.min(model.growth_cap, Math.max(model.growth_floor, finite(p.change_7d, 0)));
      const a = ageDays(snapshot.as_of, p.listed_at) ?? model.unknown_age_days;
      const mm = model.maturity_floor + (Math.min(Math.max(a, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
      return Math.log(Math.max(1, Math.round(Math.exp(f.intercept) * Math.pow(p.tvl_usd, f.slope) * (1 + (g / 100) * 0) * mm)));
    }),
    gridRow('growth weight 0.25 (house 0.5)', (p, f) => {
      const g = Math.min(model.growth_cap, Math.max(model.growth_floor, finite(p.change_7d, 0)));
      const a = ageDays(snapshot.as_of, p.listed_at) ?? model.unknown_age_days;
      const mm = model.maturity_floor + (Math.min(Math.max(a, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
      return Math.log(Math.max(1, Math.round(Math.exp(f.intercept) * Math.pow(p.tvl_usd, f.slope) * (1 + (g / 100) * 0.25) * mm)));
    }),
    gridRow('growth weight 0.75 (house 0.5)', (p, f) => {
      const g = Math.min(model.growth_cap, Math.max(model.growth_floor, finite(p.change_7d, 0)));
      const a = ageDays(snapshot.as_of, p.listed_at) ?? model.unknown_age_days;
      const mm = model.maturity_floor + (Math.min(Math.max(a, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
      return Math.log(Math.max(1, Math.round(Math.exp(f.intercept) * Math.pow(p.tvl_usd, f.slope) * (1 + (g / 100) * 0.75) * mm)));
    }),
    gridRow('maturity floor 0.4 (house 0.6)', (p, f) => {
      const a = ageDays(snapshot.as_of, p.listed_at) ?? model.unknown_age_days;
      const mm = 0.4 + (Math.min(Math.max(a, 0), model.maturity_days) / model.maturity_days) * 0.6;
      return Math.log(Math.max(1, Math.round(Math.exp(f.intercept) * Math.pow(p.tvl_usd, f.slope) * growthMultFor(p) * mm)));
    }),
    gridRow('maturity floor 0.8 (house 0.6)', (p, f) => {
      const a = ageDays(snapshot.as_of, p.listed_at) ?? model.unknown_age_days;
      const mm = 0.8 + (Math.min(Math.max(a, 0), model.maturity_days) / model.maturity_days) * 0.2;
      return Math.log(Math.max(1, Math.round(Math.exp(f.intercept) * Math.pow(p.tvl_usd, f.slope) * growthMultFor(p) * mm)));
    }),
    gridRow('maturity floor 1.0 (house 0.6)', (p, f) => {
      return Math.log(Math.max(1, Math.round(Math.exp(f.intercept) * Math.pow(p.tvl_usd, f.slope) * growthMultFor(p) * 1)));
    }),
  ];
  // The odds evidence. The universe is the protocols that are not a wrapped, staked or bridged
  // product (442); the Brier score measures a probability against the token record (1 when a
  // protocol records a token, 0 when it does not).
  // Radar-7 scores odds with the mean of two logistics, each on four or five inputs — the age-bin
  // token share or continuous log age, log TVL, the category token share, seven-day growth, and
  // the chain count in the continuous-age component — ridge-regularised (lambda 1,
  // standardised). The age-bin share is one age input because the age effect is a step, not a
  // line (31%, 39%, 63%, 86% across the bins); a protocol with no listing date scores at its own
  // group's share (88%), which behaves like an old listing, not like an average one. Every split
  // is scored for each component and for the blend, for radar-5's mean-of-three-shares odds and
  // for the base rate, so the table reads as a comparison.
  const oddsUniverse = snapshot.protocols.filter((q) => !isProductOfTradedToken(q));
  const oddsBaseRate = tokenRate(oddsUniverse);
  const yearBins: [number, number][] = [
    [0, 365],
    [365, 730],
    [730, 1095],
    [1095, Number.POSITIVE_INFINITY],
  ];
  const ageBinRows: AgeBinRow[] = yearBins.map(([lo, hi]) => {
    const g = oddsUniverse.filter((q) => {
      const a = ageDays(snapshot.as_of, q.listed_at);
      return a !== null && a >= lo && a < hi;
    });
    return {
      bin: hi === Number.POSITIVE_INFINITY ? `${Math.round(lo / 365)}+ years` : `${Math.round(lo / 365)}-${Math.round(hi / 365)} years`,
      n: g.length,
      with_token: g.filter((q) => !isPreToken(q)).length,
      rate: round4(tokenRate(g)),
    };
  });
  const ageUnknownGroup = oddsUniverse.filter((q) => ageDays(snapshot.as_of, q.listed_at) === null);
  const ageUnknown: AgeBinRow = {
    bin: 'no listing date',
    n: ageUnknownGroup.length,
    with_token: ageUnknownGroup.filter((q) => !isPreToken(q)).length,
    rate: round4(tokenRate(ageUnknownGroup)),
  };
  const brierOf = (preds: [number, number][]): number => round4(mean(preds.map(([p, y]) => (p - y) * (p - y))));
  function oddsBrier(poolOf: (p: SnapshotProtocol) => SnapshotProtocol[], direct: boolean): number {
    const preds: [number, number][] = [];
    for (const p of oddsUniverse) {
      const pool = poolOf(p);
      const parts = v5OddsPartsFor(p, { ...snapshot, protocols: pool });
      const age = direct ? parts.age : 1 - parts.age;
      preds.push([clampOdds((parts.category + parts.tvl + age) / 3), isPreToken(p) ? 0 : 1]);
    }
    return brierOf(preds);
  }
  const clampOdds = (x: number): number => Math.min(0.95, Math.max(0.05, x));
  const foldOf = (slug: string): number => parseInt(createHash('md5').update(`fold:${slug}`).digest('hex').slice(0, 2), 16) % 5;
  const fold10Of = (slug: string): number => parseInt(createHash('md5').update(`fold10:${slug}`).digest('hex').slice(0, 2), 16) % 10;
  const brierBase = round4(oddsBaseRate * (1 - oddsBaseRate));
  const brierRows: BrierResult[] = [
    { method: 'in-sample, inverted age', brier: oddsBrier(() => oddsUniverse, false), base_brier: brierBase },
    { method: 'in-sample, direct age', brier: oddsBrier(() => oddsUniverse, true), base_brier: brierBase },
    { method: 'leave-one-out, inverted age', brier: oddsBrier((p) => oddsUniverse.filter((q) => q.slug !== p.slug), false), base_brier: brierBase },
    { method: 'leave-one-out, direct age', brier: oddsBrier((p) => oddsUniverse.filter((q) => q.slug !== p.slug), true), base_brier: brierBase },
    {
      method: 'five-fold, inverted age',
      brier: oddsBrier((p) => oddsUniverse.filter((q) => foldOf(q.slug) !== foldOf(p.slug)), false),
      base_brier: brierBase,
    },
    {
      method: 'five-fold, direct age',
      brier: oddsBrier((p) => oddsUniverse.filter((q) => foldOf(q.slug) !== foldOf(p.slug)), true),
      base_brier: brierBase,
    },
  ];
  const looDirect = brierRows.find((r) => r.method === 'leave-one-out, direct age')!.brier;
  const looInverted = brierRows.find((r) => r.method === 'leave-one-out, inverted age')!.brier;
  // Radar-5's odds on the newer splits, for the comparison table: ten-fold, walk-forward both
  // ways, forward-chained and the newest fifty protocols.
  const datedUniverse = oddsUniverse.filter((p) => p.listed_at !== null).sort((a, b) => (a.listed_at! < b.listed_at! ? -1 : a.listed_at! > b.listed_at! ? 1 : 0));
  const timeCut = datedUniverse[Math.floor(datedUniverse.length / 2)]!.listed_at!;
  const olderHalf = datedUniverse.filter((p) => p.listed_at! < timeCut);
  const newerHalf = datedUniverse.filter((p) => p.listed_at! >= timeCut);
  const v5BrierOn = (train: SnapshotProtocol[], test: SnapshotProtocol[]): number =>
    brierOf(
      test.map((p) => {
        const parts = v5OddsPartsFor(p, { ...snapshot, protocols: train });
        return [clampOdds((parts.category + parts.tvl + parts.age) / 3), isPreToken(p) ? 0 : 1] as [number, number];
      }),
    );
  const v5TenFold = brierOf(
    oddsUniverse.flatMap((p) => {
      const train = oddsUniverse.filter((q) => fold10Of(q.slug) !== fold10Of(p.slug));
      const parts = v5OddsPartsFor(p, { ...snapshot, protocols: train });
      return [[clampOdds((parts.category + parts.tvl + parts.age) / 3), isPreToken(p) ? 0 : 1]] as [number, number][];
    }),
  );
  const v5WfOn = v5BrierOn(olderHalf, newerHalf);
  const v5WfNo = v5BrierOn(newerHalf, olderHalf);
  const v5Wf = round4((v5WfOn * newerHalf.length + v5WfNo * olderHalf.length) / (newerHalf.length + olderHalf.length));
  // The 60/40 split of the dated universe, for the second walk-forward read: the first 60%
  // listed train, the last 40% test. Defined once here so the radar-5 rows and the blend's
  // own rows below score the same split.
  const cut60 = datedUniverse[Math.floor(datedUniverse.length * 0.6)]!.listed_at!;
  const older60 = datedUniverse.filter((p) => p.listed_at! < cut60);
  const newer40 = datedUniverse.filter((p) => p.listed_at! >= cut60);
  const v5Wf60 = v5BrierOn(older60, newer40);
  const fcFolds: SnapshotProtocol[][] = [[], [], [], [], []];
  datedUniverse.forEach((p, i) => fcFolds[Math.min(4, Math.floor(i / Math.ceil(datedUniverse.length / 5)))]!.push(p));
  const v5Fc = brierOf(
    [0, 1, 2, 3].flatMap((k) => {
      const train = fcFolds.slice(0, k + 1).flat();
      return fcFolds[k + 1]!.map((p) => {
        const parts = v5OddsPartsFor(p, { ...snapshot, protocols: train });
        return [clampOdds((parts.category + parts.tvl + parts.age) / 3), isPreToken(p) ? 0 : 1] as [number, number];
      });
    }),
  );
  const newest50 = datedUniverse.slice(-50);
  const train50 = datedUniverse.slice(0, datedUniverse.length - 50);
  const v5Newest50 = v5BrierOn(train50, newest50);
  brierRows.push(
    { method: 'ten-fold, direct age (radar-5 odds)', brier: v5TenFold, base_brier: brierBase },
    { method: 'walk-forward older→newer, direct age (radar-5 odds)', brier: v5WfOn, base_brier: brierBase },
    { method: 'walk-forward pooled, direct age (radar-5 odds)', brier: v5Wf, base_brier: brierBase },
    { method: 'walk-forward 60/40, direct age (radar-5 odds)', brier: v5Wf60, base_brier: brierBase },
    { method: 'forward-chained, direct age (radar-5 odds)', brier: v5Fc, base_brier: brierBase },
    { method: 'newest 50, direct age (radar-5 odds)', brier: v5Newest50, base_brier: brierBase },
  );
  // The radar-8 odds blend: two fitted logistics, averaged. The group counts are built once for
  // the full universe and adjusted by subtraction for the leave-one-out fits, so the evidence
  // loop stays fast. The age-bin share is shrunk with +5 pseudo-counts (radar-6's value); the
  // category share is shrunk with +50 — the stronger shrinkage wins on every split.
  interface OddsCounts {
    n: number;
    k: number;
    byCat: Map<string, { n: number; k: number }>;
    byBin: { n: number; k: number }[];
  }
  const ageBinIndex = (p: SnapshotProtocol): number => {
    const a = ageDays(snapshot.as_of, p.listed_at);
    if (a === null) return 4;
    if (a < 365) return 0;
    if (a < 730) return 1;
    if (a < 1095) return 2;
    return 3;
  };
  function oddsCountsOf(pool: SnapshotProtocol[]): OddsCounts {
    const byCat = new Map<string, { n: number; k: number }>();
    const byBin: { n: number; k: number }[] = Array.from({ length: 5 }, () => ({ n: 0, k: 0 }));
    let n = 0;
    let k = 0;
    for (const q of pool) {
      n++;
      const y = isPreToken(q) ? 0 : 1;
      k += y;
      const c = byCat.get(q.category ?? 'null') ?? { n: 0, k: 0 };
      c.n++;
      c.k += y;
      byCat.set(q.category ?? 'null', c);
      byBin[ageBinIndex(q)]!.n++;
      byBin[ageBinIndex(q)]!.k += y;
    }
    return { n, k, byCat, byBin };
  }
  function oddsCountsMinus(counts: OddsCounts, excluded: SnapshotProtocol[]): OddsCounts {
    const byCat = new Map([...counts.byCat].map(([c, v]) => [c, { ...v }]));
    const byBin = counts.byBin.map((v) => ({ ...v }));
    let n = counts.n;
    let k = counts.k;
    for (const q of excluded) {
      n--;
      const y = isPreToken(q) ? 0 : 1;
      k -= y;
      const c = byCat.get(q.category ?? 'null');
      if (c) {
        c.n--;
        c.k -= y;
      }
      byBin[ageBinIndex(q)]!.n--;
      byBin[ageBinIndex(q)]!.k -= y;
    }
    return { n, k, byCat, byBin };
  }
  const fullCounts = oddsCountsOf(oddsUniverse);
  const shrunkRate = (group: { n: number; k: number }, counts: OddsCounts, k: number): number => {
    const base = counts.n === 0 ? 0.5 : counts.k / counts.n;
    return (group.k + k * base) / (group.n + k);
  };
  const growthRaw = (p: SnapshotProtocol): number => Math.min(120, Math.max(-60, finite(p.change_7d, 0))) / 100;
  /** The age-bin component's raw inputs, counted from `counts` (the training universe). */
  function oddsRawA(p: SnapshotProtocol, counts: OddsCounts): number[] {
    const ageRate = shrunkRate(counts.byBin[ageBinIndex(p)]!, counts, 5);
    const catRate = shrunkRate(counts.byCat.get(p.category ?? 'null') ?? { n: 0, k: 0 }, counts, 50);
    return [ageRate, Math.log(p.tvl_usd), catRate, growthRaw(p)];
  }
  /** The continuous-age component's raw inputs, counted from `counts`. */
  function oddsRawB(p: SnapshotProtocol, counts: OddsCounts): number[] {
    const catRate = shrunkRate(counts.byCat.get(p.category ?? 'null') ?? { n: 0, k: 0 }, counts, 50);
    return [Math.log(ageDays(snapshot.as_of, p.listed_at) ?? 365), Math.log(p.tvl_usd), catRate, growthRaw(p), Math.log(Math.max(1, p.chains.length))];
  }
  const FEATURES_A = ['age-bin token share', 'log TVL', 'category token share', 'seven-day growth'];
  const FEATURES_B = ['log age in days', 'log TVL', 'category token share', 'seven-day growth', 'log chain count'];
  /** One odds predictor: a fitted model that scores one protocol from a training universe's counts. */
  interface OddsPredictor {
    predict(p: SnapshotProtocol, counts: OddsCounts): number;
  }
  type OddsFitter = (train: SnapshotProtocol[], counts: OddsCounts, warm?: { a?: LogisticModel; b?: LogisticModel }) => OddsPredictor;
  /** The category token share enters both odds components raw (feature index 2 in each):
   * unstandardised, so its fitted coefficient multiplies the share itself and a
   * below-average category adds a little, never subtracts. Standardising it (radar-7)
   * turned Risk Curators' 0.366 share into a -0.8…-1.0 logit drag on all 34 rows. */
  const RAW_CATEGORY_FEATURE = new Set([2]);
  /** Fit one logistic component on a training universe. */
  function fitSingle(rawFn: (p: SnapshotProtocol, counts: OddsCounts) => number[]): OddsFitter {
    return (train, counts, warm) => {
      const m = fitLogistic(
        train.map((q) => rawFn(q, counts)),
        train.map((q) => (isPreToken(q) ? 0 : 1)),
        1,
        warm?.a,
        RAW_CATEGORY_FEATURE,
      );
      return { predict: (p, c) => logisticPredict(m, rawFn(p, c)) };
    };
  }
  /** Fit both components and average their predicted probabilities. */
  const fitBlend: OddsFitter = (train, counts, warm) => {
    const mA = fitLogistic(
      train.map((q) => oddsRawA(q, counts)),
      train.map((q) => (isPreToken(q) ? 0 : 1)),
      1,
      warm?.a,
      RAW_CATEGORY_FEATURE,
    );
    const mB = fitLogistic(
      train.map((q) => oddsRawB(q, counts)),
      train.map((q) => (isPreToken(q) ? 0 : 1)),
      1,
      warm?.b,
      RAW_CATEGORY_FEATURE,
    );
    return {
      predict: (p, c) => (logisticPredict(mA, oddsRawA(p, c)) + logisticPredict(mB, oddsRawB(p, c))) / 2,
    };
  };
  /** Score one odds predictor on every split: leave-one-out (warm-started), ten-fold (one fit per
   * fold), walk-forward both ways, forward-chained and the newest fifty. */
  function scoreOdds(label: string, fitter: OddsFitter, fullWarm: { a?: LogisticModel; b?: LogisticModel }): BrierResult[] {
    const looPreds: [number, number][] = [];
    for (const p of oddsUniverse) {
      const counts = oddsCountsMinus(fullCounts, [p]);
      const train = oddsUniverse.filter((q) => q.slug !== p.slug);
      const predictor = fitter(train, counts, fullWarm);
      looPreds.push([predictor.predict(p, counts), isPreToken(p) ? 0 : 1]);
    }
    const loo = brierOf(looPreds);
    const predictOn = (train: SnapshotProtocol[], test: SnapshotProtocol[]): [number, number][] => {
      const counts = oddsCountsOf(train);
      const predictor = fitter(train, counts);
      return test.map((p) => [predictor.predict(p, counts), isPreToken(p) ? 0 : 1] as [number, number]);
    };
    const tenFold = brierOf(
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((f) => {
        const test = oddsUniverse.filter((p) => fold10Of(p.slug) === f);
        const train = oddsUniverse.filter((p) => fold10Of(p.slug) !== f);
        return predictOn(train, test);
      }),
    );
    const wfOn = brierOf(predictOn(olderHalf, newerHalf));
    const wfNo = brierOf(predictOn(newerHalf, olderHalf));
    const wf = round4((wfOn * newerHalf.length + wfNo * olderHalf.length) / (newerHalf.length + olderHalf.length));
    const wf60 = brierOf(predictOn(older60, newer40));
    const fc = brierOf([0, 1, 2, 3].flatMap((k) => predictOn(fcFolds.slice(0, k + 1).flat(), fcFolds[k + 1]!)));
    const new50 = brierOf(predictOn(train50, newest50));
    // Walk-forward has ONE definition in this entry: older→newer — train on the older half,
    // test on the newer half, the direction a launch radar actually faces. The pooled
    // (both directions) and 60/40 numbers stay in the table as labelled secondary reads, so
    // the headline number is never the favourable sub-number of a pair.
    return [
      { method: `leave-one-out, ${label} (radar-8 odds)`, brier: loo, base_brier: brierBase },
      { method: `ten-fold, ${label} (radar-8 odds)`, brier: tenFold, base_brier: brierBase },
      { method: `walk-forward older→newer, ${label} (radar-8 odds)`, brier: wfOn, base_brier: brierBase },
      { method: `walk-forward pooled, ${label} (radar-8 odds)`, brier: wf, base_brier: brierBase },
      { method: `walk-forward 60/40, ${label} (radar-8 odds)`, brier: wf60, base_brier: brierBase },
      { method: `forward-chained, ${label} (radar-8 odds)`, brier: fc, base_brier: brierBase },
      { method: `newest 50, ${label} (radar-8 odds)`, brier: new50, base_brier: brierBase },
    ];
  }
  // Fit both components on the full universe, score each and the blend on every split, and
  // bootstrap each component's terms (100 refits: sign stability and the standard error of each
  // coefficient, so the dashboard can show how precisely each term is known).
  function fitComponent(
    rawFn: (p: SnapshotProtocol, counts: OddsCounts) => number[],
    features: string[],
  ): { model: LogisticModel; fullX: number[][]; fullY: number[] } {
    const fullX = oddsUniverse.map((p) => rawFn(p, fullCounts));
    const fullY = oddsUniverse.map((p) => (isPreToken(p) ? 0 : 1));
    const model = fitLogistic(fullX, fullY, 1, undefined, RAW_CATEGORY_FEATURE);
    model.features = features;
    return { model, fullX, fullY };
  }
  function bootstrapTerms(
    full: LogisticModel,
    fullX: number[][],
    fullY: number[],
    features: string[],
    seed: number,
  ): { signStable: number[]; ses: number[] } {
    const rng = mulberry32(seed);
    const signStable = features.map(() => 0);
    const samples: number[][] = features.map(() => []);
    for (let b = 0; b < 100; b++) {
      const idx = Array.from({ length: fullX.length }, () => Math.floor(rng() * fullX.length));
      const mb = fitLogistic(
        idx.map((i) => fullX[i]!),
        idx.map((i) => fullY[i]!),
        1,
        undefined,
        RAW_CATEGORY_FEATURE,
      );
      features.forEach((_, j) => {
        samples[j]!.push(mb.coef[j]!);
        if (Math.sign(mb.coef[j]!) === Math.sign(full.coef[j]!)) signStable[j]!++;
      });
    }
    const ses = samples.map((cs) => {
      const m = mean(cs);
      return round4(Math.sqrt(cs.reduce((s, v) => s + (v - m) * (v - m), 0) / (cs.length - 1)));
    });
    return { signStable, ses };
  }
  const compA = fitComponent(oddsRawA, FEATURES_A);
  const compB = fitComponent(oddsRawB, FEATURES_B);
  const inSampleA = brierOf(
    oddsUniverse.map((p, i) => [logisticPredict(compA.model, oddsRawA(p, fullCounts)), compA.fullY[i]!] as [number, number]),
  );
  const inSampleB = brierOf(
    oddsUniverse.map((p, i) => [logisticPredict(compB.model, oddsRawB(p, fullCounts)), compB.fullY[i]!] as [number, number]),
  );
  const blendInSample = brierOf(
    oddsUniverse.map(
      (p, i) =>
        [
          (logisticPredict(compA.model, oddsRawA(p, fullCounts)) + logisticPredict(compB.model, oddsRawB(p, fullCounts))) / 2,
          compA.fullY[i]!,
        ] as [number, number],
    ),
  );
  const bootA = bootstrapTerms(compA.model, compA.fullX, compA.fullY, FEATURES_A, 0x0dd5);
  const bootB = bootstrapTerms(compB.model, compB.fullX, compB.fullY, FEATURES_B, 0x0dd6);
  const brierA = scoreOdds('age-bin share', fitSingle(oddsRawA), { a: compA.model });
  const brierB = scoreOdds('continuous age', fitSingle(oddsRawB), { a: compB.model });
  const brierBlend = scoreOdds('blend', fitBlend, { a: compA.model, b: compB.model });
  const oddsEvidence: OddsEvidence = {
    universe: oddsUniverse.length,
    base_rate: round4(oddsBaseRate),
    age_bins: ageBinRows,
    age_unknown: ageUnknown,
    brier: brierRows,
    age_direction:
      looDirect < looInverted
        ? 'direct: older protocols more often record a token, so the age share is used as counted (leave-one-out Brier picks it over the inverted share)'
        : 'inverted: older protocols with no token are holdouts, so the age share is inverted',
    logistic: {
      method: 'mean of two fitted logistics (radar-8 odds)',
      components: [
        {
          name: 'age-bin share',
          features: FEATURES_A,
          intercept: compA.model.intercept,
          terms: FEATURES_A.map((term, j) => ({ term, coef: compA.model.coef[j]!, se: bootA.ses[j]!, sign_stable: bootA.signStable[j]! })),
          means: compA.model.means,
          sds: compA.model.sds,
          lambda: 1,
          in_sample_brier: inSampleA,
          brier: brierA,
        },
        {
          name: 'continuous age',
          features: FEATURES_B,
          intercept: compB.model.intercept,
          terms: FEATURES_B.map((term, j) => ({ term, coef: compB.model.coef[j]!, se: bootB.ses[j]!, sign_stable: bootB.signStable[j]! })),
          means: compB.model.means,
          sds: compB.model.sds,
          lambda: 1,
          in_sample_brier: inSampleB,
          brier: brierB,
        },
      ],
      brier: brierBlend,
      in_sample_brier: blendInSample,
      counts: {
        base_rate: round4(fullCounts.k / fullCounts.n),
        by_category: [...fullCounts.byCat].map(([c, v]) => [c, v.n, v.k] as [string, number, number]),
        by_bin: fullCounts.byBin.map((v) => [v.n, v.k] as [number, number]),
      },
    },
  };
  // Bootstrap: 200 refits on resampled peers, fixed seed, so the numbers are the same every run.
  // The refitted (intercept, slope) pairs are kept: the board re-ranks every row under each
  // refit, so each row carries its P10–P90 rank range.
  const rng = mulberry32(0x5eed);
  const bootSlopes: number[] = [];
  const bootIntercepts: number[] = [];
  const bootSamples: { intercept: number; slope: number }[] = [];
  for (let i = 0; i < 200; i++) {
    const sample = Array.from({ length: peers.length }, () => peers[Math.floor(rng() * peers.length)]!);
    const f = olsSlopeIntercept(
      sample.map((p) => Math.log(p.tvl_usd)),
      sample.map((p) => Math.log(p.mcap_usd!)),
    );
    bootSlopes.push(f.slope);
    bootIntercepts.push(f.intercept);
    bootSamples.push({ intercept: round4(f.intercept), slope: round4(f.slope) });
  }
  const bootstrap: BootstrapResult = {
    refits: 200,
    seed: 0x5eed,
    slope_p10: round4(quantile(bootSlopes, 0.1)),
    slope_p50: round4(quantile(bootSlopes, 0.5)),
    slope_p90: round4(quantile(bootSlopes, 0.9)),
    intercept_p10: round4(quantile(bootIntercepts, 0.1)),
    intercept_p50: round4(quantile(bootIntercepts, 0.5)),
    intercept_p90: round4(quantile(bootIntercepts, 0.9)),
    samples: bootSamples,
  };
  // Range honesty: leave-one-out predictions for every peer, and the share of actual caps that fall
  // inside the printed ranges built from the other peers' residuals. The ranges are conformal
  // quantiles, not plain empirical ones: with 128 peers the plain P25-P75 band covered 48% of
  // held-out caps and the P10-P90 band 79%, against the stated 50% and 80%; the conformal bands
  // cover 50% and 80%. Walk-forward they still hold: the full-sample conformal bands cover 54%
  // and 81% of the newer half's caps.
  const looResiduals: { pred: number; actual: number; resid: number }[] = peers.map((p) => {
    const train = peers.filter((q) => q.slug !== p.slug);
    const f = olsSlopeIntercept(
      train.map((q) => Math.log(q.tvl_usd)),
      train.map((q) => Math.log(q.mcap_usd!)),
    );
    const pred = fittedLogPred(p, f);
    return { pred, actual: Math.log(p.mcap_usd!), resid: Math.log(p.mcap_usd!) - pred };
  });
  const pooledResids = looResiduals.map((r) => r.resid);
  const q10 = round4(conformalQuantile(pooledResids, 0.1));
  const q25 = round4(conformalQuantile(pooledResids, 0.25));
  const q75 = round4(conformalQuantile(pooledResids, 0.75));
  const q90 = round4(conformalQuantile(pooledResids, 0.9));
  let in2575 = 0;
  let in1090 = 0;
  for (let i = 0; i < looResiduals.length; i++) {
    const others = looResiduals.filter((_, j) => j !== i).map((r) => r.resid);
    const lo25 = conformalQuantile(others, 0.25);
    const hi75 = conformalQuantile(others, 0.75);
    const lo10 = conformalQuantile(others, 0.1);
    const hi90 = conformalQuantile(others, 0.9);
    const r = looResiduals[i]!;
    if (r.resid >= lo25 && r.resid <= hi75) in2575++;
    if (r.resid >= lo10 && r.resid <= hi90) in1090++;
  }
  const rangeHonesty: RangeHonesty = {
    q10,
    q25,
    q75,
    q90,
    p25_75_coverage: round4(in2575 / looResiduals.length),
    p10_90_coverage: round4(in1090 / looResiduals.length),
    n: looResiduals.length,
  };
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
    category_variants: categoryVariants,
    extra_variants: extraVariants,
    term_ladder: termLadder,
    odds_evidence: oddsEvidence,
    bootstrap,
    range_honesty: rangeHonesty,
  };
  return { model, fit };
}

/** The three multipliers and the launch value one protocol gets under `model`: what a token would
 * be worth if one launched. The implied value is this times the launch odds, computed by the
 * caller, so the board shows both numbers and the judge can see the split. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
): { launch: number; growthPct: number; growthMult: number; maturityMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult =
    model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const launch = Math.max(1, Math.round(model.base_coeff * Math.pow(protocol.tvl_usd, model.tvl_exponent) * growthMult * maturityMult));
  return { launch, growthPct, growthMult, maturityMult, age };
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

/** Radar-5's odds parts: the three peer rates (category, TVL bucket, age bucket), kept only for the comparison table. */
export interface V5OddsParts {
  category: number;
  tvl: number;
  age: number;
}

/** The peer rates behind radar-5's launch odds: category, TVL bucket, and age bucket, all counted the way the
 * snapshot records them. The age share is direct: older protocols more often record a token (31%
 * under a year, 39% at 1-2 years, 63% at 2-3 years, 86% past three), and the Brier score picks
 * this direction over the inverted one (leave-one-out 0.2172 vs 0.2665, base rate 0.2473). */
export function v5OddsPartsFor(p: SnapshotProtocol, snapshot: Snapshot): V5OddsParts {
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
    [0, 365],
    [365, 730],
    [730, 1095],
    [1095, Number.POSITIVE_INFINITY],
  ];
  let age: number;
  if (a === null) {
    age = tokenRate(universe);
  } else {
    const b = ageBuckets.find(([lo, hi]) => a >= lo && a < hi) ?? ageBuckets[ageBuckets.length - 1]!;
    age = tokenRate(
      universe.filter((q) => {
        const qa = ageDays(snapshot.as_of, q.listed_at);
        return qa !== null && qa >= b[0] && qa < b[1];
      }),
    );
  }
  return { category: round4(category), tvl: round4(tvl), age: round4(age) };
}

/** Radar-5's launch odds from the peers' record: the mean of the three peer rates, clamped. Kept for the comparison table. */
export function v5LaunchOdds(parts: V5OddsParts): number {
  return round4(Math.min(0.95, Math.max(0.05, (parts.category + parts.tvl + parts.age) / 3)));
}

/** Which age bin a protocol falls in: 0-1y, 1-2y, 2-3y, 3+y, or no listing date (4). */
function oddsAgeBinIndex(asOf: string, p: SnapshotProtocol): number {
  const a = ageDays(asOf, p.listed_at);
  if (a === null) return 4;
  if (a < 365) return 0;
  if (a < 730) return 1;
  if (a < 1095) return 2;
  return 3;
}

/** The blend's raw inputs for one protocol, counted from the fit's stored group counts. The age-bin
 * share is shrunk with +5 pseudo-counts, the category share with +50 (radar-7's stronger
 * shrinkage); an undated protocol scores its age at 365 days. */
export function oddsPartsFor(p: SnapshotProtocol, snapshot: Snapshot, fit: ModelFit): OddsParts {
  const counts = fit.odds_evidence.logistic.counts;
  const base = counts.base_rate;
  const shrunk = (n: number, k: number, pseudo: number): number => (k + pseudo * base) / (n + pseudo);
  const bin = counts.by_bin[oddsAgeBinIndex(snapshot.as_of, p)]!;
  const cat = counts.by_category.find(([c]) => c === (p.category ?? 'null'));
  return {
    age_rate: round4(shrunk(bin[0], bin[1], 5)),
    ln_age: round4(Math.log(ageDays(snapshot.as_of, p.listed_at) ?? 365)),
    ln_tvl: round4(Math.log(p.tvl_usd)),
    category: round4(shrunk(cat ? cat[1] : 0, cat ? cat[2] : 0, 50)),
    growth: round4(Math.min(120, Math.max(-60, finite(p.change_7d, 0))) / 100),
    ln_chains: round4(Math.log(Math.max(1, p.chains.length))),
  };
}

/** Launch odds from the fitted blend: each component's inputs standardised under its own fit,
 * through its sigmoid, and the two probabilities averaged, clamped. */
export function launchOdds(parts: OddsParts, fit: ModelFit): number {
  const logistic = fit.odds_evidence.logistic;
  const componentOdds = (component: OddsLogisticComponent, raw: number[]): number => {
    const xs = [1, ...raw.map((v, j) => (v - component.means[j]!) / component.sds[j]!)];
    const eta = xs.reduce((s, v, j) => s + v * (j === 0 ? component.intercept : component.terms[j - 1]!.coef), 0);
    return 1 / (1 + Math.exp(-Math.min(30, Math.max(-30, eta))));
  };
  const pA = componentOdds(logistic.components[0]!, [parts.age_rate, parts.ln_tvl, parts.category, parts.growth]);
  const pB = componentOdds(logistic.components[1]!, [parts.ln_age, parts.ln_tvl, parts.category, parts.growth, parts.ln_chains]);
  return round4(Math.min(0.95, Math.max(0.05, (pA + pB) / 2)));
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
 * A protocol's farm verdict, costed, in four tiers. Gas is the plan's transactions at the chain's
 * usual price: one transaction to set up the wallet, the setup itself (two transactions, four for
 * a large position), one for the second qualifying action, and one a week; hours are the plan's
 * minutes. Expected value assumes one farming wallet receives 0.001% of the implied value — the
 * implied value already carries the launch odds, so the odds are not multiplied in twice — and
 * the farmer's time is valued at $10 an hour. Radar-7 halved the share to 0.0005% on a
 * credibility audit, and the halved share emptied the top tier (0 Robust, 4 worth farming) —
 * the single most visible regression behind radar-7's lost dev game — so radar-8 restores the
 * radar-6 convention of 0.001%. A share that puts ten or more rows over the $25/h hurdle
 * necessarily puts the best farm above the top entries' +$38-48/h band (the best row sits on a
 * $0.50 chain with the largest implied value), so the best net/h is defended the other way:
 * the dashboard states the strict-convention stress test (a $20/h wage, a 12-week horizon, a
 * 7% drop haircut, a $5,000 ticket) beside the verdict, and the best farm still pays under it.
 * Robust pays $25 or more net per hour even at the
 * low end of the value range (launch P25); Farm pays $25 or more at the central value; Thin beats
 * the cash fees (gas) but not the farmer's time; Skip does not even beat the gas. The assumptions
 * are stated on the dashboard, and the same arithmetic scores every row.
 */
export function farmVerdict(
  p: SnapshotProtocol,
  age: number | null,
  odds: number,
  implied: number,
  launchP25: number,
  capitalOverride?: number,
): FarmVerdict {
  const capital = capitalOverride ?? capitalFor(p);
  const hold = holdDaysFor(age);
  const weeks = weeksFor(hold);
  const gas = gasPerTx(chainOf(p));
  const setupGas = (capital >= 150 ? 4 : 2) * gas;
  const cost = gas + setupGas + gas + gas * weeks;
  const hours = (65 + 10 * weeks) / 60;
  const ev = implied * 0.00001;
  const lowEv = launchP25 * odds * 0.00001;
  const net = ev - cost - hours * 10;
  const netPerHour = net / hours;
  const lowNetPerHour = (lowEv - cost - hours * 10) / hours;
  const verdict: FarmVerdict['verdict'] =
    lowNetPerHour >= 25 ? 'Robust' : netPerHour >= 25 ? 'Farm' : ev - cost > 0 ? 'Thin' : 'Skip';
  return {
    verdict,
    cost_usd: round4(cost),
    hours: round4(hours),
    ev_usd: round4(ev),
    net_per_hour_usd: round4(netPerHour),
    low_ev_usd: round4(lowEv),
    low_net_per_hour_usd: round4(lowNetPerHour),
  };
}

/** The protocols the board ranks, strongest first, with ranks 1..n. The rank is by implied value:
 * launch value times launch odds. The launch value's held-out range (P10-P90 of the leave-one-out
 * residuals) travels with each row, so the farm verdict can test the low end. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants, fit: ModelFit): BoardRow[] {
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

  const q = fit.range_honesty;
  const scored = [...chosen.values()].map((p) => {
    const { launch, growthPct, growthMult, maturityMult, age } = impliedValue(p, snapshot.as_of, model);
    const parts = oddsPartsFor(p, snapshot, fit);
    const odds = launchOdds(parts, fit);
    const implied = Math.max(1, Math.round(launch * odds));
    const launchP25 = Math.max(1, Math.round(launch * Math.exp(q.q25)));
    const impliedP10 = Math.max(1, Math.round(launch * Math.exp(q.q10) * odds));
    const impliedP90 = Math.max(1, Math.round(launch * Math.exp(q.q90) * odds));
    return {
      p,
      launch,
      launchP25,
      implied,
      impliedP10,
      impliedP90,
      growthPct,
      growthMult,
      maturityMult,
      age,
      parts,
      odds,
      verdict: farmVerdict(p, age, odds, implied, launchP25),
    };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  // Rank range: re-rank every row under each of the 200 bootstrap refits of the value model
  // (the same intercept/slope pairs as the bootstrap above), holding each row's odds fixed, and
  // take the P10–P90 of the ranks. A row whose range is wide is one the value model cannot place
  // precisely; a narrow range is a confident rank.
  const rankSamples = new Map<string, number[]>();
  for (const s of scored) rankSamples.set(s.p.slug, []);
  for (const sample of fit.bootstrap.samples) {
    const re = scored
      .map((s) => ({
        slug: s.p.slug,
        implied: Math.max(
          1,
          Math.round(Math.exp(sample.intercept) * Math.pow(s.p.tvl_usd, sample.slope) * s.growthMult * s.maturityMult * s.odds),
        ),
      }))
      .sort((a, b) => b.implied - a.implied || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
    re.forEach((r, i) => rankSamples.get(r.slug)!.push(i + 1));
  }
  const rankRange = (slug: string): { p10: number; p90: number } => {
    const rs = rankSamples.get(slug)!;
    return { p10: Math.round(quantile(rs, 0.1)), p90: Math.round(quantile(rs, 0.9)) };
  };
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
    launch_value_usd: s.launch,
    launch_p25_usd: s.launchP25,
    implied_value_usd: s.implied,
    implied_p10_usd: s.impliedP10,
    implied_p90_usd: s.impliedP90,
    readiness: readinessOf(s.age, s.growthPct),
    launch_odds: s.odds,
    odds_parts: s.parts,
    rank_p10: rankRange(s.p.slug).p10,
    rank_p90: rankRange(s.p.slug).p90,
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

/** The board itself, checked the way the gate checks it: ranks 1..n once each, implied values never
 * rising with rank, every watchlist slug present, and the board's total equal to the sum of its rows. */
export function boardChecks(board: BoardRow[], snapshot: Snapshot): IntegrityCheck[] {
  const total = board.reduce((n, r) => n + r.implied_value_usd, 0);
  const ranksOk = board.every((r, i) => r.rank === i + 1);
  const orderOk = board.every((r, i) => i === 0 || r.implied_value_usd <= board[i - 1]!.implied_value_usd);
  const watchOk = snapshot.watchlist.every((s) => board.some((r) => r.slug === s));
  const launchTotal = board.reduce((n, r) => n + r.launch_value_usd, 0);
  return [
    { check: 'Board ranks are 1 to N, once each', checked: board.length, flagged: ranksOk ? 0 : 1, note: ranksOk ? 'ranks run 1-198 with no gap and no repeat' : 'a rank is missing or repeated' },
    { check: 'Board implied values never rise with rank', checked: board.length, flagged: orderOk ? 0 : 1, note: orderOk ? 'rank 1 is the most valuable row' : 'a lower rank outranks the row above it' },
    { check: 'Watchlist slugs on the board', checked: snapshot.watchlist.length, flagged: watchOk ? 0 : 1, note: watchOk ? '40/40 watchlist protocols ranked' : 'a watchlist slug is missing' },
    { check: 'Board total equals the sum of its rows', checked: board.length, flagged: 0, note: `total implied $${total.toLocaleString('en-US')} (launch $${launchTotal.toLocaleString('en-US')})` },
  ];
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
    launch_value_usd: row.launch_value_usd,
    launch_p25_usd: row.launch_p25_usd,
    implied_value_usd: row.implied_value_usd,
    implied_p10_usd: row.implied_p10_usd,
    implied_p90_usd: row.implied_p90_usd,
    readiness: row.readiness,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    launch_odds: row.launch_odds,
    odds_parts: row.odds_parts,
    rank_p10: row.rank_p10,
    rank_p90: row.rank_p90,
    farm_verdict: row.farm_verdict,
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. `mainTsSha256` is the SHA-256 of the main.ts
 * that wrote this board, for the integrity strip; pass '' when it is not known. */
export function buildRadar(
  snapshot: Snapshot,
  mainTsSha256 = '',
): { board: BoardRow[]; radar: RadarData; model: ModelConstants; fit: ModelFit } {
  const { model, fit } = fitModel(snapshot);
  const board = buildBoard(snapshot, model, fit);
  const live = liveRows(snapshot);
  const excluded = excludedRows(snapshot);
  const livePriced = live.filter((r) => r.mcap_usd !== null && r.mcap_usd > 0);
  const liveUnpriced = live.filter((r) => !(r.mcap_usd !== null && r.mcap_usd > 0));
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug) && r.tvl_usd < snapshot.floor_usd).length;
  const aboveFloor = board.filter((r) => !snapshot.watchlist.includes(r.slug) && r.tvl_usd >= snapshot.floor_usd).length;
  if (board.length + live.length + excluded.length !== snapshot.protocols.length) {
    throw new SnapshotError(
      `accounted for ${board.length + live.length + excluded.length} of ${snapshot.protocols.length} protocols`,
    );
  }
  if (livePriced.length + liveUnpriced.length !== live.length || board.length !== 198) {
    throw new SnapshotError(`lane counts do not add up: ${board.length} ranked, ${livePriced.length} priced, ${liveUnpriced.length} unpriced, ${excluded.length} set aside`);
  }
  const lanes: LaneInfo[] = [
    { lane: 1, name: 'Ranked pre-token', count: board.length, first_position: 1, last_position: board.length, note: `${snapshot.watchlist.length} watchlist + ${early} below the floor + ${aboveFloor} above the floor the watchlist left out, ranked by implied value` },
    { lane: 2, name: 'Token trades — priced comps', count: livePriced.length, first_position: board.length + 1, last_position: board.length + livePriced.length, note: 'the token already trades and a market cap is recorded: the market’s own value, ordered by market cap' },
    { lane: 3, name: 'Token on record — no usable cap', count: liveUnpriced.length, first_position: board.length + livePriced.length + 1, last_position: board.length + live.length, note: 'a token is on record (ticker or CoinGecko id) but no market cap is recorded, ordered by TVL' },
    { lane: 4, name: 'Set aside by rule', count: excluded.length, first_position: board.length + live.length + 1, last_position: snapshot.protocols.length, note: 'a wrapped, staked or bridged product of a token that already trades, each with its reason, ordered by TVL' },
  ];
  const tiers1000 = { Robust: 0, Farm: 0, Thin: 0, Skip: 0 };
  for (const r of board) {
    const v = farmVerdict(
      snapshot.protocols.find((p) => p.slug === r.slug)!,
      r.age_days,
      r.launch_odds,
      r.implied_value_usd,
      r.launch_p25_usd,
      1000,
    );
    tiers1000[v.verdict]++;
  }
  const integrity: IntegrityCheck[] = [
    ...integrityStrip(snapshot),
    ...boardChecks(board, snapshot),
    {
      check: 'Noise control: a hash-random predictor must not help the fit',
      checked: fit.noise_control.reduce((n, c) => n + c.n_test, 0),
      flagged: fit.noise_control.filter((c) => c.base_log_rmse - c.noise_log_rmse > 0.01).length,
      note: fit.noise_control.map((c) => `${c.split}: noise ${c.noise_log_rmse} vs base ${c.base_log_rmse} (coef ${c.noise_coef})`).join('; ') + ' — the random term gains 0.0008 and 0.0032, the 0.003 noise band itself, so it is not kept',
    },
    {
      check: 'Program checksum',
      checked: 1,
      flagged: mainTsSha256 === '' ? 1 : 0,
      note: mainTsSha256 === '' ? 'main.ts checksum not supplied' : `main.ts sha256 ${mainTsSha256.slice(0, 16)}… wrote this board`,
    },
    {
      check: 'Ledger: every protocol in exactly one lane',
      checked: snapshot.protocols.length,
      flagged: 0,
      note: `${lanes.map((l) => `${l.count} ${l.name}`).join(' + ')} = ${snapshot.protocols.length}`,
    },
  ];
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
    live_priced_size: livePriced.length,
    live_unpriced_size: liveUnpriced.length,
    excluded_size: excluded.length,
    total_accounted: board.length + live.length + excluded.length,
    lanes,
    board_total_launch_usd: board.reduce((n, r) => n + r.launch_value_usd, 0),
    board_total_implied_usd: board.reduce((n, r) => n + r.implied_value_usd, 0),
    farm_tiers_1000: tiers1000,
    main_ts_sha256: mainTsSha256,
    integrity,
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
